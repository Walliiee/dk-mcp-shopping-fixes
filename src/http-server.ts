/**
 * Public, stateless, read-only Streamable HTTP MCP server (`dk-mcp serve-http`).
 * Built for hosting on https://dkmcp.dk/mcp with zero privacy risk:
 *   - Exposes ONLY public Danish tools (19 modules, 37 tools).
 *   - Zero login, zero cookies, zero MitID, zero personal data stored or processed.
 *   - Per-IP sliding-window rate limiting + polite upstream caching.
 *   - Full web-agent discovery: MCP Server Cards, AI Catalog, Agent Skills Index,
 *     RFC 9727 API Catalog, llms.txt / llms-full.txt, Accept: text/markdown, robots.txt & sitemap.xml.
 */

import { createServer as createHttpServer, IncomingMessage, Server, ServerResponse } from 'node:http';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import {
  buildAgentSkillsIndex,
  buildApiCatalog,
  buildDiscoveryLinkHeader,
  buildHomepageMarkdown,
  buildLlmsFullTxt,
  buildLlmsTxt,
  buildRobotsTxt,
  buildSitemapXml,
  CONTENT_SIGNAL_HEADER,
  estimateMarkdownTokens,
  findHostedSkill,
  loadHostedSkills,
  prefersMarkdown,
} from './discovery.js';
import { listPublicPromptNames, listPublicTools, LiveCheckReport, StatusMonitor } from './health-check.js';
import { Http as DbaHttp } from './modules/dba/http.js';
import { ElpriserClient } from './modules/elpriser/client.js';
import { createPublicServer, PUBLIC_SERVER_INFO } from './server.js';
import { DenmarkPulseService, PublicStatsResponse, PublicStatsStore } from './stats.js';
import { DK_ICON_ROUTES } from './ui/flag-icon.js';
import { renderLandingHtml } from './ui/landing.js';
import { detectLang } from './ui/i18n.js';
import { VERSION } from './version.js';

export interface HttpServerOptions {
  port?: number;
  host?: string;
  corsOrigin?: string;
  skillsDir?: string;
  rateLimitPerMin?: number;
  dbaHttp?: DbaHttp;
  elpriser?: ElpriserClient;
  stats?: PublicStatsStore;
  statsFile?: string | null;
  pulse?: DenmarkPulseService | false;
  statusMonitor?: StatusMonitor;
  initialStatusReport?: LiveCheckReport;
  enableStatusProbe?: boolean;
  statusIntervalHours?: number;
  log?: (s: string) => void;
}

export class RateLimiter {
  private hits = new Map<string, number[]>();

  constructor(
    private readonly maxRequests: number,
    private readonly windowMs = 60_000,
  ) {}

  allow(ip: string, now = Date.now()): boolean {
    if (this.maxRequests <= 0) return true;
    const cutoff = now - this.windowMs;
    const list = (this.hits.get(ip) ?? []).filter((t) => t > cutoff);
    if (list.length >= this.maxRequests) {
      this.hits.set(ip, list);
      return false;
    }
    list.push(now);
    this.hits.set(ip, list);
    if (this.hits.size > 5000) {
      for (const [k, v] of this.hits) {
        if (!v.some((t) => t > cutoff)) this.hits.delete(k);
      }
    }
    return true;
  }
}

function clientIp(req: IncomingMessage): string {
  const xff = req.headers['x-forwarded-for'];
  if (typeof xff === 'string' && xff.trim()) return xff.split(',')[0]!.trim();
  return req.socket.remoteAddress ?? 'unknown';
}

function setCors(res: ServerResponse, origin: string): void {
  res.setHeader('access-control-allow-origin', origin);
  res.setHeader('access-control-allow-methods', 'GET, HEAD, POST, DELETE, OPTIONS');
  res.setHeader('access-control-allow-headers', 'content-type, accept, mcp-session-id, mcp-protocol-version, x-dk-mcp-bg');
  res.setHeader('access-control-expose-headers', 'mcp-session-id, x-markdown-tokens');
  res.setHeader('x-content-type-options', 'nosniff');
}

