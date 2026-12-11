/**
 * Tasteful Skarnlabs-styled local setup & bank connection UI (`dk-mcp ui`).
 * Runs strictly on 127.0.0.1 (loopback only — never exposed to the network).
 *
 * Lets users:
 *   1. See live status of all 9 DK-MCP modules.
 *   2. Connect their Danish bank via Enable Banking (PSD2, read-only) with automatic local callback.
 *   3. Configure Claude Desktop in one click without editing JSON.
 */

import { createServer as createHttpServer, IncomingMessage, Server, ServerResponse } from 'node:http';
import { ALL_SERVICES, ServiceName, parseEnabledServices } from '../core/config.js';
import { EnableBankingClient, maskIban } from '../modules/bank/client.js';
import { loadBankVault, saveBankVault } from '../modules/bank/store.js';
import { loadRecord as loadAulaRecord } from '../modules/aula/store/tokens.js';
import { loadSession as loadDbaSession } from '../modules/dba/store/session.js';
import { buildServerEntry, claudeDesktopConfigPath, mergeDesktopConfig } from '../setup.js';
import { readIfExists, writeFileAtomic } from '../modules/dba/store/files.js';
import { VERSION } from '../version.js';

interface PendingAuth {
  bankName: string;
  country: string;
  createdAt: number;
}

async function readBody(req: IncomingMessage): Promise<Record<string, unknown>> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(Buffer.isBuffer(c) ? c : Buffer.from(c));
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
}

function json(res: ServerResponse, status: number, body: unknown): void {
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(body));
}

