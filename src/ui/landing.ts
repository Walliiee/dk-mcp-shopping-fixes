/**
 * Tasteful Skarnlabs-styled mini website served at GET / on mcp.skarnlabs.dk.
 * Features:
 *   - Skarnlabs Nordic editorial branding with a dash of poetry
 *   - Works with any MCP client (Claude, ChatGPT, Cursor, VS Code, Windsurf, etc.)
 *   - Animated onboarding stepper + interactive service popups (all 9 Danish services)
 *   - Live "Test it right now" interactive widget calling POST /mcp on this server
 */

export function renderLandingHtml(opts: { mcpUrl?: string; version: string }): string {
  const mcpUrl = opts.mcpUrl ?? 'https://mcp.skarnlabs.dk/mcp';
  const cursorJson = JSON.stringify({ mcpServers: { dk: { url: mcpUrl } } }, null, 2);
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>DK-MCP — Everyday Denmark, quietly connected · Skarnlabs</title>
  <meta name="description" content="One open-source MCP server for everyday life in Denmark, crafted by Skarnlabs. Works with Claude, ChatGPT, Cursor, VS Code, and any MCP client." />
  <style>
    :root {
      --bg: #f7f6f2;
      --surface: #ffffff;
      --ink: #111315;
      --muted: #5c6269;
      --line: #e4e1da;
      --accent: #184e44;
      --accent-soft: #e9f2ef;
      --radius: 14px;
    }
    * { box-sizing: border-box; }
    html, body { margin: 0; padding: 0; background: var(--bg); color: var(--ink); font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif; -webkit-font-smoothing: antialiased; line-height: 1.55; scroll-behavior: smooth; }
    a { color: var(--accent); text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 940px; margin: 0 auto; padding: 32px 24px 88px; }

    @keyframes fadeUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes pulseDot { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.35); opacity: 0.65; } }
    @keyframes modalIn { from { opacity: 0; transform: translateY(14px) scale(0.985); } to { opacity: 1; transform: translateY(0) scale(1); } }
    @keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }

    .fade-1 { animation: fadeUp .45s cubic-bezier(.22,1,.36,1) both; }
    .fade-2 { animation: fadeUp .55s .08s cubic-bezier(.22,1,.36,1) both; }
    .fade-3 { animation: fadeUp .65s .16s cubic-bezier(.22,1,.36,1) both; }

    /* Top bar */
    header { display: flex; justify-content: space-between; align-items: center; padding-bottom: 30px; border-bottom: 1px solid var(--line); }
    .brand { display: flex; align-items: center; gap: 11px; color: var(--ink); text-decoration: none; }
    .brand:hover { text-decoration: none; }
    .brand-word { display: flex; flex-direction: column; line-height: 1.15; }
    .brand-name { font-weight: 750; letter-spacing: -0.025em; font-size: 15px; }
    .brand-sub { font-size: 11px; letter-spacing: 0.09em; text-transform: uppercase; color: var(--muted); font-weight: 600; }
    .nav { display: flex; gap: 22px; font-size: 14px; color: var(--muted); align-items: center; }
    .nav a { color: var(--muted); transition: color .15s; }
    .nav a:hover { color: var(--ink); text-decoration: none; }
    .nav-cta { background: var(--ink); color: #fff !important; padding: 7px 13px; border-radius: 999px; font-size: 13px; font-weight: 600; }
    .nav-cta:hover { opacity: 0.88; }

    /* Hero */
    .hero { padding: 54px 0 36px; }
    .eyebrow { display: inline-flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--accent); background: var(--accent-soft); padding: 5px 12px; border-radius: 999px; margin-bottom: 20px; }
    .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--accent); display: inline-block; animation: pulseDot 2.8s ease-in-out infinite; }
    h1 { font-size: clamp(36px, 6vw, 56px); line-height: 1.04; letter-spacing: -0.035em; margin: 0 0 20px; font-weight: 750; max-width: 17ch; }
    .poem { font-size: clamp(17px, 2.2vw, 20px); color: var(--muted); max-width: 58ch; margin: 0 0 14px; line-height: 1.6; }
    .poem strong { color: var(--ink); font-weight: 600; }
    .clients-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin: 0 0 30px; font-size: 12.5px; color: var(--muted); }
    .client-chip { padding: 3px 10px; border-radius: 999px; border: 1px solid var(--line); background: var(--surface); color: var(--ink); font-weight: 500; font-size: 12px; }

    /* Connect Box */
    .connect { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); padding: 24px 26px; box-shadow: 0 1px 3px rgba(17,19,21,0.03); }
    .connect-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 12px; }
    .connect-label { font-size: 12px; font-weight: 650; text-transform: uppercase; letter-spacing: 0.07em; color: var(--muted); }
    .live-pill { display: inline-flex; align-items: center; gap: 6px; font-size: 12px; font-weight: 600; color: var(--accent); }
    .url-row { display: flex; gap: 8px; align-items: center; flex-wrap: wrap; }
    .url-box { flex: 1; min-width: 240px; font-family: ui-monospace, SFMono-Regular, "JetBrains Mono", Menlo, monospace; font-size: 15px; background: var(--bg); border: 1px solid var(--line); border-radius: 10px; padding: 13px 16px; color: var(--ink); user-select: all; }
    button.btn { background: var(--ink); color: #fff; border: 0; border-radius: 10px; padding: 13px 16px; font-size: 13.5px; font-weight: 600; cursor: pointer; transition: transform .12s ease, opacity .15s ease; }
    button.btn:hover { opacity: 0.88; }
    button.btn:active { transform: scale(0.98); }
    button.btn.secondary { background: var(--bg); color: var(--ink); border: 1px solid var(--line); }

    /* Animated 3-step onboarding bar */
    .stepper { display: grid; grid-template-columns: repeat(3, 1fr); gap: 14px; margin-top: 22px; padding-top: 20px; border-top: 1px solid var(--line); }
    .step { padding: 12px 14px; border-radius: 10px; border: 1px solid transparent; transition: all .3s cubic-bezier(.22,1,.36,1); cursor: pointer; }
    .step.active { background: var(--bg); border-color: var(--line); }
    .step-top { display: flex; align-items: center; gap: 8px; margin-bottom: 4px; }
    .step-num { width: 22px; height: 22px; border-radius: 999px; display: inline-flex; align-items: center; justify-content: center; font-family: ui-monospace, monospace; font-size: 11px; font-weight: 700; background: #eceae4; color: var(--muted); transition: all .25s ease; }
    .step.active .step-num { background: var(--accent); color: #fff; }
    .step-title { font-weight: 650; font-size: 14px; }
    .step-desc { font-size: 13px; color: var(--muted); margin: 0; }

    /* Live Demo Box */
    .demo { margin-top: 22px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); padding: 20px 24px; }
    .demo-top { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; }
    .demo-tabs { display: flex; gap: 8px; flex-wrap: wrap; }
    .demo-tab { background: var(--bg); color: var(--ink); border: 1px solid var(--line); border-radius: 999px; padding: 7px 14px; font-size: 13px; font-weight: 600; cursor: pointer; transition: all .15s ease; }
    .demo-tab:hover { border-color: var(--accent); color: var(--accent); }
    .demo-tab.running { background: var(--accent-soft); border-color: var(--accent); color: var(--accent); }
    .demo-flow { display: flex; align-items: center; gap: 8px; font-size: 12px; color: var(--muted); margin: 14px 0 10px; flex-wrap: wrap; }
    .flow-node { padding: 4px 10px; border-radius: 999px; background: var(--bg); border: 1px solid var(--line); transition: all .25s ease; }
    .flow-node.lit { background: var(--accent-soft); border-color: var(--accent); color: var(--accent); font-weight: 600; }
    .demo-out { background: #14171a; color: #e9eeec; border-radius: 10px; padding: 14px 16px; font-family: ui-monospace, SFMono-Regular, Menlo, monospace; font-size: 12.5px; white-space: pre-wrap; min-height: 82px; margin: 0; transition: opacity .2s ease; }
    .demo-out.loading { background: linear-gradient(90deg, #14171a 25%, #1e2428 50%, #14171a 75%); background-size: 200% 100%; animation: shimmer 1.3s infinite; }

    /* Sections */
    section { margin-top: 60px; }
    h2 { font-size: 27px; letter-spacing: -0.025em; margin: 0 0 8px; font-weight: 700; }
    .sub { color: var(--muted); font-size: 15px; margin: 0 0 22px; max-width: 60ch; }
    .epigraph { font-style: italic; color: var(--muted); font-size: 15.5px; border-left: 2px solid var(--accent); padding-left: 14px; margin: 0 0 26px; }

    /* Interactive Service Cards */
    .split { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
    .card { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); padding: 24px; }
    .card.dark { background: #14171a; color: #f4f4f1; border-color: #24292e; }
    .card.dark .muted { color: #a3abb3; }
    .card h3 { margin: 0 0 6px; font-size: 19px; letter-spacing: -0.02em; }
    .pill { display: inline-block; font-size: 11px; font-weight: 650; text-transform: uppercase; letter-spacing: 0.06em; padding: 3px 9px; border-radius: 999px; margin-bottom: 12px; }
    .pill.green { background: var(--accent-soft); color: var(--accent); }
    .pill.dark { background: #223531; color: #9be0d2; }

    .svc-list { display: grid; gap: 8px; margin-top: 16px; }
    .svc-btn { width: 100%; display: flex; justify-content: space-between; align-items: center; gap: 12px; padding: 12px 14px; border-radius: 10px; border: 1px solid var(--line); background: var(--bg); color: var(--ink); cursor: pointer; text-align: left; font-family: inherit; transition: transform .14s ease, border-color .15s ease, background .15s ease; }
    .svc-btn:hover { border-color: var(--accent); transform: translateX(3px); background: #fff; }
    .card.dark .svc-btn { background: #1c2024; border-color: #2a3037; color: #f4f4f1; }
    .card.dark .svc-btn:hover { border-color: #7cc9b8; background: #22282d; }
    .svc-name { font-weight: 650; font-size: 14px; display: block; }
    .svc-desc { font-size: 12.5px; color: var(--muted); display: block; }
    .card.dark .svc-desc { color: #9ca4ac; }
    .svc-arrow { font-size: 13px; color: var(--muted); font-weight: 600; white-space: nowrap; }

    pre.cmd { background: #1c2024; color: #f2f4f3; padding: 14px 16px; border-radius: 10px; font-family: ui-monospace, monospace; font-size: 13px; overflow-x: auto; margin: 18px 0 0; border: 1px solid #2a3037; }

    /* Skarnlabs Studio Band */
    .studio { margin-top: 64px; background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); padding: 30px 32px; display: flex; justify-content: space-between; align-items: center; gap: 24px; flex-wrap: wrap; }
    .studio-copy { max-width: 56ch; }
    .studio-kicker { font-size: 11.5px; font-weight: 700; letter-spacing: 0.09em; text-transform: uppercase; color: var(--accent); margin-bottom: 6px; }
    .studio h3 { margin: 0 0 8px; font-size: 22px; letter-spacing: -0.025em; }
    .studio p { margin: 0; color: var(--muted); font-size: 14.5px; }
    .studio-actions { display: flex; gap: 10px; flex-wrap: wrap; }
    .studio-btn { display: inline-flex; align-items: center; gap: 6px; background: var(--ink); color: #fff; padding: 11px 18px; border-radius: 10px; font-size: 14px; font-weight: 600; text-decoration: none; }
    .studio-btn:hover { opacity: 0.88; text-decoration: none; }
    .studio-btn.outline { background: var(--bg); color: var(--ink); border: 1px solid var(--line); }

    /* Modal Popup */
    .backdrop { position: fixed; inset: 0; background: rgba(17,19,21,0.48); backdrop-filter: blur(4px); display: none; align-items: center; justify-content: center; padding: 20px; z-index: 50; }
    .backdrop.open { display: flex; }
    .modal { background: var(--surface); border: 1px solid var(--line); border-radius: 18px; max-width: 560px; width: 100%; padding: 26px 28px; box-shadow: 0 24px 60px rgba(0,0,0,0.18); animation: modalIn .22s cubic-bezier(.22,1,.36,1) both; max-height: 90vh; overflow-y: auto; }
    .modal-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 14px; }
    .modal-close { background: var(--bg); border: 1px solid var(--line); width: 32px; height: 32px; border-radius: 999px; font-size: 16px; cursor: pointer; color: var(--ink); display: inline-flex; align-items: center; justify-content: center; }
    .modal-close:hover { background: #eceae4; }
    .modal h3 { margin: 4px 0 6px; font-size: 22px; letter-spacing: -0.025em; }
    .modal-steps { display: grid; gap: 10px; margin: 18px 0; }
    .m-step { display: flex; gap: 12px; align-items: flex-start; padding: 12px 14px; border-radius: 10px; background: var(--bg); border: 1px solid var(--line); }
    .m-num { width: 22px; height: 22px; border-radius: 999px; background: var(--accent); color: #fff; font-size: 11px; font-weight: 700; font-family: ui-monospace, monospace; display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 1px; }
    .m-title { font-weight: 650; font-size: 14px; }
    .m-desc { font-size: 13px; color: var(--muted); margin-top: 2px; }
    .m-code { font-family: ui-monospace, monospace; font-size: 12.5px; background: #14171a; color: #eef3f1; padding: 12px 14px; border-radius: 10px; overflow-x: auto; margin: 12px 0; white-space: pre; }
    .m-tools { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 12px; }
    .m-tool { font-family: ui-monospace, monospace; font-size: 11.5px; background: var(--accent-soft); color: var(--accent); padding: 3px 8px; border-radius: 6px; font-weight: 600; }

    footer { margin-top: 52px; padding-top: 24px; border-top: 1px solid var(--line); display: flex; justify-content: space-between; flex-wrap: wrap; gap: 16px; font-size: 13.5px; color: var(--muted); }
    .toast { position: fixed; bottom: 24px; right: 24px; background: var(--ink); color: #fff; padding: 10px 16px; border-radius: 10px; font-size: 13px; font-weight: 500; opacity: 0; transform: translateY(8px); transition: all .18s ease; pointer-events: none; z-index: 60; }
    .toast.show { opacity: 1; transform: translateY(0); }

    @media (max-width: 720px) {
      .stepper, .split { grid-template-columns: 1fr; }
      header { flex-direction: column; align-items: flex-start; gap: 14px; }
    }
  </style>
</head>
<body>
  <div class="wrap">
    <header class="fade-1">
      <a class="brand" href="https://skarnlabs.dk">
        <svg width="28" height="28" viewBox="0 0 28 28" fill="none" aria-hidden="true">
          <rect x="1" y="1" width="26" height="26" rx="7" fill="#111315"/>
          <path d="M8.5 18.5L14 8.5L19.5 18.5" stroke="#F7F6F2" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          <circle cx="14" cy="18.5" r="2" fill="#4DB69F"/>
        </svg>
        <span class="brand-word">
          <span class="brand-name">Skarnlabs</span>
          <span class="brand-sub">DK-MCP · Denmark</span>
        </span>
      </a>
      <nav class="nav">
        <a href="#try">Connect</a>
        <a href="#live">Live test</a>
        <a href="#services">All 15 services</a>
        <a href="https://github.com/thrugz/dk-mcp">GitHub</a>
        <a class="nav-cta" href="https://skarnlabs.dk">skarnlabs.dk →</a>
      </nav>
    </header>

    <div class="hero fade-2" id="try">
      <div class="eyebrow"><span class="dot"></span>Skarnlabs Open Protocol · Zero Login · Zero Tracking</div>
      <h1>Everyday Denmark, quietly connected.</h1>
      <p class="poem">
        Between school plans and soccer rain, cheap midnight kilowatts and things outgrown in the cellar — one open-source MCP server bringing <strong>the rhythm of Danish life</strong> to whichever AI assistant you already use.
      </p>
      <div class="clients-row">
        <span>Works with:</span>
        <span class="client-chip">Claude</span>
        <span class="client-chip">ChatGPT</span>
        <span class="client-chip">Cursor</span>
        <span class="client-chip">VS Code</span>
        <span class="client-chip">Windsurf</span>
        <span class="client-chip">Any MCP client</span>
      </div>

      <div class="connect">
        <div class="connect-head">
          <div class="connect-label">Public MCP Endpoint (Streamable HTTP)</div>
          <div class="live-pill"><span class="dot"></span>Online · 11 public modules · 20 tools</div>
        </div>
        <div class="url-row">
          <div class="url-box" id="mcpUrl">${mcpUrl}</div>
          <button class="btn" onclick="copyText('${mcpUrl}', 'Copied MCP URL')">Copy URL</button>
          <button class="btn secondary" onclick="copyText('claude mcp add dk --transport http ${mcpUrl}', 'Copied CLI command')">CLI</button>
          <button class="btn secondary" onclick="copyText(CURSOR_JSON, 'Copied MCP JSON config')">JSON</button>
        </div>

        <div class="stepper" id="heroStepper">
          <div class="step active" onclick="setStep(0)">
            <div class="step-top"><span class="step-num">1</span><span class="step-title">Copy the URL</span></div>
            <p class="step-desc">No signup, no API key, no cookies. Open to all.</p>
          </div>
          <div class="step" onclick="setStep(1)">
            <div class="step-top"><span class="step-num">2</span><span class="step-title">Add to your AI</span></div>
            <p class="step-desc">Paste into Claude, ChatGPT, Cursor, VS Code, or any MCP client.</p>
          </div>
          <div class="step" onclick="setStep(2)">
            <div class="step-top"><span class="step-num">3</span><span class="step-title">Ask Denmark</span></div>
            <p class="step-desc">DBA, Elpriser &amp; CO2, CVR, REMA 1000, DR, Folketinget &amp; more.</p>
          </div>
        </div>
      </div>

      <div class="demo fade-3" id="live">
        <div class="demo-top">
          <div>
            <div class="connect-label" style="margin-bottom:2px">Live Interactive Demo</div>
            <div style="font-size:14px;color:var(--muted)">Press any button to run a real <code style="font-size:12.5px">POST /mcp</code> query against live Danish data.</div>
          </div>
          <div class="demo-tabs">
            <button class="demo-tab" onclick="runDemo('elpriser_cheapest', {area:'DK2',hours:2}, 'Energinet DayAheadPrices', this)">⚡ Elpriser</button>
            <button class="demo-tab" onclick="runDemo('elpriser_greenest', {area:'DK2'}, 'Energinet CO2', this)">🌱 Grøn strøm</button>
            <button class="demo-tab" onclick="runDemo('cvr_lookup', {cvr:'24256790'}, 'CVR Register', this)">🏢 CVR</button>
            <button class="demo-tab" onclick="runDemo('dk_news', {section:'allenyheder',limit:4}, 'DR Nyheder', this)">📰 DR Nyheder</button>
            <button class="demo-tab" onclick="runDemo('rema_search', {dealsOnly:true,limit:5}, 'REMA 1000', this)">🛒 REMA Tilbud</button>
            <button class="demo-tab" onclick="runDemo('dba_search', {query:'ladcykel',limit:3}, 'DBA.dk', this)">🚲 DBA</button>
          </div>
        </div>
        <div class="demo-flow">
          <span class="flow-node" id="fn1">1. Your AI Client</span>
          <span>→</span>
          <span class="flow-node" id="fn2">2. mcp.skarnlabs.dk/mcp</span>
          <span>→</span>
          <span class="flow-node" id="fn3">3. Danish API</span>
          <span>→</span>
          <span class="flow-node" id="fn4">4. Live Answer ✓</span>
        </div>
        <pre class="demo-out" id="demoOut">Click any button above to watch a live Danish MCP tool call in action.</pre>
      </div>
    </div>

    <section id="services">
      <h2>Open in the cloud. Private on your desk.</h2>
      <p class="epigraph">What belongs to Denmark stays open here. What belongs to you — your bank, your kids' school, your messages — stays encrypted on your own machine.</p>
      <div class="split">
        <div class="card">
          <span class="pill green">Hosted at mcp.skarnlabs.dk · 11 modules · 20 tools</span>
          <h3>Public Danish Data</h3>
          <p class="sub" style="margin-bottom:0">Stateless, read-only, zero cookies, zero user data. Click any module for setup &amp; tools.</p>
          <div class="svc-list">
            <button class="svc-btn" onclick="openService('dba_public')">
              <span><span class="svc-name">DBA.dk (Search &amp; Pricing)</span><span class="svc-desc">Search listings, filters &amp; fair market price checks</span></span>
              <span class="svc-arrow">Guide →</span>
            </button>
            <button class="svc-btn" onclick="openService('elpriser')">
              <span><span class="svc-name">Elpriser &amp; CO2 (Energinet)</span><span class="svc-desc">Hourly DK1/DK2 spot prices, cheapest &amp; greenest hours</span></span>
              <span class="svc-arrow">Guide →</span>
            </button>
            <button class="svc-btn" onclick="openService('rema')">
              <span><span class="svc-name">REMA 1000 (Tilbud &amp; Priser)</span><span class="svc-desc">Live Danish supermarket prices, labels &amp; campaign deals</span></span>
              <span class="svc-arrow">Guide →</span>
            </button>
            <button class="svc-btn" onclick="openService('cvr')">
              <span><span class="svc-name">CVR (Erhvervsstyrelsen)</span><span class="svc-desc">Company lookup, owners, management &amp; status</span></span>
              <span class="svc-arrow">Guide →</span>
            </button>
            <button class="svc-btn" onclick="openService('adresser')">
              <span><span class="svc-name">Adressevælger (DAR)</span><span class="svc-desc">Official post-DAWA address search &amp; WGS84</span></span>
              <span class="svc-arrow">Guide →</span>
            </button>
            <button class="svc-btn" onclick="openService('vejr')">
              <span><span class="svc-name">DMI Vejr (Harmonie)</span><span class="svc-desc">Official DMI weather forecast for any Danish place</span></span>
              <span class="svc-arrow">Guide →</span>
            </button>
            <button class="svc-btn" onclick="openService('dr')">
              <span><span class="svc-name">DR Nyheder</span><span class="svc-desc">Live Danish headlines across indland, penge, politik &amp; sport</span></span>
              <span class="svc-arrow">Guide →</span>
            </button>
            <button class="svc-btn" onclick="openService('folketinget')">
              <span><span class="svc-name">Folketinget (oda.ft.dk)</span><span class="svc-desc">Official Danish Parliament bills, laws &amp; politicians</span></span>
              <span class="svc-arrow">Guide →</span>
            </button>
            <button class="svc-btn" onclick="openService('dst')">
              <span><span class="svc-name">Danmarks Statistik</span><span class="svc-desc">Search &amp; inspect official StatBank datasets</span></span>
              <span class="svc-arrow">Guide →</span>
            </button>
            <button class="svc-btn" onclick="openService('kalender')">
              <span><span class="svc-name">Helligdage &amp; Ugenummer</span><span class="svc-desc">Danish public holidays, ISO week (uge X) &amp; school breaks</span></span>
              <span class="svc-arrow">Guide →</span>
            </button>
            <button class="svc-btn" onclick="openService('valuta')">
              <span><span class="svc-name">Valuta (DKK)</span><span class="svc-desc">Live ECB exchange rates &amp; DKK currency converter</span></span>
              <span class="svc-arrow">Guide →</span>
            </button>
          </div>
        </div>

        <div class="card dark" id="local">
          <span class="pill dark">100% Local on your computer · +4 personal modules</span>
          <h3>Personal Danish Life</h3>
          <p class="muted" style="font-size:14px;margin:0">Encrypted locally in your Keychain. Human approval on every write. Install in one line:</p>
          <div style="display:flex;gap:8px;align-items:center;margin:14px 0 4px;flex-wrap:wrap">
            <pre class="cmd" style="margin:0;flex:1;min-width:220px">curl -fsSL https://mcp.skarnlabs.dk/install.sh | sh</pre>
            <button class="btn" style="background:#236b5d" onclick="copyText('curl -fsSL https://mcp.skarnlabs.dk/install.sh | sh', 'Copied 1-line installer')">Copy</button>
          </div>
          <p class="muted" style="font-size:12px;margin:4px 0 14px">Installs into <code>~/.dk-mcp</code>, configures Claude Desktop, and opens the local Skarnlabs setup UI.</p>
          <div class="svc-list">
            <button class="svc-btn" onclick="openService('bank')">
              <span><span class="svc-name">Bank (Enable Banking PSD2)</span><span class="svc-desc">Read-only balances, Danish spending &amp; subscriptions</span></span>
              <span class="svc-arrow">Setup →</span>
            </button>
            <button class="svc-btn" onclick="openService('dba_local')">
              <span><span class="svc-name">DBA.dk (Full Seller Suite)</span><span class="svc-desc">Draft &amp; publish ads with photos, triage buyer chats</span></span>
              <span class="svc-arrow">Setup →</span>
            </button>
            <button class="svc-btn" onclick="openService('aula')">
              <span><span class="svc-name">Aula (MitID)</span><span class="svc-desc">Weekplans, calendar, messages, sick &amp; pickup</span></span>
              <span class="svc-arrow">Setup →</span>
            </button>
            <button class="svc-btn" onclick="openService('holdsport')">
              <span><span class="svc-name">Holdsport</span><span class="svc-desc">Training, matches, RSVPs &amp; club chat rooms</span></span>
              <span class="svc-arrow">Setup →</span>
            </button>
            <button class="svc-btn" onclick="openService('nemlig')">
              <span><span class="svc-name">Nemlig.com</span><span class="svc-desc">Grocery search, organic filter &amp; basket</span></span>
              <span class="svc-arrow">Setup →</span>
            </button>
          </div>
        </div>
      </div>
    </section>

    <div class="studio">
      <div class="studio-copy">
        <div class="studio-kicker">Crafted by Skarnlabs · Denmark</div>
        <h3>Practical AI, no hype.</h3>
        <p>DK-MCP is open-source giftware for the Danish community. If your company needs private MCP infrastructure — ERP, e-conomic, internal knowledge, or agent workflows that stay inside your own perimeter — that's what we build at Skarnlabs.</p>
      </div>
      <div class="studio-actions">
        <a class="studio-btn" href="https://skarnlabs.dk">Visit skarnlabs.dk →</a>
        <a class="studio-btn outline" href="https://github.com/thrugz/dk-mcp">Inspect source (MIT)</a>
      </div>
    </div>

    <footer>
      <div>© 2026 <a href="https://skarnlabs.dk">Skarnlabs</a> · Built in Denmark · MIT Licence · v${opts.version}</div>
      <div>Not affiliated with DBA, Aula, Holdsport, Nemlig, Energinet, or DMI.</div>
    </footer>
  </div>

  <!-- Animated Service Onboarding Modal -->
  <div class="backdrop" id="modalBackdrop" onclick="if(event.target===this)closeModal()">
    <div class="modal" role="dialog" aria-modal="true">
      <div class="modal-head">
        <div>
          <span class="pill green" id="mBadge"></span>
          <h3 id="mTitle"></h3>
          <div style="font-size:14px;color:var(--muted)" id="mSub"></div>
        </div>
        <button class="modal-close" onclick="closeModal()" aria-label="Close">×</button>
      </div>
      <div class="modal-steps" id="mSteps"></div>
      <pre class="m-code" id="mCode"></pre>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:14px">
        <button class="btn" id="mCopyBtn">Copy command / URL</button>
        <button class="btn secondary" onclick="closeModal()">Done</button>
      </div>
      <div style="font-size:12px;font-weight:650;text-transform:uppercase;letter-spacing:.06em;color:var(--muted)">Included tools</div>
      <div class="m-tools" id="mTools"></div>
    </div>
  </div>

  <div class="toast" id="toast"></div>
  <script>
    const MCP_URL = ${JSON.stringify(mcpUrl)};
    const CURSOR_JSON = ${JSON.stringify(cursorJson)};
    const SERVICES = {
      dba_public: {
        badge: 'Hosted · Zero Login',
        title: 'DBA.dk Search & Price Check',
        sub: 'Research fair second-hand prices and browse DBA listings from any MCP client.',
        steps: [
          ['Copy the hosted URL', 'Add ' + MCP_URL + ' in Claude, ChatGPT, Cursor, VS Code, or any MCP client.'],
          ['Ask for a price check', 'Try: "Hvad er en fair pris for en brugt Bugaboo Fox 3 på DBA?"'],
          ['Zero personal data', 'Read-only public search with polite caching. No DBA account needed.']
        ],
        code: MCP_URL,
        tools: ['dba_search', 'dba_get_listing', 'dba_filters', 'dba_price_check']
      },
      elpriser: {
        badge: 'Hosted · Official Energinet API',
        title: 'Elpriser & CO2 (DK1 & DK2)',
        sub: 'Live Energinet DayAheadPrices hourly spot prices, cheapest windows, and CO2 intensity.',
        steps: [
          ['Connect once', 'Add ' + MCP_URL + ' to your AI assistant.'],
          ['Pick DK1 or DK2', 'DK1 = Jylland & Fyn · DK2 = Sjælland & Bornholm.'],
          ['Plan appliances & EV', 'Ask: "Hvornår er strømmen billigst OG grønnest i DK2 i aften?"']
        ],
        code: MCP_URL,
        tools: ['elpriser_today', 'elpriser_cheapest', 'elpriser_greenest']
      },
      rema: {
        badge: 'Hosted · REMA 1000 Denmark',
        title: 'REMA 1000 Prices & Tilbud',
        sub: 'Search live Danish REMA 1000 prices, organic/dietary labels, and campaign offers.',
        steps: [
          ['Connect once', 'Add ' + MCP_URL + ' to your AI assistant.'],
          ['Search groceries or deals', 'Ask: "Hvad er på tilbud i REMA 1000 lige nu?"'],
          ['Compare against Nemlig', 'Combine with local Nemlig module for smart meal planning.']
        ],
        code: MCP_URL,
        tools: ['rema_search']
      },
      dr: {
        badge: 'Hosted · DR Nyheder RSS',
        title: 'DR Nyheder (Live Danish News)',
        sub: 'Latest Danish news headlines and summaries across indland, udland, penge, politik & sport.',
        steps: [
          ['Connect once', 'Add ' + MCP_URL + ' to your AI assistant.'],
          ['Pick a section or keyword', 'Ask: "Giv mig et kort overblik over dagens nyheder fra DR."'],
          ['Always fresh', '5-minute polite cache directly from DR official feeds.']
        ],
        code: MCP_URL,
        tools: ['dk_news']
      },
      folketinget: {
        badge: 'Hosted · Official oda.ft.dk',
        title: 'Folketinget (Danish Parliament)',
        sub: 'Search official Danish bills (Lovforslag), parliamentary cases, and politicians.',
        steps: [
          ['Connect once', 'Add ' + MCP_URL + ' to your AI assistant.'],
          ['Search bills & laws', 'Ask: "Hvilke nye lovforslag om skole eller skat behandler Folketinget?"'],
          ['Direct official data', 'Powered by Folketinget Open Data API (oda.ft.dk).']
        ],
        code: MCP_URL,
        tools: ['ft_search_cases', 'ft_search_politicians']
      },
      dst: {
        badge: 'Hosted · Official StatBank API',
        title: 'Danmarks Statistik',
        sub: 'Search and inspect official Statistics Denmark tables (inflation, housing, population, wages).',
        steps: [
          ['Connect once', 'Add ' + MCP_URL + ' to your AI assistant.'],
          ['Find any Danish dataset', 'Ask: "Find Danmarks Statistik-tabeller om boligpriser eller inflation."'],
          ['Inspect dimensions', 'Shows exact variables and Statistikbanken links.']
        ],
        code: MCP_URL,
        tools: ['dst_search_tables', 'dst_table_info']
      },
      kalender: {
        badge: 'Hosted · Denmark Calendar',
        title: 'Helligdage & Ugenummer',
        sub: 'Official Danish public holidays, today\'s ISO week number (uge X), and school breaks.',
        steps: [
          ['Connect once', 'Add ' + MCP_URL + ' to your AI assistant.'],
          ['Never miss an uge number', 'Ask: "Hvilken uge er det nu, og hvornår er næste helligdag i Danmark?"'],
          ['School break reference', 'Includes Vinterferie (uge 7/8) and Efterårsferie (uge 42).']
        ],
        code: MCP_URL,
        tools: ['dk_holidays']
      },
      valuta: {
        badge: 'Hosted · Live ECB Rates',
        title: 'Valuta (DKK Converter)',
        sub: 'Live European Central Bank exchange rates for DKK, EUR, USD, SEK, NOK, GBP & more.',
        steps: [
          ['Connect once', 'Add ' + MCP_URL + ' to your AI assistant.'],
          ['Convert instantly', 'Ask: "Hvad er 249 EUR i danske kroner i dag?"'],
          ['Zero API key', 'Updated daily from ECB reference rates.']
        ],
        code: MCP_URL,
        tools: ['dk_currency_convert']
      },
      cvr: {
        badge: 'Hosted · Zero API Key',
        title: 'Danish CVR Company Register',
        sub: 'Verify Danish companies, owners, management, status, and reklamebeskyttelse.',
        steps: [
          ['Connect once', 'Add ' + MCP_URL + ' to your AI assistant.'],
          ['Search by name, CVR, or address', 'Ask: "Tjek CVR på håndværkeren / webshoppen før jeg bestiller."'],
          ['Respects CVR-loven', 'Always flags reklamebeskyttelse and bankruptcy status.']
        ],
        code: MCP_URL,
        tools: ['cvr_lookup', 'cvr_search']
      },
      adresser: {
        badge: 'Hosted · Klimadatastyrelsen',
        title: 'Adressevælger (DAR)',
        sub: 'Official replacement for DAWA (which closed Oct 2026) with WGS84 coordinates.',
        steps: [
          ['Connect once', 'Add ' + MCP_URL + ' to your AI assistant.'],
          ['Phonetic address search', 'Handles typos like "rentemestervej 8 2400".'],
          ['DAR UUID + WGS84', 'Converts EPSG:25832 to WGS84 lat/lon automatically.']
        ],
        code: MCP_URL,
        tools: ['dk_address_search', 'dk_address_details']
      },
      vejr: {
        badge: 'Hosted · DMI Harmonie Model',
        title: 'Danish Weather (DMI)',
        sub: 'Current weather and 3–7 day forecast using DMI Harmonie in m/s and °C.',
        steps: [
          ['Connect once', 'Add ' + MCP_URL + ' to your AI assistant.'],
          ['Any Danish city or address', 'Automatically resolves Danish addresses via Adressevælger.'],
          ['Ask naturally', 'Try: "Skal børnene have regntøj med i Aarhus i morgen?"']
        ],
        code: MCP_URL,
        tools: ['dk_weather']
      },
      bank: {
        badge: '100% Local · Read-Only PSD2',
        title: 'Bank (Enable Banking PSD2)',
        sub: 'Your assistant. Your computer. Your bank. Zero payment tools, zero stored transactions.',
        steps: [
          ['Run local setup UI', 'Start "node dist/index.js ui" (runs strictly on 127.0.0.1:4317).'],
          ['Add free Enable Banking app', 'Create a personal app at enablebanking.com/cp/applications and paste App ID + .pem key.'],
          ['Authorize with MitID', 'Pick your Danish bank (Danske Bank, Nordea, Jyske, Lunar…) — keys stay AES-256-GCM encrypted in your Keychain.']
        ],
        code: 'git clone https://github.com/thrugz/dk-mcp.git\\ncd dk-mcp && npm install && npm run build\\nnode dist/index.js ui',
        tools: ['bank_status', 'bank_list_banks', 'bank_accounts', 'bank_balances', 'bank_transactions', 'bank_spending_summary', 'bank_disconnect']
      },
      dba_local: {
        badge: '100% Local · Human-in-the-loop',
        title: 'DBA.dk Full Seller Suite',
        sub: 'Turn a folder of photos into a priced Danish ad and triage buyer messages.',
        steps: [
          ['Run local setup', 'Clone dk-mcp and run "node dist/index.js setup --write".'],
          ['Log in locally', 'Run "node dist/index.js login dba" (or ask your assistant to call dba_login).'],
          ['Approve every action', 'Drafts are private; publishing, edits, and replies always preview first.']
        ],
        code: 'node dist/index.js setup --write\\nnode dist/index.js login dba',
        tools: ['dba_my_ads', 'dba_my_ad', 'dba_messages', 'dba_conversation', 'dba_draft_ad', 'dba_publish_ad', 'dba_edit_ad', 'dba_send_message', 'dba_ad_action']
      },
      aula: {
        badge: '100% Local · MitID without browser',
        title: 'Aula (School & Daycare)',
        sub: 'Today digest, merged weekplans (EasyIQ, Meebook, Min Uddannelse), calendar & invitations.',
        steps: [
          ['Log in with MitID once', 'Run "AULA_MITID_USERNAME=<id> node dist/index.js login aula" and scan QR in MitID.'],
          ['Auto-refreshing tokens', 'Tokens stay AES-256-GCM encrypted in your Keychain.'],
          ['Ask by child name', 'Try: "Hvad skal børnene huske i skolen i morgen?"']
        ],
        code: 'AULA_MITID_USERNAME=<your-mitid-id> node dist/index.js login aula',
        tools: ['aula_status', 'aula_today', 'aula_weekplan', 'aula_calendar', 'aula_invitations', 'aula_messages', 'aula_presence', 'aula_report_sick', 'aula_set_pickup']
      },
      holdsport: {
        badge: '100% Local · Sports Clubs',
        title: 'Holdsport',
        sub: 'Upcoming training, matches, RSVPs (Tilmeld/Afmeld), messages & team chat.',
        steps: [
          ['Add local credentials', 'Set HOLDSPORT_USER and HOLDSPORT_PASSWORD in your MCP client env.'],
          ['Danish name matching', 'Understands æ/ø/å and prefixes like "U12 Aarhus".'],
          ['Never marks read', 'Reads messages and chat rooms without changing unread state.']
        ],
        code: 'HOLDSPORT_USER=you@example.dk HOLDSPORT_PASSWORD=... node dist/index.js status',
        tools: ['holdsport_status', 'holdsport_overview', 'holdsport_activities', 'holdsport_messages', 'holdsport_join', 'holdsport_decline']
      },
      nemlig: {
        badge: '100% Local · Checkout stays with you',
        title: 'Nemlig.com Groceries',
        sub: 'Search products (with organic filter) and fill your basket. Never places an order.',
        steps: [
          ['Add local credentials', 'Set NEMLIG_USERNAME and NEMLIG_PASSWORD in your MCP client env.'],
          ['Plan & fill basket', 'Ask your assistant to add dinner ingredients (preferring Øko).'],
          ['You check out', 'Review and pay yourself on nemlig.com or in the app.']
        ],
        code: 'NEMLIG_USERNAME=you@example.dk NEMLIG_PASSWORD=... node dist/index.js status',
        tools: ['nemlig_search', 'nemlig_basket', 'nemlig_add', 'nemlig_set_quantity', 'nemlig_clear']
      }
    };

    let currentStep = 0;
    let stepTimer = setInterval(() => setStep((currentStep + 1) % 3, true), 3600);
    function setStep(i, fromTimer) {
      if (!fromTimer) clearInterval(stepTimer);
      currentStep = i;
      document.querySelectorAll('#heroStepper .step').forEach((el, idx) => el.classList.toggle('active', idx === i));
    }

    function openService(key) {
      const s = SERVICES[key];
      if (!s) return;
      document.getElementById('mBadge').textContent = s.badge;
      document.getElementById('mTitle').textContent = s.title;
      document.getElementById('mSub').textContent = s.sub;
      document.getElementById('mSteps').innerHTML = s.steps.map((st, idx) =>
        '<div class="m-step"><span class="m-num">' + (idx + 1) + '</span><div><div class="m-title">' + st[0] + '</div><div class="m-desc">' + st[1] + '</div></div></div>'
      ).join('');
      document.getElementById('mCode').textContent = s.code;
      document.getElementById('mCopyBtn').onclick = () => copyText(s.code, 'Copied to clipboard');
      document.getElementById('mTools').innerHTML = s.tools.map(t => '<span class="m-tool">' + t + '</span>').join('');
      document.getElementById('modalBackdrop').classList.add('open');
    }

    function closeModal() {
      document.getElementById('modalBackdrop').classList.remove('open');
    }
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

    async function runDemo(toolName, args, sourceLabel, btn) {
      document.querySelectorAll('.demo-tab').forEach(b => b.classList.remove('running'));
      btn.classList.add('running');
      const out = document.getElementById('demoOut');
      const f = [1,2,3,4].map(n => document.getElementById('fn' + n));
      f.forEach(el => el.classList.remove('lit'));
      f[2].textContent = '3. ' + sourceLabel;
      out.classList.add('loading');
      out.textContent = 'Calling ' + toolName + '…';

      f[0].classList.add('lit');
      setTimeout(() => f[1].classList.add('lit'), 120);
      setTimeout(() => f[2].classList.add('lit'), 260);

      try {
        const res = await fetch('/mcp', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'accept': 'application/json, text/event-stream' },
          body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: toolName, arguments: args } })
        });
        const raw = await res.text();
        const dataLine = raw.split('\\n').find(l => l.startsWith('data: '));
        const parsed = JSON.parse(dataLine ? dataLine.slice(6) : raw);
        const text = parsed?.result?.content?.[0]?.text || raw;
        f[3].classList.add('lit');
        out.classList.remove('loading');
        out.textContent = text;
      } catch (e) {
        out.classList.remove('loading');
        out.textContent = 'Error: ' + e.message;
      }
    }

    function copyText(text, msg) {
      navigator.clipboard.writeText(text).then(() => {
        const t = document.getElementById('toast');
        t.textContent = msg;
        t.classList.add('show');
        clearTimeout(window._tt);
        window._tt = setTimeout(() => t.classList.remove('show'), 2000);
      });
    }
  </script>
</body>
</html>`;
}