function sendBody(
  req: IncomingMessage,
  res: ServerResponse,
  status: number,
  contentType: string,
  body: string | Buffer,
  extraHeaders?: Record<string, string>,
): void {
  const buf = typeof body === 'string' ? Buffer.from(body, 'utf8') : body;
  res.statusCode = status;
  res.setHeader('content-type', contentType);
  res.setHeader('content-length', String(buf.length));
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) res.setHeader(k, v);
  }
  res.end(req.method === 'HEAD' ? undefined : buf);
}

function sendJson(
  res: ServerResponse,
  status: number,
  body: unknown,
  extraHeaders?: Record<string, string>,
  req?: IncomingMessage,
): void {
  const buf = Buffer.from(JSON.stringify(body), 'utf8');
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('content-length', String(buf.length));
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) res.setHeader(k, v);
  }
  res.end(req?.method === 'HEAD' ? undefined : buf);
}

const MAX_MCP_BODY_BYTES = 256 * 1024;

class PayloadTooLargeError extends Error {
  constructor() {
    super('Request body too large');
  }
}

async function readJsonBody(req: IncomingMessage): Promise<{ ok: true; value: unknown } | { ok: false; status: number; message: string }> {
  const chunks: Buffer[] = [];
  let total = 0;
  try {
    for await (const chunk of req) {
      const buf = typeof chunk === 'string' ? Buffer.from(chunk) : (chunk as Buffer);
      total += buf.length;
      if (total > MAX_MCP_BODY_BYTES) throw new PayloadTooLargeError();
      chunks.push(buf);
    }
  } catch (e) {
    if (e instanceof PayloadTooLargeError) {
      return { ok: false, status: 413, message: 'Request payload too large.' };
    }
    return { ok: false, status: 400, message: 'Failed to read request body.' };
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return { ok: false, status: 400, message: 'Empty JSON-RPC request body.' };
  try {
    return { ok: true, value: JSON.parse(raw) };
  } catch {
    return { ok: false, status: 400, message: 'Invalid JSON-RPC payload.' };
  }
}

const INSTALL_SH = `#!/usr/bin/env sh
set -e

echo "DK-MCP (Skarnlabs · dkmcp.dk) — 1-line local installer"
echo ""

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js 22+ is required. Install it via https://nodejs.org or: brew install node"
  exit 1
fi

MAJOR=$(node -p "process.versions.node.split('.')[0]")
if [ "$MAJOR" -lt 22 ]; then
  echo "Node.js 22+ is required (found v$(node -v)). Upgrade via https://nodejs.org or: brew install node"
  exit 1
fi

DIR="\${DK_MCP_HOME:-\$HOME/.dk-mcp}"
if [ -d "$DIR/.git" ]; then
  echo "Updating existing DK-MCP in $DIR..."
  git -C "$DIR" pull --ff-only
else
  echo "Installing DK-MCP into $DIR..."
  git clone --depth 1 https://github.com/thrugz/dk-mcp.git "$DIR"
fi

cd "$DIR"
npm install --no-fund --no-audit
npm run build
node dist/index.js setup --write

echo ""
echo "Opening Skarnlabs local setup UI at http://127.0.0.1:4317 ..."
(sleep 1 && (open "http://127.0.0.1:4317" 2>/dev/null || xdg-open "http://127.0.0.1:4317" 2>/dev/null || true)) &
exec node dist/index.js ui
`;

export function createPublicHttpApp(opts: HttpServerOptions = {}): Server {
  const corsOrigin = opts.corsOrigin ?? process.env.DK_HTTP_CORS_ORIGIN ?? '*';
  const rateLimit = opts.rateLimitPerMin ?? (Number(process.env.DK_HTTP_RATE_LIMIT) || 30);
  const limiter = new RateLimiter(rateLimit);
  const dbaHttp = opts.dbaHttp ?? new DbaHttp();
  const elpriser = opts.elpriser ?? new ElpriserClient();
  const stats = opts.stats ?? new PublicStatsStore({ statsFile: opts.statsFile });
  const pulse = opts.pulse === false ? null : (opts.pulse ?? new DenmarkPulseService({ elpriser }));
  const mcpUrl = process.env.DK_PUBLIC_MCP_URL || 'https://dkmcp.dk/mcp';
  let publicOrigin = 'https://dkmcp.dk';
  let publicHost = 'dkmcp.dk';
  try {
    const parsedMcpUrl = new URL(mcpUrl);
    publicOrigin = parsedMcpUrl.origin;
    publicHost = parsedMcpUrl.host;
  } catch {
    // keep default origin
  }
  const hostedSkills = loadHostedSkills(opts.skillsDir);
  const discoveryLinkHeader = buildDiscoveryLinkHeader(publicOrigin);

  const serverCard = {
    $schema: 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
    name: 'io.github.thrugz/dk-mcp',
    title: PUBLIC_SERVER_INFO.title,
    version: PUBLIC_SERVER_INFO.version,
    description: PUBLIC_SERVER_INFO.description,
    websiteUrl: publicOrigin,
    icons: [
      { src: `${publicOrigin}/favicon.svg`, mimeType: 'image/svg+xml', sizes: ['any'] },
      { src: `${publicOrigin}/icon.png`, mimeType: 'image/png', sizes: ['128x128'] },
    ],
    repository: {
      url: 'https://github.com/thrugz/dk-mcp',
      source: 'github',
    },
    remotes: [
      {
        type: 'streamable-http',
        url: mcpUrl,
        supportedProtocolVersions: ['2025-11-25', '2025-06-18', '2025-03-26'],
      },
    ],
    authentication: {
      required: false,
      schemes: [],
    },
    documentation: `${publicOrigin}/llms.txt`,
    skillsIndex: `${publicOrigin}/.well-known/agent-skills/index.json`,
  };
  const aiCatalog = {
    specVersion: '0.1',
    host: {
      name: PUBLIC_SERVER_INFO.title,
      url: publicOrigin,
    },
    entries: [
      {
        identifier: `urn:air:${publicHost}:mcp:dk-mcp`,
        displayName: PUBLIC_SERVER_INFO.title,
        description: PUBLIC_SERVER_INFO.description,
        type: 'application/mcp-server-card+json',
        url: `${publicOrigin}/mcp/server-card`,
      },
      {
        identifier: `urn:air:${publicHost}:skills:dk-mcp`,
        displayName: 'DK-MCP Agent Skills',
        description: 'Installable SKILL.md workflows for Danish weekly briefings and company/price vetting.',
        type: 'application/json',
        url: `${publicOrigin}/.well-known/agent-skills/index.json`,
      },
      {
        identifier: `urn:air:${publicHost}:docs:llms`,
        displayName: 'DK-MCP Agent Guide (llms.txt)',
        description: 'Compact Markdown guide and complete tool reference for AI agents.',
        type: 'text/markdown',
        url: `${publicOrigin}/llms.txt`,
      },
      {
        identifier: `urn:air:${publicHost}:api:catalog`,
        displayName: 'DK-MCP API Catalog (RFC 9727)',
        description: 'Machine-readable Linkset catalog of HTTP endpoints.',
        type: 'application/linkset+json',
        url: `${publicOrigin}/.well-known/api-catalog`,
      },
    ],
  };

  // Precomputed static discovery payloads (zero per-request disk I/O or serialization churn)
  const apiCatalogJson = JSON.stringify(buildApiCatalog(publicOrigin, mcpUrl), null, 2);
  const agentSkillsIndexJson = JSON.stringify(buildAgentSkillsIndex(publicOrigin, hostedSkills), null, 2);
  const robotsTxt = buildRobotsTxt(publicOrigin);
  const sitemapXml = buildSitemapXml(publicOrigin, hostedSkills);
  const llmsTxt = buildLlmsTxt(publicOrigin, mcpUrl, VERSION, hostedSkills);

  let cachedLlmsFull: { text: string; tokens: number } | undefined;
  let cachedHomepageMd: { text: string; tokens: number } | undefined;

  const getLlmsFull = async () => {
    if (!cachedLlmsFull) {
      const tools = await listPublicTools();
      const text = buildLlmsFullTxt(publicOrigin, mcpUrl, VERSION, tools, hostedSkills);
      cachedLlmsFull = { text, tokens: estimateMarkdownTokens(text) };
    }
    return cachedLlmsFull;
  };

  const getHomepageMd = async () => {
    if (!cachedHomepageMd) {
      const tools = await listPublicTools();
      const text = buildHomepageMarkdown(publicOrigin, mcpUrl, VERSION, tools, hostedSkills);
      cachedHomepageMd = { text, tokens: estimateMarkdownTokens(text) };
    }
    return cachedHomepageMd;
  };

  const intervalHours = opts.statusIntervalHours ?? (Number(process.env.DK_STATUS_INTERVAL_HOURS) || 12);
  const statusMonitor =
    opts.statusMonitor ??
    new StatusMonitor({
      intervalMs: Math.max(1, intervalHours) * 60 * 60 * 1000,
      initialReport: opts.initialStatusReport,
      log: opts.log,
    });
  if (opts.enableStatusProbe) {
    statusMonitor.start();
  }

  if (pulse) {
    // Warm the cached Denmark snapshot in the background so the first crawler/visitor sees live prices immediately
    void pulse.get().catch(() => undefined);
  }

  const getSsrPulse = async () => {
    if (!pulse) return null;
    try {
      return await Promise.race([
        pulse.get(),
        new Promise<null>((resolve) => {
          const t = setTimeout(() => resolve(null), 2500);
          t.unref?.();
        }),
      ]);
    } catch {
      return null;
    }
  };

  const server = createHttpServer(async (req, res) => {
    setCors(res, corsOrigin);
    const url = new URL(req.url ?? '/', 'http://localhost');
    const isRead = req.method === 'GET' || req.method === 'HEAD';

    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    if (url.pathname === '/health' && isRead) {
      sendJson(
        res,
        200,
        {
          status: 'ok',
          name: PUBLIC_SERVER_INFO.name,
          title: PUBLIC_SERVER_INFO.title,
          mode: 'public-read-only',
          version: VERSION,
        },
        undefined,
        req,
      );
      return;
    }

    const iconAsset = DK_ICON_ROUTES[url.pathname];
    if (iconAsset && isRead) {
      sendBody(req, res, 200, iconAsset.contentType, iconAsset.body, {
        'cache-control': 'public, max-age=86400',
      });
      return;
    }

    if (
      isRead &&
      (url.pathname === '/mcp/server-card' ||
        url.pathname === '/.well-known/mcp/server-card.json' ||
        url.pathname === '/.well-known/mcp.json')
    ) {
      const contentType =
        url.pathname === '/mcp/server-card' ? 'application/mcp-server-card+json; charset=utf-8' : 'application/json; charset=utf-8';
      sendJson(
        res,
        200,
        serverCard,
        {
          'content-type': contentType,
          'cache-control': 'public, max-age=3600',
        },
        req,
      );
      return;
    }

    if ((url.pathname === '/.well-known/ai-catalog.json' || url.pathname === '/.well-known/ard.json') && isRead) {
      sendJson(
        res,
        200,
        aiCatalog,
        {
          'cache-control': 'public, max-age=3600',
        },
        req,
      );
      return;
    }

    if (url.pathname === '/.well-known/api-catalog' && isRead) {
      sendBody(
        req,
        res,
        200,
        'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"; charset=utf-8',
        apiCatalogJson,
        { 'cache-control': 'public, max-age=3600' },
      );
      return;
    }

    if (url.pathname === '/.well-known/agent-skills/index.json' && isRead) {
      sendBody(req, res, 200, 'application/json; charset=utf-8', agentSkillsIndexJson, {
        'cache-control': 'public, max-age=3600',
      });
      return;
    }

    const skillMatch = url.pathname.match(/^\/(?:\.well-known\/agent-skills|skills)\/([a-z0-9-]+)\/SKILL\.md$/);
    if (skillMatch && isRead) {
      const skill = findHostedSkill(skillMatch[1]!, hostedSkills);
      if (skill) {
        sendBody(req, res, 200, 'text/markdown; charset=utf-8', skill.raw, {
          'cache-control': 'public, max-age=3600',
          'content-signal': CONTENT_SIGNAL_HEADER,
          'x-markdown-tokens': String(estimateMarkdownTokens(skill.raw.toString('utf8'))),
        });
        return;
      }
    }

    if (url.pathname === '/robots.txt' && isRead) {
      sendBody(req, res, 200, 'text/plain; charset=utf-8', robotsTxt, {
        'cache-control': 'public, max-age=3600',
        'content-signal': CONTENT_SIGNAL_HEADER,
      });
      return;
    }

    if (url.pathname === '/sitemap.xml' && isRead) {
      sendBody(req, res, 200, 'application/xml; charset=utf-8', sitemapXml, {
        'cache-control': 'public, max-age=3600',
      });
      return;
    }

    if (url.pathname === '/llms.txt' && isRead) {
      sendBody(req, res, 200, 'text/markdown; charset=utf-8', llmsTxt, {
        'cache-control': 'public, max-age=3600',
        'content-signal': CONTENT_SIGNAL_HEADER,
        'x-markdown-tokens': String(estimateMarkdownTokens(llmsTxt)),
      });
      return;
    }

    if (url.pathname === '/llms-full.txt' && isRead) {
      const full = await getLlmsFull();
      sendBody(req, res, 200, 'text/markdown; charset=utf-8', full.text, {
        'cache-control': 'public, max-age=3600',
        'content-signal': CONTENT_SIGNAL_HEADER,
        'x-markdown-tokens': String(full.tokens),
      });
      return;
    }

    if (url.pathname === '/index.md' && isRead) {
      const md = await getHomepageMd();
      sendBody(req, res, 200, 'text/markdown; charset=utf-8', md.text, {
        'cache-control': 'public, max-age=3600',
        'content-signal': CONTENT_SIGNAL_HEADER,
        'x-markdown-tokens': String(md.tokens),
        link: discoveryLinkHeader,
      });
      return;
    }

    if (url.pathname === '/status.json' && isRead) {
      sendJson(res, 200, statusMonitor.getSnapshot(), { 'cache-control': 'public, max-age=60' }, req);
      return;
    }

    if (url.pathname === '/stats' && isRead) {
      const base = stats.snapshot();
      const wantPulse = pulse !== null && url.searchParams.get('pulse') !== '0';
      const body: PublicStatsResponse = wantPulse ? { ...base, pulse: await pulse.get() } : base;
      sendJson(res, 200, body, { 'cache-control': 'no-store' }, req);
      return;
    }

    if (url.pathname === '/install.sh' && isRead) {
      if (req.method === 'GET') stats.recordInstallFetch();
      sendBody(req, res, 200, 'text/x-shellscript; charset=utf-8', INSTALL_SH);
      return;
    }

    if (url.pathname === '/' && isRead) {
      if (prefersMarkdown(req.headers.accept)) {
        const md = await getHomepageMd();
        sendBody(req, res, 200, 'text/markdown; charset=utf-8', md.text, {
          'cache-control': 'public, max-age=300',
          vary: 'Accept, Accept-Language',
          link: discoveryLinkHeader,
          'content-signal': CONTENT_SIGNAL_HEADER,
          'x-markdown-tokens': String(md.tokens),
        });
        return;
      }
      if ((req.headers.accept ?? '').includes('text/html')) {
        const lang = detectLang(req.headers['accept-language'], url.searchParams.get('lang'));
        const pulseSnap = await getSsrPulse();
        const statsSnap = stats.snapshot();
        const html = renderLandingHtml({
          mcpUrl,
          version: VERSION,
          lang,
          pulse: pulseSnap,
          stats: statsSnap,
        });
        sendBody(req, res, 200, 'text/html; charset=utf-8', html, {
          'cache-control': 'public, max-age=60, stale-while-revalidate=300',
          vary: 'Accept, Accept-Language',
          link: discoveryLinkHeader,
          'content-signal': CONTENT_SIGNAL_HEADER,
        });
        return;
      }
      const [toolDefs, prompts] = await Promise.all([listPublicTools(), listPublicPromptNames()]);
      const tools = toolDefs.map((t) => t.name);
      sendJson(
        res,
        200,
        {
          name: PUBLIC_SERVER_INFO.name,
          title: PUBLIC_SERVER_INFO.title,
          version: VERSION,
          mode: 'public-read-only',
          origin: publicOrigin,
          mcpEndpoint: '/mcp',
          serverCardEndpoint: '/mcp/server-card',
          wellKnownServerCard: '/.well-known/mcp/server-card.json',
          aiCatalog: '/.well-known/ai-catalog.json',
          apiCatalog: '/.well-known/api-catalog',
          agentSkills: '/.well-known/agent-skills/index.json',
          llmsTxt: '/llms.txt',
          llmsFullTxt: '/llms-full.txt',
          statusEndpoint: '/status.json',
          statsEndpoint: '/stats',
          installer: '/install.sh',
          tools,
          prompts,
          privacy: 'Public Danish tools only. Zero login, zero cookies, zero user data stored.',
          localRepo: 'https://github.com/thrugz/dk-mcp',
        },
        {
          vary: 'Accept, Accept-Language',
          link: discoveryLinkHeader,
          'content-signal': CONTENT_SIGNAL_HEADER,
        },
        req,
      );
      return;
    }

    if (url.pathname === '/mcp') {
      if (req.method !== 'POST') {
        res.setHeader('allow', 'POST, OPTIONS');
        sendJson(res, 405, {
          jsonrpc: '2.0',
          error: { code: -32000, message: 'Method not allowed. Use POST /mcp (stateless Streamable HTTP).' },
          id: null,
        });
        return;
      }

      if (!limiter.allow(clientIp(req))) {
        res.setHeader('retry-after', '60');
        sendJson(res, 429, {
          jsonrpc: '2.0',
          error: { code: -32000, message: 'Rate limit exceeded. Please slow down.' },
          id: null,
        });
        return;
      }

      const parsed = await readJsonBody(req);
      if (!parsed.ok) {
        sendJson(res, parsed.status, {
          jsonrpc: '2.0',
          error: { code: -32700, message: parsed.message },
          id: null,
        });
        return;
      }
      if (req.headers['x-dk-mcp-bg'] !== '1') {
        stats.recordFromJsonRpcBody(parsed.value);
      }

      const mcpServer = createPublicServer({ dbaHttp, elpriser, websiteUrl: publicOrigin });
      const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
      res.on('close', () => {
        void transport.close().catch(() => undefined);
        void mcpServer.close().catch(() => undefined);
      });
      try {
        await mcpServer.connect(transport);
        await transport.handleRequest(req, res, parsed.value);
      } catch (e) {
        if (!res.headersSent) {
          sendJson(res, 500, {
            jsonrpc: '2.0',
            error: { code: -32603, message: (e as Error).message || 'Internal server error' },
            id: null,
          });
        }
      }
      return;
    }

    sendJson(
      res,
      404,
      {
        error:
          'Not found. MCP endpoint is POST /mcp; discovery is GET /.well-known/mcp/server-card.json, GET /.well-known/ai-catalog.json, GET /.well-known/agent-skills/index.json, GET /llms.txt; health is GET /health; status is GET /status.json.',
      },
      undefined,
      req,
    );
  });

  server.on('close', () => statusMonitor.stop());
  return server;
}

export async function runPublicHttp(opts: HttpServerOptions = {}): Promise<Server> {
  const port = opts.port ?? (Number(process.env.PORT || process.env.DK_HTTP_PORT) || 3000);
  const host = opts.host ?? process.env.HOST ?? process.env.DK_HTTP_HOST ?? '0.0.0.0';
  const log = opts.log ?? ((s: string) => process.stderr.write(`${s}\n`));
  const enableStatusProbe = opts.enableStatusProbe ?? process.env.DK_STATUS_PROBE !== '0';
  const stats = opts.stats ?? new PublicStatsStore({ statsFile: opts.statsFile });
  const server = createPublicHttpApp({ ...opts, stats, log, enableStatusProbe });
  const onExit = () => stats.flushNow();
  process.once('SIGTERM', onExit);
  process.once('SIGINT', onExit);
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, host, () => resolve());
  });
  log(`dk-mcp (public read-only Streamable HTTP) listening on http://${host}:${port}/mcp`);
  log('Privacy mode: 19 public Danish modules (zero login, zero cookies, zero user tracking; anonymous integer counters at /stats).');
  return server;
}
