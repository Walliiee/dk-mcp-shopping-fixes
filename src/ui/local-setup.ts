/**
 * Authentic Skarnlabs-branded local setup & bank connection UI (`dk-mcp ui`).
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
import {
  SKARNLABS_HEAD_ASSETS,
  SKARNLABS_LOGO_SVG,
  SKARNLABS_SHARDS_CSS,
  SKARNLABS_SHARDS_HTML,
  SKARNLABS_SHARDS_SCRIPT,
} from './brand.js';
import { DK_ICON_ROUTES } from './flag-icon.js';
import { detectLang, type UiLang } from './i18n.js';

interface PendingAuth {
  bankName: string;
  country: string;
  createdAt: number;
}

const LOCAL_COPY: Record<
  UiLang,
  {
    title: string;
    brandLabel: string;
    badge: string;
    h1: string;
    lead: string;
    sec1H2: string;
    sec1Sub: string;
    loading: string;
    ready: string;
    setup: string;
    sec2H2: string;
    sec2SubHtml: string;
    copyRedirect: string;
    appIdLabel: string;
    pemLabel: string;
    saveVerify: string;
    loadBanks: string;
    chooseBank: string;
    connectMitid: string;
    connectedBanksLabel: string;
    accountsWord: string;
    sec3H2: string;
    sec3SubHtml: string;
    writeToggleLabel: string;
    saveDesktop: string;
    copyMcpJson: string;
    copiedMcpJson: string;
    verifiedPrefix: string;
    verifiedSuffix: string;
    verifyFailed: string;
    authFailed: string;
    desktopSavedPrefix: string;
    desktopSavedSuffix: string;
    desktopFailed: string;
  }
> = {
  en: {
    title: 'DK-MCP Setup · Skarnlabs',
    brandLabel: 'Skarnlabs · DK-MCP Local Setup',
    badge: `127.0.0.1 Only · Encrypted Locally · v${VERSION}`,
    h1: 'Control your Danish AI tools.',
    lead: 'Everything here stays on your own computer. Bank credentials and sessions are encrypted with AES-256-GCM (Keychain on macOS) and never leave your device.',
    sec1H2: '01 / Service Status',
    sec1Sub: 'Live overview of all 9 DK-MCP modules on this machine.',
    loading: 'Loading…',
    ready: 'Ready',
    setup: 'Setup',
    sec2H2: '02 / Connect Your Bank (Enable Banking PSD2 · Read-Only)',
    sec2SubHtml:
      'Zero payment tools. Zero stored transactions. Create a free personal app at <a href="https://enablebanking.com/cp/applications" target="_blank" rel="noreferrer">enablebanking.com/cp/applications</a> using this redirect URL:',
    copyRedirect: 'Copy redirect URL',
    appIdLabel: 'Enable Banking Application ID',
    pemLabel: 'Private Key (.pem)',
    saveVerify: 'Save & Verify Credentials',
    loadBanks: 'Load Danish Banks',
    chooseBank: 'Choose your bank (Denmark)',
    connectMitid: 'Connect with MitID →',
    connectedBanksLabel: 'Connected banks:',
    accountsWord: 'accounts',
    sec3H2: '03 / Connect Your AI Client',
    sec3SubHtml:
      'Save directly to <code>claude_desktop_config.json</code> or copy the local stdio MCP JSON for ChatGPT Desktop, Cursor, Gemini CLI, Codex, VS Code, Windsurf, or any MCP client.',
    writeToggleLabel:
      'Enable write tools (DBA drafting/publishing/replies, Holdsport RSVPs, Aula, Nemlig — always preview & confirm first)',
    saveDesktop: 'Save to Claude Desktop',
    copyMcpJson: 'Copy MCP JSON',
    copiedMcpJson: 'Copied local MCP JSON — paste into your AI client config.',
    verifiedPrefix: 'Verified! Connected to Enable Banking (',
    verifiedSuffix: ' Danish banks available).',
    verifyFailed: 'Verification failed.',
    authFailed: 'Could not start bank authorization.',
    desktopSavedPrefix: 'Saved to ',
    desktopSavedSuffix: '. Restart Claude Desktop to activate.',
    desktopFailed: 'Failed to update config.',
  },
  da: {
    title: 'DK-MCP Opsætning · Skarnlabs',
    brandLabel: 'Skarnlabs · DK-MCP Lokal Opsætning',
    badge: `Kun 127.0.0.1 · Krypteret lokalt · v${VERSION}`,
    h1: 'Styr dine danske AI-værktøjer.',
    lead: 'Alt her forbliver på din egen computer. Banknøgler og sessioner krypteres med AES-256-GCM (Nøglering på macOS) og forlader aldrig din enhed.',
    sec1H2: '01 / Tjenestestatus',
    sec1Sub: 'Live overblik over alle 9 DK-MCP-moduler på denne maskine.',
    loading: 'Indlæser…',
    ready: 'Klar',
    setup: 'Opsætning',
    sec2H2: '02 / Forbind din bank (Enable Banking PSD2 · Read-only)',
    sec2SubHtml:
      'Ingen betalingsværktøjer. Ingen gemte transaktioner. Opret en gratis personlig app på <a href="https://enablebanking.com/cp/applications" target="_blank" rel="noreferrer">enablebanking.com/cp/applications</a> med denne redirect-URL:',
    copyRedirect: 'Kopiér redirect-URL',
    appIdLabel: 'Enable Banking Application ID',
    pemLabel: 'Privat nøgle (.pem)',
    saveVerify: 'Gem & verificér nøgler',
    loadBanks: 'Hent danske banker',
    chooseBank: 'Vælg din bank (Danmark)',
    connectMitid: 'Forbind med MitID →',
    connectedBanksLabel: 'Forbundne banker:',
    accountsWord: 'konti',
    sec3H2: '03 / Forbind din AI-klient',
    sec3SubHtml:
      'Gem direkte i <code>claude_desktop_config.json</code> eller kopiér lokal stdio MCP JSON til ChatGPT Desktop, Cursor, Gemini CLI, Codex, VS Code, Windsurf eller enhver MCP-klient.',
    writeToggleLabel:
      'Aktivér skriveværktøjer (DBA kladder/udgivelse/svar, Holdsport til-/afmelding, Aula, Nemlig — altid forhåndsvisning & godkendelse først)',
    saveDesktop: 'Gem til Claude Desktop',
    copyMcpJson: 'Kopiér MCP JSON',
    copiedMcpJson: 'Lokal MCP JSON kopieret — indsæt i din AI-klients konfiguration.',
    verifiedPrefix: 'Verificeret! Forbundet til Enable Banking (',
    verifiedSuffix: ' danske banker tilgængelige).',
    verifyFailed: 'Verificering fejlede.',
    authFailed: 'Kunne ikke starte bankgodkendelse.',
    desktopSavedPrefix: 'Gemt i ',
    desktopSavedSuffix: '. Genstart Claude Desktop for at aktivere.',
    desktopFailed: 'Kunne ikke opdatere konfigurationen.',
  },
};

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

function renderLocalUiHtml(port: number, lang: UiLang = 'en'): string {
  const callbackUrl = `http://127.0.0.1:${port}/callback/enablebanking`;
  const c = LOCAL_COPY[lang];
  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  ${SKARNLABS_HEAD_ASSETS}
  <title>${c.title}</title>
  <style>
    :root {
      --font-sans: "Schibsted Grotesk", "Helvetica Neue", Arial, sans-serif;
      --font-mono: "JetBrains Mono", ui-monospace, "SF Mono", Menlo, monospace;
      --bg: #f6f6f2;
      --surface: #ffffff;
      --line: #dfdfd8;
      --muted: #5a5a56;
      --sig: #EAFF00;
      --ink: #0a0a0a;
      --ink-card: #111112;
      --on-dark: #f4f4ee;
      --ch: 11px;
      --ch-sm: 7px;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--bg);
      color: var(--ink);
      font-family: var(--font-sans);
      -webkit-font-smoothing: antialiased;
      line-height: 1.55;
    }
    a { color: var(--ink); font-weight: 700; text-decoration: underline; text-underline-offset: 3px; }
    .wrap { position: relative; z-index: 1; max-width: 900px; margin: 0 auto; padding: 26px max(18px, 4vw) 80px; }
    ${SKARNLABS_SHARDS_CSS}
    .plate {
      background: var(--ink-card);
      color: var(--sig);
      clip-path: polygon(0 0, calc(100% - var(--ch)) 0, 100% var(--ch), 100% 100%, var(--ch) 100%, 0 calc(100% - var(--ch)));
    }
    .plate-sm {
      clip-path: polygon(0 0, calc(100% - var(--ch-sm)) 0, 100% var(--ch-sm), 100% 100%, var(--ch-sm) 100%, 0 calc(100% - var(--ch-sm)));
    }
    header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 12px;
      padding-bottom: 20px;
      border-bottom: 1px solid var(--line);
      margin-bottom: 30px;
    }
    .brand {
      display: inline-flex;
      align-items: center;
      gap: 11px;
      padding: 9px 16px;
      font-weight: 900;
      letter-spacing: 0.1em;
      font-size: 0.8rem;
      text-transform: uppercase;
    }
    .mark__logo { height: 1.45em; width: auto; flex: none; display: block; }
    .header-right { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
    .badge {
      font-family: var(--font-mono);
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--sig);
      background: var(--ink-card);
      padding: 6px 12px;
    }
    .lang-switch { display: inline-flex; border: 1px solid var(--line); background: var(--surface); }
    .lang-btn {
      background: transparent;
      color: var(--muted);
      border: 0;
      padding: 5px 9px;
      font-family: var(--font-mono);
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.09em;
      cursor: pointer;
    }
    .lang-btn.active { background: var(--ink-card); color: var(--sig); }
    h1 { font-size: clamp(30px, 4.8vw, 40px); font-weight: 900; letter-spacing: -0.032em; line-height: 1.05; margin: 0 0 10px; }
    .lead { color: var(--muted); margin: 0 0 28px; font-size: 15.5px; font-weight: 500; max-width: 64ch; }
    .card { border: 1px solid var(--line); background: var(--surface); padding: 24px; margin-bottom: 18px; }
    .card h2 { margin: 0 0 6px; font-size: 19px; font-weight: 800; letter-spacing: -0.02em; }
    .sub { color: var(--muted); font-size: 14px; font-weight: 500; margin: 0 0 18px; }
    .sub code { font-family: var(--font-mono); font-weight: 600; font-size: 12.5px; background: var(--bg); color: var(--ink); padding: 1px 5px; }
    .grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
    .svc { border: 1px solid var(--line); padding: 12px 14px; display: flex; flex-direction: column; gap: 4px; background: var(--bg); color: var(--ink); }
    .svc-top { display: flex; justify-content: space-between; align-items: center; font-weight: 700; font-size: 13.5px; text-transform: uppercase; font-family: var(--font-mono); }
    .status-pill { font-family: var(--font-mono); font-size: 0.64rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.07em; padding: 2px 8px; }
    .status-pill.ok { background: var(--ink-card); color: var(--sig); }
    .status-pill.idle { border: 1px solid var(--line); color: var(--muted); background: var(--surface); }
    .svc-meta { font-size: 12px; color: var(--muted); }
    label { display: block; font-family: var(--font-mono); font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); margin: 14px 0 6px; }
    input[type=text], textarea, select {
      width: 100%;
      font-family: var(--font-sans);
      font-size: 14px;
      padding: 10px 12px;
      border: 1px solid var(--line);
      background: var(--bg);
      color: var(--ink);
    }
    textarea { font-family: var(--font-mono); font-size: 12px; min-height: 110px; resize: vertical; }
    .row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; margin-top: 14px; }
    button {
      background: var(--ink-card);
      color: var(--sig);
      border: 1px solid var(--ink-card);
      padding: 10px 16px;
      font-family: var(--font-mono);
      font-size: 0.72rem;
      font-weight: 700;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      cursor: pointer;
    }
    button:hover { opacity: 0.88; }
    button.secondary { background: var(--bg); color: var(--ink); border: 1px solid var(--line); }
    button.secondary:hover { border-color: var(--ink); }
    button.accent { background: var(--ink-card); color: var(--sig); }
    .mono { font-family: var(--font-mono); font-size: 12.5px; font-weight: 600; background: var(--ink-card); color: var(--sig); padding: 9px 12px; word-break: break-all; }
    .msg { margin-top: 12px; font-family: var(--font-mono); font-size: 12.5px; font-weight: 600; padding: 10px 14px; display: none; }
    .msg.ok { display: block; background: var(--ink-card); color: var(--sig); }
    .msg.err { display: block; background: #9b1c1c; color: #fff; }
    .checks { display: flex; flex-wrap: wrap; gap: 8px; margin: 12px 0; }
    .check {
      display: inline-flex;
      align-items: center;
      gap: 7px;
      font-family: var(--font-mono);
      font-size: 0.72rem;
      font-weight: 600;
      text-transform: none;
      letter-spacing: 0.02em;
      color: var(--ink);
      background: var(--bg);
      border: 1px solid var(--line);
      padding: 7px 11px;
      cursor: pointer;
      margin: 0;
    }
    @media (max-width: 720px) { .grid { grid-template-columns: 1fr; } }
  </style>
</head>
<body>
  ${SKARNLABS_SHARDS_HTML}
  <div class="wrap">
    <header>
      <div class="plate brand">${SKARNLABS_LOGO_SVG}<span data-i18n="brandLabel">${c.brandLabel}</span></div>
      <div class="header-right">
        <div class="lang-switch" role="group" aria-label="Language">
          <button class="lang-btn ${lang === 'da' ? 'active' : ''}" id="btnDa" onclick="setLang('da')">DA</button>
          <button class="lang-btn ${lang === 'en' ? 'active' : ''}" id="btnEn" onclick="setLang('en')">EN</button>
        </div>
        <span class="badge plate-sm" data-i18n="badge">${c.badge}</span>
      </div>
    </header>

    <h1 data-i18n="h1">${c.h1}</h1>
    <p class="lead" data-i18n="lead">${c.lead}</p>

    <div class="card">
      <h2 data-i18n="sec1H2">${c.sec1H2}</h2>
      <p class="sub" data-i18n="sec1Sub">${c.sec1Sub}</p>
      <div class="grid" id="servicesGrid" data-i18n="loading">${c.loading}</div>
    </div>

    <div class="card">
      <h2 data-i18n="sec2H2">${c.sec2H2}</h2>
      <p class="sub" data-i18n-html="sec2SubHtml">${c.sec2SubHtml}</p>
      <div class="row" style="margin-top:0">
        <div class="mono" style="flex:1">${callbackUrl}</div>
        <button class="secondary" onclick="navigator.clipboard.writeText('${callbackUrl}')" data-i18n="copyRedirect">${c.copyRedirect}</button>
      </div>

      <label for="appId" data-i18n="appIdLabel">${c.appIdLabel}</label>
      <input id="appId" type="text" placeholder="aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee" />

      <label for="pemKey" data-i18n="pemLabel">${c.pemLabel}</label>
      <textarea id="pemKey" placeholder="-----BEGIN PRIVATE KEY-----&#10;...&#10;-----END PRIVATE KEY-----"></textarea>

      <div class="row">
        <button class="plate-sm" onclick="saveBankApp()" data-i18n="saveVerify">${c.saveVerify}</button>
        <button class="secondary" onclick="loadBanks()" data-i18n="loadBanks">${c.loadBanks}</button>
      </div>
      <div class="msg" id="bankAppMsg"></div>

      <div id="bankConnectBox" style="margin-top:20px; padding-top:18px; border-top:2px solid var(--ink); display:none;">
        <label for="bankSelect" data-i18n="chooseBank">${c.chooseBank}</label>
        <div class="row" style="margin-top:0">
          <select id="bankSelect" style="flex:1"></select>
          <button class="accent plate-sm" onclick="connectBank()" data-i18n="connectMitid">${c.connectMitid}</button>
        </div>
        <div class="msg" id="bankConnectMsg"></div>
      </div>

      <div id="connectedBanks" style="margin-top:16px;"></div>
    </div>

    <div class="card">
      <h2 data-i18n="sec3H2">${c.sec3H2}</h2>
      <p class="sub" data-i18n-html="sec3SubHtml">${c.sec3SubHtml}</p>
      <div class="checks" id="serviceChecks"></div>
      <label class="check" style="width:fit-content">
        <input type="checkbox" id="writeToggle" /> <span data-i18n="writeToggleLabel">${c.writeToggleLabel}</span>
      </label>
      <div class="row">
        <button class="plate-sm" onclick="saveClaudeDesktop()" data-i18n="saveDesktop">${c.saveDesktop}</button>
        <button class="secondary" onclick="copyLocalMcpJson()" data-i18n="copyMcpJson">${c.copyMcpJson}</button>
      </div>
      <div class="msg" id="desktopMsg"></div>
    </div>
  </div>

  <script>
    const ALL = ${JSON.stringify(ALL_SERVICES)};
    const COPY = ${JSON.stringify(LOCAL_COPY)};
    let LANG = ${JSON.stringify(lang)};

    function applyLang(next) {
      if (!COPY[next]) return;
      LANG = next;
      document.documentElement.lang = next;
      const dict = COPY[next];
      document.title = dict.title;
      document.querySelectorAll('[data-i18n]').forEach(el => {
        const k = el.getAttribute('data-i18n');
        if (k && typeof dict[k] === 'string') el.textContent = dict[k];
      });
      document.querySelectorAll('[data-i18n-html]').forEach(el => {
        const k = el.getAttribute('data-i18n-html');
        if (k && typeof dict[k] === 'string') el.innerHTML = dict[k];
      });
      document.getElementById('btnDa').classList.toggle('active', next === 'da');
      document.getElementById('btnEn').classList.toggle('active', next === 'en');
    }

    function setLang(next) {
      try { localStorage.setItem('dk_mcp_lang', next); } catch (e) {}
      applyLang(next);
      refreshStatus();
    }

    (function initClientLang() {
      try {
        const params = new URLSearchParams(location.search);
        const q = (params.get('lang') || '').toLowerCase();
        if (q === 'da' || q === 'en') { applyLang(q); return; }
        const saved = localStorage.getItem('dk_mcp_lang');
        if (saved === 'da' || saved === 'en') { applyLang(saved); return; }
        const langs = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || ''];
        for (const l of langs) {
          const low = (l || '').toLowerCase();
          if (low === 'da' || low.startsWith('da-')) { applyLang('da'); return; }
          if (low === 'en' || low.startsWith('en-')) { applyLang('en'); return; }
        }
      } catch (e) {}
    })();

    function showMsg(id, text, ok) {
      const el = document.getElementById(id);
      el.textContent = text;
      el.className = 'msg ' + (ok ? 'ok' : 'err');
    }
    async function refreshStatus() {
      const r = await fetch('/api/status?lang=' + LANG).then(x => x.json());
      const grid = document.getElementById('servicesGrid');
      const dict = COPY[LANG];
      grid.innerHTML = r.services.map(s =>
        '<div class="svc plate-sm"><div class="svc-top"><span>' + s.name + '</span><span class="status-pill ' + (s.ready ? 'ok' : 'idle') + '">' + (s.ready ? dict.ready : dict.setup) + '</span></div><div class="svc-meta">' + s.detail + '</div></div>'
      ).join('');
      if (r.bank.appId) document.getElementById('appId').value = r.bank.appId;
      if (r.bank.configured) {
        document.getElementById('bankConnectBox').style.display = 'block';
        loadBanks();
      }
      const conn = document.getElementById('connectedBanks');
      if (r.bank.sessions.length) {
        conn.innerHTML = '<strong>' + dict.connectedBanksLabel + '</strong> ' + r.bank.sessions.map(s => s.bankName + ' (' + s.accounts.length + ' ' + dict.accountsWord + ')').join(', ');
      }
      const checks = document.getElementById('serviceChecks');
      if (!checks.children.length) {
        checks.innerHTML = ALL.map(name => '<label class="check"><input type="checkbox" name="svc" value="' + name + '" checked /> ' + name + '</label>').join('');
      }
    }
    async function saveBankApp() {
      const appId = document.getElementById('appId').value.trim();
      const privateKeyPem = document.getElementById('pemKey').value.trim();
      const r = await fetch('/api/bank/config', {
        method: 'POST', headers: {'content-type':'application/json'},
        body: JSON.stringify({ appId, privateKeyPem })
      }).then(x => x.json());
      const dict = COPY[LANG];
      if (r.ok) {
        showMsg('bankAppMsg', dict.verifiedPrefix + r.dkBankCount + dict.verifiedSuffix, true);
        document.getElementById('bankConnectBox').style.display = 'block';
        loadBanks();
        refreshStatus();
      } else {
        showMsg('bankAppMsg', r.error || dict.verifyFailed, false);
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
        showMsg('bankConnectMsg', r.error || COPY[LANG].authFailed, false);
      }
    }
    async function saveClaudeDesktop() {
      const services = Array.from(document.querySelectorAll('input[name="svc"]:checked')).map(x => x.value);
      const writeEnabled = document.getElementById('writeToggle').checked;
      const r = await fetch('/api/setup/desktop', {
        method: 'POST', headers: {'content-type':'application/json'},
        body: JSON.stringify({ services, writeEnabled })
      }).then(x => x.json());
      const dict = COPY[LANG];
      if (r.ok) showMsg('desktopMsg', dict.desktopSavedPrefix + r.path + dict.desktopSavedSuffix, true);
      else showMsg('desktopMsg', r.error || dict.desktopFailed, false);
    }
    function copyLocalMcpJson() {
      const services = Array.from(document.querySelectorAll('input[name="svc"]:checked')).map(x => x.value);
      const writeEnabled = document.getElementById('writeToggle').checked;
      const env = {};
      if (services.length && services.length < ALL.length) env.DK_SERVICES = services.join(',');
      if (writeEnabled) env.DK_ENABLE_WRITE = '1';
      const entry = { command: 'npx', args: ['-y', 'dk-mcp'] };
      if (Object.keys(env).length) entry.env = env;
      const snippet = JSON.stringify({ mcpServers: { dk: entry } }, null, 2);
      navigator.clipboard.writeText(snippet).then(() => {
        showMsg('desktopMsg', COPY[LANG].copiedMcpJson, true);
      });
    }
    refreshStatus();
    ${SKARNLABS_SHARDS_SCRIPT}
  </script>
</body>
</html>`;
}

export function createLocalSetupApp(port: number): Server {
  const pendingAuth = new Map<string, PendingAuth>();
  const callbackUrl = `http://127.0.0.1:${port}/callback/enablebanking`;

  return createHttpServer(async (req, res) => {
    const url = new URL(req.url ?? '/', `http://127.0.0.1:${port}`);

    const iconAsset = DK_ICON_ROUTES[url.pathname];
    if (iconAsset && (req.method === 'GET' || req.method === 'HEAD')) {
      res.statusCode = 200;
      res.setHeader('content-type', iconAsset.contentType);
      res.setHeader('content-length', String(iconAsset.body.length));
      res.setHeader('cache-control', 'public, max-age=86400');
      res.end(req.method === 'HEAD' ? undefined : iconAsset.body);
      return;
    }

    if (url.pathname === '/' && req.method === 'GET') {
      const lang = detectLang(req.headers['accept-language'], url.searchParams.get('lang'));
      res.statusCode = 200;
      res.setHeader('content-type', 'text/html; charset=utf-8');
      res.setHeader('vary', 'Accept-Language');
      res.end(renderLocalUiHtml(port, lang));
      return;
    }

    if (url.pathname === '/api/status' && req.method === 'GET') {
      const lang = detectLang(req.headers['accept-language'], url.searchParams.get('lang'));
      const da = lang === 'da';
      const dba = await loadDbaSession().catch(() => undefined);
      const aula = await loadAulaRecord().catch(() => undefined);
      const bankVault = await loadBankVault().catch(() => ({ v: 1 as const, sessions: [] }));
      const bankClient = await EnableBankingClient.fromVaultOrEnv().catch(() => undefined);
      const hs = Boolean((process.env.HOLDSPORT_USER || process.env.HOLDSPORT_USERNAME) && process.env.HOLDSPORT_PASSWORD);
      const nem = Boolean((process.env.NEMLIG_USERNAME || process.env.NEMLIG_USER) && process.env.NEMLIG_PASSWORD);

      const services = [
        {
          name: 'dba',
          ready: Boolean(dba),
          detail: dba
            ? da
              ? 'Krypteret session gemt'
              : 'Encrypted session saved'
            : da
              ? 'Offentlig klar · kør `dk-mcp login dba` for salg'
              : 'Public ready · run `dk-mcp login dba` for selling',
        },
        {
          name: 'bank',
          ready: bankVault.sessions.length > 0,
          detail: bankVault.sessions.length
            ? da
              ? `${bankVault.sessions.length} bank(er) forbundet (read-only)`
              : `${bankVault.sessions.length} bank(s) connected (read-only)`
            : bankClient
              ? da
                ? 'App verificeret · vælg din bank nedenfor'
                : 'App verified · pick your bank below'
              : da
                ? 'Konfigurér Enable Banking nedenfor'
                : 'Configure Enable Banking below',
        },
        {
          name: 'aula',
          ready: Boolean(aula),
          detail: aula
            ? da
              ? 'MitID-tokens gemt'
              : 'MitID tokens saved'
            : da
              ? 'Kør `dk-mcp login aula`'
              : 'Run `dk-mcp login aula`',
        },
        {
          name: 'holdsport',
          ready: hs,
          detail: hs
            ? da
              ? 'Env konfigureret'
              : 'Env configured'
            : da
              ? 'Sæt HOLDSPORT_USER & PASSWORD'
              : 'Set HOLDSPORT_USER & PASSWORD',
        },
        {
          name: 'nemlig',
          ready: nem,
          detail: nem
            ? da
              ? 'Env konfigureret'
              : 'Env configured'
            : da
              ? 'Sæt NEMLIG_USERNAME & PASSWORD'
              : 'Set NEMLIG_USERNAME & PASSWORD',
        },
        { name: 'elpriser', ready: true, detail: da ? 'Offentlig · Energinet DK1/DK2' : 'Public · Energinet DK1/DK2' },
        { name: 'cvr', ready: true, detail: da ? 'Offentlig · Dansk CVR' : 'Public · Danish CVR' },
        { name: 'adresser', ready: true, detail: da ? 'Offentlig · Adressevælger' : 'Public · Adressevælger' },
        { name: 'vejr', ready: true, detail: da ? 'Offentlig · DMI Harmonie' : 'Public · DMI Harmonie' },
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
