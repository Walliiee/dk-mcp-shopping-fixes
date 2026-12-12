/**
 * Public, stateless, read-only Streamable HTTP MCP server (`dk-mcp serve-http`).
 * Built for hosting on https://dkmcp.dk/mcp with zero privacy risk:
 *   - Exposes ONLY public tools: DBA search/listing/filters/price-check + Elpriser (DK1/DK2).
 *   - Zero login, zero cookies, zero MitID, zero personal data stored or processed.
 *   - Per-IP sliding-window rate limiting + polite upstream caching.
 */

import { createServer as createHttpServer, IncomingMessage, Server, ServerResponse } from 'node:http';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { listPublicPromptNames, listPublicToolNames, LiveCheckReport, StatusMonitor } from './health-check.js';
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
  res.setHeader('access-control-allow-methods', 'GET, POST, DELETE, OPTIONS');
  res.setHeader('access-control-allow-headers', 'content-type, accept, mcp-session-id, mcp-protocol-version, x-dk-mcp-bg');
  res.setHeader('access-control-expose-headers', 'mcp-session-id');
}

function sendJson(res: ServerResponse, status: number, body: unknown, extraHeaders?: Record<string, string>): void {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  if (extraHeaders) {
    for (const [k, v] of Object.entries(extraHeaders)) res.setHeader(k, v);
  }
  res.end(JSON.stringify(body));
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

echo "DK-MCP (Skarnlabs) — 1-line local installer"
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
    ],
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

    if (req.method === 'OPTIONS') {
      res.statusCode = 204;
      res.end();
      return;
    }

    if (url.pathname === '/health' && req.method === 'GET') {
      sendJson(res, 200, {
        status: 'ok',
        name: PUBLIC_SERVER_INFO.name,
        title: PUBLIC_SERVER_INFO.title,
        mode: 'public-read-only',
        version: VERSION,
      });
      return;
    }

    const iconAsset = DK_ICON_ROUTES[url.pathname];
    if (iconAsset && (req.method === 'GET' || req.method === 'HEAD')) {
      res.statusCode = 200;
      res.setHeader('content-type', iconAsset.contentType);
      res.setHeader('content-length', String(iconAsset.body.length));
      res.setHeader('cache-control', 'public, max-age=86400');
      res.end(req.method === 'HEAD' ? undefined : iconAsset.body);
      return;
    }

    if (
      req.method === 'GET' &&
      (url.pathname === '/mcp/server-card' ||
        url.pathname === '/.well-known/mcp/server-card.json' ||
        url.pathname === '/.well-known/mcp.json')
    ) {
      const contentType =
        url.pathname === '/mcp/server-card' ? 'application/mcp-server-card+json; charset=utf-8' : 'application/json; charset=utf-8';
      sendJson(res, 200, serverCard, {
        'content-type': contentType,
        'cache-control': 'public, max-age=3600',
        'x-content-type-options': 'nosniff',
      });
      return;
    }

    if (url.pathname === '/.well-known/ai-catalog.json' && req.method === 'GET') {
      sendJson(res, 200, aiCatalog, {
        'cache-control': 'public, max-age=3600',
        'x-content-type-options': 'nosniff',
      });
      return;
    }

    if (url.pathname === '/status.json' && req.method === 'GET') {
      res.setHeader('cache-control', 'public, max-age=60');
      sendJson(res, 200, statusMonitor.getSnapshot());
      return;
    }

    if (url.pathname === '/stats' && req.method === 'GET') {
      const base = stats.snapshot();
      const wantPulse = pulse !== null && url.searchParams.get('pulse') !== '0';
      const body: PublicStatsResponse = wantPulse ? { ...base, pulse: await pulse.get() } : base;
      sendJson(res, 200, body, { 'cache-control': 'no-store' });
      return;
    }

    if (url.pathname === '/install.sh' && req.method === 'GET') {
      stats.recordInstallFetch();
      res.statusCode = 200;
      res.setHeader('content-type', 'text/x-shellscript; charset=utf-8');
      res.end(INSTALL_SH);
      return;
    }

    if (url.pathname === '/' && req.method === 'GET') {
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
        res.statusCode = 200;
        res.setHeader('content-type', 'text/html; charset=utf-8');
        res.setHeader('cache-control', 'public, max-age=60, stale-while-revalidate=300');
        res.setHeader('vary', 'Accept-Language');
        res.end(html);
        return;
      }
      const [tools, prompts] = await Promise.all([listPublicToolNames(), listPublicPromptNames()]);
      sendJson(res, 200, {
        name: PUBLIC_SERVER_INFO.name,
        title: PUBLIC_SERVER_INFO.title,
        version: VERSION,
        mode: 'public-read-only',
        mcpEndpoint: '/mcp',
        serverCardEndpoint: '/mcp/server-card',
        statusEndpoint: '/status.json',
        statsEndpoint: '/stats',
        installer: '/install.sh',
        tools,
        prompts,
        privacy: 'Public Danish tools only. Zero login, zero cookies, zero user data stored.',
        localRepo: 'https://github.com/thrugz/dk-mcp',
      });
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

    sendJson(res, 404, {
      error: 'Not found. MCP endpoint is POST /mcp; health check is GET /health; live status is GET /status.json; anonymous stats is GET /stats.',
    });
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
