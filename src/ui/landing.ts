/**
 * Tasteful Skarnlabs-styled mini website served at GET / on mcp.skarnlabs.dk.
 * Explains in bold, simple terms how to connect and use DK-MCP — both the
 * zero-PII hosted public server and the 100% local private super-MCP.
 */

export function renderLandingHtml(opts: { mcpUrl?: string; version: string }): string {
  const mcpUrl = opts.mcpUrl ?? 'https://mcp.skarnlabs.dk/mcp';
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>DK-MCP — Your AI, connected to Denmark · Skarnlabs</title>
  <meta name="description" content="One MCP server for everyday life in Denmark. Try public Danish tools in 10 seconds with zero login, or run locally for DBA, Bank, Aula, Holdsport, and Nemlig." />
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
    html, body { margin: 0; padding: 0; background: var(--bg); color: var(--ink); font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif; -webkit-font-smoothing: antialiased; line-height: 1.55; }
    a { color: var(--accent); text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { max-width: 920px; margin: 0 auto; padding: 36px 24px 80px; }

    /* Top bar */
    header { display: flex; justify-content: space-between; align-items: center; padding-bottom: 44px; border-bottom: 1px solid var(--line); }
    .brand { display: flex; align-items: center; gap: 10px; font-weight: 700; letter-spacing: -0.02em; font-size: 15px; color: var(--ink); }
    .dot { width: 9px; height: 9px; border-radius: 50%; background: var(--accent); display: inline-block; }
    .nav { display: flex; gap: 20px; font-size: 14px; color: var(--muted); }
    .nav a { color: var(--muted); }
    .nav a:hover { color: var(--ink); text-decoration: none; }

    /* Hero */
    .hero { padding: 56px 0 40px; }
    .eyebrow { display: inline-flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; color: var(--accent); background: var(--accent-soft); padding: 5px 12px; border-radius: 999px; margin-bottom: 20px; }
    h1 { font-size: clamp(36px, 6vw, 56px); line-height: 1.05; letter-spacing: -0.035em; margin: 0 0 18px; font-weight: 750; max-width: 16ch; }
    .lead { font-size: clamp(17px, 2.2vw, 20px); color: var(--muted); max-width: 56ch; margin: 0 0 32px; }
    .lead strong { color: var(--ink); font-weight: 600; }

    /* Connect Box */
    .connect { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); padding: 24px 26px; box-shadow: 0 1px 2px rgba(17,19,21,0.03); }
    .connect-label { font-size: 12px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.07em; color: var(--muted); margin-bottom: 10px; }
    .url-row { display: flex; gap: 10px; align-items: center; flex-wrap: wrap; }
    .url-box { flex: 1; min-width: 240px; font-family: ui-monospace, SFMono-Regular, "JetBrains Mono", Menlo, monospace; font-size: 15px; background: var(--bg); border: 1px solid var(--line); border-radius: 10px; padding: 13px 16px; color: var(--ink); user-select: all; }
    button.btn { background: var(--ink); color: #fff; border: 0; border-radius: 10px; padding: 13px 20px; font-size: 14px; font-weight: 600; cursor: pointer; transition: opacity .15s ease; }
    button.btn:hover { opacity: 0.88; }
    button.btn.secondary { background: var(--bg); color: var(--ink); border: 1px solid var(--line); }

    .steps { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-top: 22px; padding-top: 20px; border-top: 1px solid var(--line); }
    .step-num { font-family: ui-monospace, monospace; font-size: 12px; font-weight: 700; color: var(--accent); margin-bottom: 4px; }
    .step-title { font-weight: 650; font-size: 14px; margin-bottom: 4px; }
    .step-desc { font-size: 13.5px; color: var(--muted); margin: 0; }

    /* Sections */
    section { margin-top: 56px; }
    h2 { font-size: 26px; letter-spacing: -0.025em; margin: 0 0 8px; font-weight: 700; }
    .sub { color: var(--muted); font-size: 15px; margin: 0 0 24px; }

    /* Prompts */
    .prompts { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
    .prompt { background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 16px 18px; cursor: pointer; text-align: left; transition: border-color .15s ease; }
    .prompt:hover { border-color: var(--accent); }
    .prompt-tag { font-size: 11px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.06em; color: var(--accent); margin-bottom: 6px; }
    .prompt-text { font-size: 14.5px; color: var(--ink); font-weight: 500; margin: 0; }

    /* Two-column split */
    .split { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; }
    .card { background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius); padding: 24px; }
    .card.dark { background: #14171a; color: #f4f4f1; border-color: #24292e; }
    .card.dark .muted { color: #a3abb3; }
    .card.dark code { background: #22272c; color: #e8f2ef; }
    .card h3 { margin: 0 0 6px; font-size: 19px; letter-spacing: -0.02em; }
    .pill { display: inline-block; font-size: 11px; font-weight: 650; text-transform: uppercase; letter-spacing: 0.06em; padding: 3px 9px; border-radius: 999px; margin-bottom: 12px; }
    .pill.green { background: var(--accent-soft); color: var(--accent); }
    .pill.dark { background: #223531; color: #9be0d2; }
    .list { list-style: none; padding: 0; margin: 16px 0 0; display: grid; gap: 10px; font-size: 14px; }
    .list li { display: flex; justify-content: space-between; gap: 12px; padding-bottom: 10px; border-bottom: 1px solid var(--line); }
    .card.dark .list li { border-color: #262c32; }
    .list li:last-child { border-bottom: 0; padding-bottom: 0; }
    .svc-name { font-weight: 600; }
    .svc-desc { color: var(--muted); text-align: right; font-size: 13px; }
    .card.dark .svc-desc { color: #9ca4ac; }

    pre.cmd { background: #1c2024; color: #f2f4f3; padding: 14px 16px; border-radius: 10px; font-family: ui-monospace, monospace; font-size: 13px; overflow-x: auto; margin: 18px 0 0; }

    footer { margin-top: 68px; padding-top: 24px; border-top: 1px solid var(--line); display: flex; justify-content: space-between; flex-wrap: wrap; gap: 16px; font-size: 13.5px; color: var(--muted); }
    .toast { position: fixed; bottom: 24px; right: 24px; background: var(--ink); color: #fff; padding: 10px 16px; border-radius: 10px; font-size: 13px; font-weight: 500; opacity: 0; transform: translateY(8px); transition: all .18s ease; pointer-events: none; }
    .toast.show { opacity: 1; transform: translateY(0); }

    @media (max-width: 720px) {
      .steps, .prompts, .split { grid-template-columns: 1fr; }
      header { flex-direction: column; align-items: flex-start; gap: 14px; }
    }
  </style>
</head>
<body>
  <div class="wrap">
    <header>
      <a class="brand" href="https://skarnlabs.dk"><span class="dot"></span>Skarnlabs · DK-MCP</a>
      <nav class="nav">
        <a href="#try">Try now</a>
        <a href="#privacy">Privacy model</a>
        <a href="#local">Run locally</a>
        <a href="https://github.com/thrugz/dk-mcp">GitHub</a>
      </nav>
    </header>

    <div class="hero" id="try">
      <div class="eyebrow">Public Read-Only · Zero Login · Zero Tracking</div>
      <h1>Your AI, connected to Denmark.</h1>
      <p class="lead">
        One open-source MCP server for everyday life in Denmark. Connect <strong>Claude Web, Mobile, or Desktop</strong> in 10 seconds for public Danish data — or run it locally for your private accounts.
      </p>

      <div class="connect">
        <div class="connect-label">Public MCP Endpoint (Streamable HTTP)</div>
        <div class="url-row">
          <div class="url-box" id="mcpUrl">${mcpUrl}</div>
          <button class="btn" onclick="copyText('${mcpUrl}', 'Copied MCP URL')">Copy URL</button>
          <button class="btn secondary" onclick="copyText('claude mcp add dk --transport http ${mcpUrl}', 'Copied Claude Code command')">Claude Code</button>
        </div>

        <div class="steps">
          <div>
            <div class="step-num">01</div>
            <div class="step-title">Copy the URL</div>
            <p class="step-desc">No signup, no API key, no cookies. It just works.</p>
          </div>
          <div>
            <div class="step-num">02</div>
            <div class="step-title">Add to Claude</div>
            <p class="step-desc">Settings → Connectors → Add custom connector → paste URL.</p>
          </div>
          <div>
            <div class="step-num">03</div>
            <div class="step-title">Ask in Danish or English</div>
            <p class="step-desc">Search DBA, check electricity prices, CVR, addresses &amp; DMI weather.</p>
          </div>
        </div>
      </div>
    </div>

    <section>
      <h2>Try asking Claude</h2>
      <p class="sub">Click any prompt to copy it and test your connection immediately.</p>
      <div class="prompts">
        <button class="prompt" onclick="copyText(this.querySelector('.prompt-text').textContent, 'Copied prompt')">
          <div class="prompt-tag">DBA.dk · Price check</div>
          <p class="prompt-text">Hvad er en fair pris for en brugt MacBook Air M2 på DBA lige nu?</p>
        </button>
        <button class="prompt" onclick="copyText(this.querySelector('.prompt-text').textContent, 'Copied prompt')">
          <div class="prompt-tag">Elpriser · DK1 / DK2</div>
          <p class="prompt-text">Hvornår er strømmen billigst i DK2 i aften til 2 timers vask?</p>
        </button>
        <button class="prompt" onclick="copyText(this.querySelector('.prompt-text').textContent, 'Copied prompt')">
          <div class="prompt-tag">CVR · Due diligence</div>
          <p class="prompt-text">Slå CVR 24256790 op og vis ejere, direktion og status.</p>
        </button>
        <button class="prompt" onclick="copyText(this.querySelector('.prompt-text').textContent, 'Copied prompt')">
          <div class="prompt-tag">DMI Weather · Addresses</div>
          <p class="prompt-text">Hvordan bliver vejret i Aarhus de næste 3 dage ifølge DMI?</p>
        </button>
      </div>
    </section>

    <section id="privacy">
      <h2>Public here. Private on your own machine.</h2>
      <p class="sub">Personal Danish logins (MitID, bank, DBA, Aula) never touch our servers. Ever.</p>
      <div class="split">
        <div class="card">
          <span class="pill green">Hosted at mcp.skarnlabs.dk</span>
          <h3>Public Danish Data</h3>
          <p class="sub" style="margin-bottom:0">Stateless, read-only, zero cookies, zero user data.</p>
          <ul class="list">
            <li><span class="svc-name">DBA.dk</span><span class="svc-desc">Search, listings &amp; price checks</span></li>
            <li><span class="svc-name">Elpriser</span><span class="svc-desc">Energinet DK1/DK2 + cheapest hours</span></li>
            <li><span class="svc-name">CVR</span><span class="svc-desc">Company lookup, owners &amp; status</span></li>
            <li><span class="svc-name">Adressevælger</span><span class="svc-desc">Official DAR addresses &amp; WGS84</span></li>
            <li><span class="svc-name">DMI Vejr</span><span class="svc-desc">DMI Harmonie Danish forecast</span></li>
          </ul>
        </div>

        <div class="card dark" id="local">
          <span class="pill dark">100% Local on your computer</span>
          <h3>Personal Danish Life</h3>
          <p class="muted" style="font-size:14px;margin:0">Encrypted locally in your Keychain. Human approval on every write.</p>
          <ul class="list">
            <li><span class="svc-name">Bank (PSD2)</span><span class="svc-desc">Read-only balances, spending &amp; subscriptions</span></li>
            <li><span class="svc-name">DBA.dk (Full)</span><span class="svc-desc">Draft &amp; publish ads, reply to buyers</span></li>
            <li><span class="svc-name">Aula (MitID)</span><span class="svc-desc">Weekplans, calendar, messages, sick/pickup</span></li>
            <li><span class="svc-name">Holdsport</span><span class="svc-desc">Training, matches, RSVPs &amp; club chat</span></li>
            <li><span class="svc-name">Nemlig.com</span><span class="svc-desc">Grocery search &amp; basket (you check out)</span></li>
          </ul>
          <pre class="cmd">git clone https://github.com/thrugz/dk-mcp.git
cd dk-mcp && npm install && npm run build
node dist/index.js ui</pre>
        </div>
      </div>
    </section>

    <footer>
      <div>Built by <a href="https://skarnlabs.dk">Skarnlabs</a> in Denmark · MIT Licence · v${opts.version}</div>
      <div>Need a private MCP for your Danish business? <a href="https://skarnlabs.dk">Talk to Skarnlabs →</a></div>
    </footer>
  </div>

  <div class="toast" id="toast"></div>
  <script>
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