function renderLocalUiHtml(port: number): string {
  const callbackUrl = `http://127.0.0.1:${port}/callback/enablebanking`;
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>DK-MCP Setup · Skarnlabs</title>
  <style>
    :root {
      --bg: #f7f6f2;
      --surface: #ffffff;
      --ink: #111315;
      --muted: #5c6269;
      --line: #e4e1da;
      --accent: #184e44;
      --accent-soft: #e9f2ef;
      --warn: #8a5300;
      --warn-soft: #fdf3e2;
      --radius: 14px;
    }
    * { box-sizing: border-box; }
    body { margin: 0; background: var(--bg); color: var(--ink); font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif; -webkit-font-smoothing: antialiased; line-height: 1.5; }
    .wrap { max-width: 880px; margin: 0 auto; padding: 32px 24px 80px; }
    header { display: flex; justify-content: space-between; align-items: center; padding-bottom: 24px; border-bottom: 1px solid var(--line); margin-bottom: 32px; }
    .brand { display: flex; align-items: center; gap: 10px; font-weight: 700; font-size: 15px; }
    .dot { width: 9px; height: 9px; border-radius: 50%; background: var(--accent); }
    .badge { font-size: 12px; font-weight: 600; color: var(--accent); background: var(--accent-soft); padding: 4px 10px; border-radius: 999px; }
    h1 { font-size: 32px; letter-spacing: -0.03em; margin: 0 0 8px; }
    .lead { color: var(--muted); margin: 0 0 28px; font-size: 15.5px; }
    .card { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); padding: 24px; margin-bottom: 20px; }
    .card h2 { margin: 0 0 6px; font-size: 19px; letter-spacing: -0.02em; }
    .sub { color: var(--muted); font-size: 13.5px; margin: 0 0 18px; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
    .svc { border: 1px solid var(--line); border-radius: 10px; padding: 12px 14px; display: flex; flex-direction: column; gap: 4px; background: var(--bg); }
    .svc-top { display: flex; justify-content: space-between; align-items: center; font-weight: 650; font-size: 14px; }
    .status-pill { font-size: 11px; font-weight: 600; padding: 2px 8px; border-radius: 999px; }
    .status-pill.ok { background: var(--accent-soft); color: var(--accent); }
    .status-pill.idle { background: #eceae4; color: var(--muted); }
    .svc-meta { font-size: 12px; color: var(--muted); }
    label { display: block; font-size: 13px; font-weight: 600; margin: 14px 0 6px; }
    input[type=text], textarea, select { width: 100%; font-family: inherit; font-size: 14px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 9px; background: #fff; color: var(--ink); }
    textarea { font-family: ui-monospace, monospace; font-size: 12px; min-height: 110px; resize: vertical; }
    .row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; margin-top: 14px; }
    button { background: var(--ink); color: #fff; border: 0; border-radius: 9px; padding: 10px 16px; font-size: 13.5px; font-weight: 600; cursor: pointer; }
    button:hover { opacity: 0.9; }
    button.secondary { background: var(--bg); color: var(--ink); border: 1px solid var(--line); }
    button.accent { background: var(--accent); }
    .mono { font-family: ui-monospace, monospace; font-size: 12.5px; background: var(--bg); border: 1px solid var(--line); padding: 8px 12px; border-radius: 8px; word-break: break-all; }
    .msg { margin-top: 12px; font-size: 13.5px; padding: 10px 14px; border-radius: 9px; display: none; }
    .msg.ok { display: block; background: var(--accent-soft); color: var(--accent); }
    .msg.err { display: block; background: #fdecec; color: #9b1c1c; }
    .checks { display: flex; flex-wrap: wrap; gap: 10px; margin: 12px 0; }
    .check { display: inline-flex; align-items: center; gap: 6px; font-size: 13.5px; background: var(--bg); border: 1px solid var(--line); padding: 6px 11px; border-radius: 8px; cursor: pointer; }
    @media (max-width: 720px) { .grid { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <div class="brand"><span class="dot"></span>Skarnlabs · DK-MCP Local Setup</div>
      <span class="badge">127.0.0.1 Only · Encrypted Locally · v${VERSION}</span>
    </header>

    <h1>Control your Danish AI tools.</h1>
    <p class="lead">Everything here stays on your own computer. Bank credentials and sessions are encrypted with AES-256-GCM (Keychain on macOS) and never leave your device.</p>

    <div class="card">
      <h2>1. Service Status</h2>
      <p class="sub">Live overview of all 9 DK-MCP modules on this machine.</p>
      <div class="grid" id="servicesGrid">Loading…</div>
    </div>

    <div class="card">
      <h2>2. Connect Your Bank (Enable Banking PSD2 · Read-Only)</h2>
      <p class="sub">Zero payment tools. Zero stored transactions. Create a free personal app at <a href="https://enablebanking.com/cp/applications" target="_blank" rel="noreferrer">enablebanking.com/cp/applications</a> using this redirect URL:</p>
      <div class="row" style="margin-top:0">
        <div class="mono" style="flex:1">${callbackUrl}</div>
        <button class="secondary" onclick="navigator.clipboard.writeText('${callbackUrl}')">Copy redirect URL</button>
      </div>

      <label for="appId">Enable Banking Application ID</label>
      <input id="appId" type="text" placeholder="aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee" />

      <label for="pemKey">Private Key (.pem)</label>
      <textarea id="pemKey" placeholder="-----BEGIN PRIVATE KEY-----&#10;...&#10;-----END PRIVATE KEY-----"></textarea>

      <div class="row">
        <button onclick="saveBankApp()">Save &amp; Verify Credentials</button>
        <button class="secondary" onclick="loadBanks()">Load Danish Banks</button>
      </div>
      <div class="msg" id="bankAppMsg"></div>

      <div id="bankConnectBox" style="margin-top:20px; padding-top:18px; border-top:1px solid var(--line); display:none;">
        <label for="bankSelect">Choose your bank (Denmark)</label>
        <div class="row" style="margin-top:0">
          <select id="bankSelect" style="flex:1"></select>
          <button class="accent" onclick="connectBank()">Connect with MitID →</button>
        </div>
        <div class="msg" id="bankConnectMsg"></div>
      </div>

      <div id="connectedBanks" style="margin-top:16px;"></div>
    </div>

    <div class="card">
      <h2>3. Configure Claude Desktop</h2>
      <p class="sub">Safely merges <code>dk</code> into your <code>claude_desktop_config.json</code> without touching other MCP servers.</p>
      <div class="checks" id="serviceChecks"></div>
      <label class="check" style="width:fit-content">
        <input type="checkbox" id="writeToggle" /> Enable write tools (DBA drafting/publishing/replies, Holdsport RSVPs, Aula, Nemlig — always preview &amp; confirm first)
      </label>
      <div class="row">
        <button onclick="saveClaudeDesktop()">Save to Claude Desktop</button>
      </div>
      <div class="msg" id="desktopMsg"></div>
    </div>
  </div>

  <script>
    const ALL = ${JSON.stringify(ALL_SERVICES)};
    function showMsg(id, text, ok) {
      const el = document.getElementById(id);
      el.textContent = text;
      el.className = 'msg ' + (ok ? 'ok' : 'err');
    }
    async function refreshStatus() {
      const r = await fetch('/api/status').then(x => x.json());
      const grid = document.getElementById('servicesGrid');
      grid.innerHTML = r.services.map(s =>
        '<div class="svc"><div class="svc-top"><span>' + s.name + '</span><span class="status-pill ' + (s.ready ? 'ok' : 'idle') + '">' + (s.ready ? 'Ready' : 'Setup') + '</span></div><div class="svc-meta">' + s.detail + '</div></div>'
      ).join('');
      if (r.bank.appId) document.getElementById('appId').value = r.bank.appId;
      if (r.bank.configured) {
        document.getElementById('bankConnectBox').style.display = 'block';
        loadBanks();
      }
      const conn = document.getElementById('connectedBanks');
      if (r.bank.sessions.length) {
        conn.innerHTML = '<strong>Connected banks:</strong> ' + r.bank.sessions.map(s => s.bankName + ' (' + s.accounts.length + ' accounts)').join(', ');
      }
      const checks = document.getElementById('serviceChecks');
      checks.innerHTML = ALL.map(name => '<label class="check"><input type="checkbox" name="svc" value="' + name + '" checked /> ' + name + '</label>').join('');
    }
    async function saveBankApp() {
      const appId = document.getElementById('appId').value.trim();
      const privateKeyPem = document.getElementById('pemKey').value.trim();
      const r = await fetch('/api/bank/config', {
        method: 'POST', headers: {'content-type':'application/json'},
        body: JSON.stringify({ appId, privateKeyPem })
      }).then(x => x.json());
      if (r.ok) {
        showMsg('bankAppMsg', 'Verified! Connected to Enable Banking (' + r.dkBankCount + ' Danish banks available).', true);
        document.getElementById('bankConnectBox').style.display = 'block';
        loadBanks();
        refreshStatus();
      } else {
        showMsg('bankAppMsg', r.error || 'Verification failed.', false);
      }
    }
    async function loadBanks() {
      const r = await fetch('/api/bank/aspsps?country=DK').then(x => x.json());
      if (!r.ok) return;
      const sel = document.getElementById('bankSelect');
      sel.innerHTML = r.banks.map(b => '<option value="' + b.name.replace(/"/g, '&quot;') + '">' + b.name + (b.bic ? ' (' + b.bic + ')' : '') + '</option>').join('');
    }
    async function connectBank() {
      const bankName = document.getElementById('bankSelect').value;
      const r = await fetch('/api/bank/auth', {
        method: 'POST', headers: {'content-type':'application/json'},
        body: JSON.stringify({ bankName, country: 'DK' })
      }).then(x => x.json());
      if (r.ok && r.url) {
        window.location.href = r.url;
      } else {
        showMsg('bankConnectMsg', r.error || 'Could not start bank authorization.', false);
      }
    }
    async function saveClaudeDesktop() {
      const services = Array.from(document.querySelectorAll('input[name="svc"]:checked')).map(x => x.value);
      const writeEnabled = document.getElementById('writeToggle').checked;
      const r = await fetch('/api/setup/desktop', {
        method: 'POST', headers: {'content-type':'application/json'},
        body: JSON.stringify({ services, writeEnabled })
      }).then(x => x.json());
      if (r.ok) showMsg('desktopMsg', 'Saved to ' + r.path + '. Restart Claude Desktop to activate.', true);
      else showMsg('desktopMsg', r.error || 'Failed to update config.', false);
    }
    refreshStatus();
  </script>
</body>
</html>`;
}

export function createLocalSetupApp(port: number): Server {
  const pendingAuth = new Map<string, PendingAuth>();
  const callbackUrl = `http://127.0.0.1:${port}/callback/enablebanking`;

  return createHttpServer(async (req, res) => {
    const url = new URL(req.url ?? '/', `http://127.0.0.1:${port}`);

    if (url.pathname === '/' && req.method === 'GET') {
      res.statusCode = 200;
      res.setHeader('content-type', 'text/html; charset=utf-8');
      res.end(renderLocalUiHtml(port));
      return;
    }

    if (url.pathname === '/api/status' && req.method === 'GET') {
      const dba = await loadDbaSession().catch(() => undefined);
      const aula = await loadAulaRecord().catch(() => undefined);
      const bankVault = await loadBankVault().catch(() => ({ v: 1 as const, sessions: [] }));
      const bankClient = await EnableBankingClient.fromVaultOrEnv().catch(() => undefined);
      const hs = Boolean((process.env.HOLDSPORT_USER || process.env.HOLDSPORT_USERNAME) && process.env.HOLDSPORT_PASSWORD);
      const nem = Boolean((process.env.NEMLIG_USERNAME || process.env.NEMLIG_USER) && process.env.NEMLIG_PASSWORD);

      const services = [
        { name: 'dba', ready: Boolean(dba), detail: dba ? 'Encrypted session saved' : 'Public ready · run `dk-mcp login dba` for selling' },
        { name: 'bank', ready: bankVault.sessions.length > 0, detail: bankVault.sessions.length ? `${bankVault.sessions.length} bank(s) connected (read-only)` : bankClient ? 'App verified · pick your bank below' : 'Configure Enable Banking below' },
        { name: 'aula', ready: Boolean(aula), detail: aula ? 'MitID tokens saved' : 'Run `dk-mcp login aula`' },
        { name: 'holdsport', ready: hs, detail: hs ? 'Env configured' : 'Set HOLDSPORT_USER & PASSWORD' },
        { name: 'nemlig', ready: nem, detail: nem ? 'Env configured' : 'Set NEMLIG_USERNAME & PASSWORD' },
        { name: 'elpriser', ready: true, detail: 'Public · Energinet DK1/DK2' },
        { name: 'cvr', ready: true, detail: 'Public · Danish CVR' },
        { name: 'adresser', ready: true, detail: 'Public · Adressevælger' },
        { name: 'vejr', ready: true, detail: 'Public · DMI Harmonie' },
      ];
      json(res, 200, {
        services,
        bank: {
          configured: Boolean(bankClient),
          appId: bankClient?.appId ?? '',
          sessions: bankVault.sessions.map((s) => ({
            bankName: s.bankName,
            country: s.country,
            validUntil: s.validUntil,
            accounts: s.accounts.map((a) => ({ name: a.name, iban: maskIban(a.iban), currency: a.currency })),
          })),
        },
      });
      return;
    }

    if (url.pathname === '/api/bank/config' && req.method === 'POST') {
      try {
        const body = await readBody(req);
        const appId = String(body.appId ?? '').trim();
        const privateKeyPem = String(body.privateKeyPem ?? '').trim();
        const client = new EnableBankingClient(appId, privateKeyPem);
        const dkBanks = await client.listBanks('DK');
        const vault = await loadBankVault().catch(() => ({ v: 1 as const, sessions: [] }));
        await saveBankVault({ ...vault, appId, privateKeyPem, redirectUrl: callbackUrl });
        json(res, 200, { ok: true, dkBankCount: dkBanks.length });
      } catch (e) {
        json(res, 400, { ok: false, error: (e as Error).message });
      }
      return;
    }

    if (url.pathname === '/api/bank/aspsps' && req.method === 'GET') {
      try {
        const client = await EnableBankingClient.fromVaultOrEnv();
        if (!client) return json(res, 400, { ok: false, error: 'Not configured' });
        const country = url.searchParams.get('country') || 'DK';
        const banks = await client.listBanks(country);
        json(res, 200, { ok: true, banks });
      } catch (e) {
        json(res, 400, { ok: false, error: (e as Error).message });
      }
      return;
    }

    if (url.pathname === '/api/bank/auth' && req.method === 'POST') {
      try {
        const body = await readBody(req);
        const bankName = String(body.bankName ?? '').trim();
        const country = String(body.country ?? 'DK').trim();
        const client = await EnableBankingClient.fromVaultOrEnv();
        if (!client) return json(res, 400, { ok: false, error: 'Save Enable Banking credentials first.' });
        const { url: authUrl, state } = await client.startAuth({ bankName, country, redirectUrl: callbackUrl });
        pendingAuth.set(state, { bankName, country, createdAt: Date.now() });
        json(res, 200, { ok: true, url: authUrl });
      } catch (e) {
        json(res, 400, { ok: false, error: (e as Error).message });
      }
      return;
    }

    if (url.pathname === '/callback/enablebanking' && req.method === 'GET') {
      const code = url.searchParams.get('code');
      const state = url.searchParams.get('state') ?? '';
      const err = url.searchParams.get('error');
      if (err || !code) {
        res.statusCode = 400;
        res.setHeader('content-type', 'text/html; charset=utf-8');
        res.end(`<p>Bank authorization was cancelled or failed (${err ?? 'missing code'}). <a href="/">Back to setup</a></p>`);
        return;
      }
      try {
        const pending = pendingAuth.get(state) ?? { bankName: 'Danish Bank', country: 'DK', createdAt: Date.now() };
        pendingAuth.delete(state);
        const client = await EnableBankingClient.fromVaultOrEnv();
        if (!client) throw new Error('Enable Banking credentials not found in local vault.');
        const session = await client.createSession(code, pending.bankName, pending.country);
        const vault = await loadBankVault();
        vault.sessions = vault.sessions.filter((s) => s.bankName !== session.bankName);
        vault.sessions.push(session);
        await saveBankVault(vault);
        res.statusCode = 302;
        res.setHeader('location', '/');
        res.end();
      } catch (e) {
        res.statusCode = 500;
        res.setHeader('content-type', 'text/html; charset=utf-8');
        res.end(`<p>Could not complete bank session: ${(e as Error).message}. <a href="/">Back to setup</a></p>`);
      }
      return;
    }

    if (url.pathname === '/api/setup/desktop' && req.method === 'POST') {
      try {
        const body = await readBody(req);
        const rawServices = Array.isArray(body.services) ? body.services.map(String).join(',') : 'all';
        const services: ServiceName[] = Array.from(parseEnabledServices(rawServices));
        const writeEnabled = Boolean(body.writeEnabled);
        const cfgPath = claudeDesktopConfigPath();
        const existing = (await readIfExists(cfgPath))?.toString('utf8');
        const next = mergeDesktopConfig(existing, buildServerEntry({ services, writeEnabled }));
        await writeFileAtomic(cfgPath, next);
        json(res, 200, { ok: true, path: cfgPath });
      } catch (e) {
        json(res, 400, { ok: false, error: (e as Error).message });
      }
      return;
    }

    json(res, 404, { error: 'Not found' });
  });
}

export async function runLocalUi(port = 4317, log: (s: string) => void = (s) => process.stderr.write(`${s}\n`)): Promise<Server> {
  const server = createLocalSetupApp(port);
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    server.listen(port, '127.0.0.1', () => resolve());
  });
  log(`DK-MCP local setup UI running on http://127.0.0.1:${port}`);
  log('Loopback only (127.0.0.1): your bank keys and sessions stay encrypted on this machine.');
  return server;
}
