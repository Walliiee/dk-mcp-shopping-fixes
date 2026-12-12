/**
 * Authentic Skarnlabs-branded mini website served at GET / on mcp.skarnlabs.dk.
 * Visual identity matches skarnlabs.dk:
 *   - Signal Yellow (#EAFF00) canvas + Deep Ink (#0a0a0a) chamfered plates + Lens Orange (#FF7A00)
 *   - Official shattered geometric SL mark & favicon
 *   - Schibsted Grotesk (500/700/900) + JetBrains Mono (500/700)
 *   - Bilingual EN + DA following browser language with instant DA / EN switcher
 *   - All 15 Danish modules (11 public / 20 tools + 4 personal local), 1-line /install.sh installer,
 *     animated onboarding stepper, interactive service modals, and live POST /mcp demo
 */

import {
  SKARNLABS_HEAD_ASSETS,
  SKARNLABS_LOGO_SVG,
  SKARNLABS_SHARDS_CSS,
  SKARNLABS_SHARDS_HTML,
  SKARNLABS_SHARDS_SCRIPT,
} from './brand.js';
import type { UiLang } from './i18n.js';

interface ServiceCopy {
  badge: string;
  title: string;
  sub: string;
  steps: [string, string][];
  code: string;
  tools: string[];
}

interface LandingCopy {
  title: string;
  description: string;
  navConnect: string;
  navLive: string;
  navServices: string;
  eyebrow: string;
  h1: string;
  poemHtml: string;
  worksWith: string;
  anyClient: string;
  endpointLabel: string;
  onlinePill: string;
  copyUrl: string;
  copyShort: string;
  copiedUrl: string;
  copiedCli: string;
  copiedJson: string;
  copiedInstaller: string;
  copiedGeneric: string;
  step1Title: string;
  step1Desc: string;
  step2Title: string;
  step2Desc: string;
  step3Title: string;
  step3Desc: string;
  demoLabel: string;
  demoSubHtml: string;
  flow1: string;
  flow3Default: string;
  flow4: string;
  demoIdle: string;
  demoCalling: string;
  servicesH2: string;
  epigraph: string;
  pubPill: string;
  pubH3: string;
  pubSub: string;
  privPill: string;
  privH3: string;
  privSub: string;
  installNoteHtml: string;
  guideArrow: string;
  setupArrow: string;
  svcDbaPubName: string;
  svcDbaPubDesc: string;
  svcElName: string;
  svcElDesc: string;
  svcRemaName: string;
  svcRemaDesc: string;
  svcCvrName: string;
  svcCvrDesc: string;
  svcAddrName: string;
  svcAddrDesc: string;
  svcVejrName: string;
  svcVejrDesc: string;
  svcDrName: string;
  svcDrDesc: string;
  svcFtName: string;
  svcFtDesc: string;
  svcDstName: string;
  svcDstDesc: string;
  svcKalName: string;
  svcKalDesc: string;
  svcValName: string;
  svcValDesc: string;
  svcBankName: string;
  svcBankDesc: string;
  svcDbaLocName: string;
  svcDbaLocDesc: string;
  svcAulaName: string;
  svcAulaDesc: string;
  svcHoldsportName: string;
  svcHoldsportDesc: string;
  svcNemligName: string;
  svcNemligDesc: string;
  studioKicker: string;
  studioH3: string;
  studioBody: string;
  studioVisit: string;
  studioSource: string;
  footerLeftHtml: string;
  footerRight: string;
  modalCopy: string;
  modalDone: string;
  modalToolsLabel: string;
  services: Record<string, ServiceCopy>;
}

export function buildCopy(mcpUrl: string, version: string): Record<UiLang, LandingCopy> {
  return {
    en: {
      title: 'DK-MCP — Everyday Denmark, quietly connected · Skarnlabs',
      description:
        'One open-source MCP server for everyday life in Denmark, crafted by Skarnlabs. Works with Claude, ChatGPT, Cursor, VS Code, and any MCP client.',
      navConnect: 'Connect',
      navLive: 'Live test',
      navServices: 'All 15 services',
      eyebrow: 'Skarnlabs Open Protocol · Zero Login · Zero Tracking',
      h1: 'Everyday Denmark, quietly connected.',
      poemHtml:
        'Between school plans and soccer rain, cheap midnight kilowatts and things outgrown in the cellar — one open-source MCP server bringing <strong>the rhythm of Danish life</strong> to whichever AI assistant you already use.',
      worksWith: 'Works with:',
      anyClient: 'Any MCP client',
      endpointLabel: 'Public MCP Endpoint (Streamable HTTP)',
      onlinePill: 'Online · 11 public modules · 20 tools',
      copyUrl: 'Copy URL',
      copyShort: 'Copy',
      copiedUrl: 'Copied MCP URL',
      copiedCli: 'Copied CLI command',
      copiedJson: 'Copied MCP JSON config',
      copiedInstaller: 'Copied 1-line installer',
      copiedGeneric: 'Copied to clipboard',
      step1Title: 'Copy the URL',
      step1Desc: 'No signup, no API key, no cookies. Open to all.',
      step2Title: 'Add to your AI',
      step2Desc: 'Paste into Claude, ChatGPT, Cursor, VS Code, or any MCP client.',
      step3Title: 'Ask Denmark',
      step3Desc: 'DBA, Elpriser & CO2, CVR, REMA 1000, DR, Folketinget & more.',
      demoLabel: 'Live Interactive Demo',
      demoSubHtml: 'Press any button to run a real <code>POST /mcp</code> query against live Danish data.',
      flow1: '1. Your AI Client',
      flow3Default: '3. Danish API',
      flow4: '4. Live Answer ✓',
      demoIdle: 'Click any button above to watch a live Danish MCP tool call in action.',
      demoCalling: 'Calling',
      servicesH2: 'Open in the cloud. Private on your desk.',
      epigraph:
        "What belongs to Denmark stays open here. What belongs to you — your bank, your kids' school, your messages — stays encrypted on your own machine.",
      pubPill: 'Hosted at mcp.skarnlabs.dk · 11 modules · 20 tools',
      pubH3: 'Public Danish Data',
      pubSub: 'Stateless, read-only, zero cookies, zero user data. Click any module for setup & tools.',
      privPill: '100% Local on your computer · +4 personal modules',
      privH3: 'Personal Danish Life',
      privSub: 'Encrypted locally in your Keychain. Human approval on every write. Install in one line:',
      installNoteHtml:
        'Installs into <code>~/.dk-mcp</code>, configures Claude Desktop, and opens the local Skarnlabs setup UI.',
      guideArrow: 'Guide →',
      setupArrow: 'Setup →',
      svcDbaPubName: 'DBA.dk (Search & Pricing)',
      svcDbaPubDesc: 'Search listings, filters & fair market price checks',
      svcElName: 'Elpriser & CO2 (Energinet)',
      svcElDesc: 'Hourly DK1/DK2 spot prices, cheapest & greenest hours',
      svcRemaName: 'REMA 1000 (Tilbud & Priser)',
      svcRemaDesc: 'Live Danish supermarket prices, labels & campaign deals',
      svcCvrName: 'CVR (Erhvervsstyrelsen)',
      svcCvrDesc: 'Company lookup, owners, management & status',
      svcAddrName: 'Adressevælger (DAR)',
      svcAddrDesc: 'Official post-DAWA address search & WGS84',
      svcVejrName: 'DMI Vejr (Harmonie)',
      svcVejrDesc: 'Official DMI weather forecast for any Danish place',
      svcDrName: 'DR Nyheder',
      svcDrDesc: 'Live Danish headlines across indland, penge, politik & sport',
      svcFtName: 'Folketinget (oda.ft.dk)',
      svcFtDesc: 'Official Danish Parliament bills, laws & politicians',
      svcDstName: 'Danmarks Statistik',
      svcDstDesc: 'Search & inspect official StatBank datasets',
      svcKalName: 'Helligdage & Ugenummer',
      svcKalDesc: 'Danish public holidays, ISO week (uge X) & school breaks',
      svcValName: 'Valuta (DKK)',
      svcValDesc: 'Live ECB exchange rates & DKK currency converter',
      svcBankName: 'Bank (Enable Banking PSD2)',
      svcBankDesc: 'Read-only balances, Danish spending & subscriptions',
      svcDbaLocName: 'DBA.dk (Full Seller Suite)',
      svcDbaLocDesc: 'Draft & publish ads with photos, triage buyer chats',
      svcAulaName: 'Aula (MitID)',
      svcAulaDesc: 'Weekplans, calendar, messages, sick & pickup',
      svcHoldsportName: 'Holdsport',
      svcHoldsportDesc: 'Training, matches, RSVPs & club chat rooms',
      svcNemligName: 'Nemlig.com',
      svcNemligDesc: 'Grocery search, organic filter & basket',
      studioKicker: 'Crafted by Skarnlabs · Copenhagen',
      studioH3: 'AI systems your team actually runs.',
      studioBody:
        "DK-MCP is open-source giftware for the Danish community. If your company needs private MCP infrastructure — ERP, e-conomic, internal knowledge, or production AI agents wired into your real tools — that's what we build at Skarnlabs.",
      studioVisit: 'Visit skarnlabs.dk →',
      studioSource: 'Inspect source (MIT)',
      footerLeftHtml: `© 2026 <a href="https://skarnlabs.dk">Skarnlabs</a> · Built in Copenhagen · MIT Licence · v${version}`,
      footerRight: 'Not affiliated with DBA, Aula, Holdsport, Nemlig, REMA 1000, DR, Energinet, or DMI.',
      modalCopy: 'Copy command / URL',
      modalDone: 'Done',
      modalToolsLabel: 'Included tools',
      services: {
        dba_public: {
          badge: 'Hosted · Zero Login',
          title: 'DBA.dk Search & Price Check',
          sub: 'Research fair second-hand prices and browse DBA listings from any MCP client.',
          steps: [
            ['Copy the hosted URL', `Add ${mcpUrl} in Claude, ChatGPT, Cursor, VS Code, or any MCP client.`],
            ['Ask for a price check', 'Try: "Hvad er en fair pris for en brugt Bugaboo Fox 3 på DBA?"'],
            ['Zero personal data', 'Read-only public search with polite caching. No DBA account needed.'],
          ],
          code: mcpUrl,
          tools: ['dba_search', 'dba_get_listing', 'dba_filters', 'dba_price_check'],
        },
        elpriser: {
          badge: 'Hosted · Official Energinet API',
          title: 'Elpriser & CO2 (DK1 & DK2)',
          sub: 'Live Energinet DayAheadPrices hourly spot prices, cheapest windows, and CO2 intensity.',
          steps: [
            ['Connect once', `Add ${mcpUrl} to your AI assistant.`],
            ['Pick DK1 or DK2', 'DK1 = Jylland & Fyn · DK2 = Sjælland & Bornholm.'],
            ['Plan appliances & EV', 'Ask: "Hvornår er strømmen billigst OG grønnest i DK2 i aften?"'],
          ],
          code: mcpUrl,
          tools: ['elpriser_today', 'elpriser_cheapest', 'elpriser_greenest'],
        },
        rema: {
          badge: 'Hosted · REMA 1000 Denmark',
          title: 'REMA 1000 Prices & Tilbud',
          sub: 'Search live Danish REMA 1000 prices, organic/dietary labels, and campaign offers.',
          steps: [
            ['Connect once', `Add ${mcpUrl} to your AI assistant.`],
            ['Search groceries or deals', 'Ask: "Hvad er på tilbud i REMA 1000 lige nu?"'],
            ['Compare against Nemlig', 'Combine with local Nemlig module for smart meal planning.'],
          ],
          code: mcpUrl,
          tools: ['rema_search'],
        },
        dr: {
          badge: 'Hosted · DR Nyheder RSS',
          title: 'DR Nyheder (Live Danish News)',
          sub: 'Latest Danish news headlines and summaries across indland, udland, penge, politik & sport.',
          steps: [
            ['Connect once', `Add ${mcpUrl} to your AI assistant.`],
            ['Pick a section or keyword', 'Ask: "Giv mig et kort overblik over dagens nyheder fra DR."'],
            ['Always fresh', '5-minute polite cache directly from DR official feeds.'],
          ],
          code: mcpUrl,
          tools: ['dk_news'],
        },
        folketinget: {
          badge: 'Hosted · Official oda.ft.dk',
          title: 'Folketinget (Danish Parliament)',
          sub: 'Search official Danish bills (Lovforslag), parliamentary cases, and politicians.',
          steps: [
            ['Connect once', `Add ${mcpUrl} to your AI assistant.`],
            ['Search bills & laws', 'Ask: "Hvilke nye lovforslag om skole eller skat behandler Folketinget?"'],
            ['Direct official data', 'Powered by Folketinget Open Data API (oda.ft.dk).'],
          ],
          code: mcpUrl,
          tools: ['ft_search_cases', 'ft_search_politicians'],
        },
        dst: {
          badge: 'Hosted · Official StatBank API',
          title: 'Danmarks Statistik',
          sub: 'Search and inspect official Statistics Denmark tables (inflation, housing, population, wages).',
          steps: [
            ['Connect once', `Add ${mcpUrl} to your AI assistant.`],
            ['Find any Danish dataset', 'Ask: "Find Danmarks Statistik-tabeller om boligpriser eller inflation."'],
            ['Inspect dimensions', 'Shows exact variables and Statistikbanken links.'],
          ],
          code: mcpUrl,
          tools: ['dst_search_tables', 'dst_table_info'],
        },
        kalender: {
          badge: 'Hosted · Denmark Calendar',
          title: 'Helligdage & Ugenummer',
          sub: "Official Danish public holidays, today's ISO week number (uge X), and school breaks.",
          steps: [
            ['Connect once', `Add ${mcpUrl} to your AI assistant.`],
            ['Never miss an uge number', 'Ask: "Hvilken uge er det nu, og hvornår er næste helligdag i Danmark?"'],
            ['School break reference', 'Includes Vinterferie (uge 7/8) and Efterårsferie (uge 42).'],
          ],
          code: mcpUrl,
          tools: ['dk_holidays'],
        },
        valuta: {
          badge: 'Hosted · Live ECB Rates',
          title: 'Valuta (DKK Converter)',
          sub: 'Live European Central Bank exchange rates for DKK, EUR, USD, SEK, NOK, GBP & more.',
          steps: [
            ['Connect once', `Add ${mcpUrl} to your AI assistant.`],
            ['Convert instantly', 'Ask: "Hvad er 249 EUR i danske kroner i dag?"'],
            ['Zero API key', 'Updated daily from ECB reference rates.'],
          ],
          code: mcpUrl,
          tools: ['dk_currency_convert'],
        },
        cvr: {
          badge: 'Hosted · Zero API Key',
          title: 'Danish CVR Company Register',
          sub: 'Verify Danish companies, owners, management, status, and reklamebeskyttelse.',
          steps: [
            ['Connect once', `Add ${mcpUrl} to your AI assistant.`],
            ['Search by name, CVR, or address', 'Ask: "Tjek CVR på håndværkeren / webshoppen før jeg bestiller."'],
            ['Respects CVR-loven', 'Always flags reklamebeskyttelse and bankruptcy status.'],
          ],
          code: mcpUrl,
          tools: ['cvr_lookup', 'cvr_search'],
        },
        adresser: {
          badge: 'Hosted · Klimadatastyrelsen',
          title: 'Adressevælger (DAR)',
          sub: 'Official replacement for DAWA (which closed Oct 2026) with WGS84 coordinates.',
          steps: [
            ['Connect once', `Add ${mcpUrl} to your AI assistant.`],
            ['Phonetic address search', 'Handles typos like "rentemestervej 8 2400".'],
            ['DAR UUID + WGS84', 'Converts EPSG:25832 to WGS84 lat/lon automatically.'],
          ],
          code: mcpUrl,
          tools: ['dk_address_search', 'dk_address_details'],
        },
        vejr: {
          badge: 'Hosted · DMI Harmonie Model',
          title: 'Danish Weather (DMI)',
          sub: 'Current weather and 3–7 day forecast using DMI Harmonie in m/s and °C.',
          steps: [
            ['Connect once', `Add ${mcpUrl} to your AI assistant.`],
            ['Any Danish city or address', 'Automatically resolves Danish addresses via Adressevælger.'],
            ['Ask naturally', 'Try: "Skal børnene have regntøj med i Aarhus i morgen?"'],
          ],
          code: mcpUrl,
          tools: ['dk_weather'],
        },
        bank: {
          badge: '100% Local · Read-Only PSD2',
          title: 'Bank (Enable Banking PSD2)',
          sub: 'Your assistant. Your computer. Your bank. Zero payment tools, zero stored transactions.',
          steps: [
            ['Run local setup UI', 'Start "node dist/index.js ui" (runs strictly on 127.0.0.1:4317).'],
            ['Add free Enable Banking app', 'Create a personal app at enablebanking.com/cp/applications and paste App ID + .pem key.'],
            ['Authorize with MitID', 'Pick your Danish bank (Danske Bank, Nordea, Jyske, Lunar…) — keys stay AES-256-GCM encrypted in your Keychain.'],
          ],
          code: 'curl -fsSL https://mcp.skarnlabs.dk/install.sh | sh',
          tools: ['bank_status', 'bank_list_banks', 'bank_accounts', 'bank_balances', 'bank_transactions', 'bank_spending_summary', 'bank_disconnect'],
        },
        dba_local: {
          badge: '100% Local · Human-in-the-loop',
          title: 'DBA.dk Full Seller Suite',
          sub: 'Turn a folder of photos into a priced Danish ad and triage buyer messages.',
          steps: [
            ['Run local setup', 'Run the 1-line installer or "node dist/index.js setup --write".'],
            ['Log in locally', 'Run "node dist/index.js login dba" (or ask your assistant to call dba_login).'],
            ['Approve every action', 'Drafts are private; publishing, edits, and replies always preview first.'],
          ],
          code: 'node dist/index.js setup --write\nnode dist/index.js login dba',
          tools: ['dba_my_ads', 'dba_my_ad', 'dba_messages', 'dba_conversation', 'dba_draft_ad', 'dba_publish_ad', 'dba_edit_ad', 'dba_send_message', 'dba_ad_action'],
        },
        aula: {
          badge: '100% Local · MitID without browser',
          title: 'Aula (School & Daycare)',
          sub: 'Today digest, merged weekplans (EasyIQ, Meebook, Min Uddannelse), calendar & invitations.',
          steps: [
            ['Log in with MitID once', 'Run "AULA_MITID_USERNAME=<id> node dist/index.js login aula" and scan QR in MitID.'],
            ['Auto-refreshing tokens', 'Tokens stay AES-256-GCM encrypted in your Keychain.'],
            ['Ask by child name', 'Try: "Hvad skal børnene huske i skolen i morgen?"'],
          ],
          code: 'AULA_MITID_USERNAME=<your-mitid-id> node dist/index.js login aula',
          tools: ['aula_status', 'aula_today', 'aula_weekplan', 'aula_calendar', 'aula_invitations', 'aula_messages', 'aula_presence', 'aula_report_sick', 'aula_set_pickup'],
        },
        holdsport: {
          badge: '100% Local · Sports Clubs',
          title: 'Holdsport',
          sub: 'Upcoming training, matches, RSVPs (Tilmeld/Afmeld), messages & team chat.',
          steps: [
            ['Add local credentials', 'Set HOLDSPORT_USER and HOLDSPORT_PASSWORD in your MCP client env.'],
            ['Danish name matching', 'Understands æ/ø/å and prefixes like "U12 Aarhus".'],
            ['Never marks read', 'Reads messages and chat rooms without changing unread state.'],
          ],
          code: 'HOLDSPORT_USER=you@example.dk HOLDSPORT_PASSWORD=... node dist/index.js status',
          tools: ['holdsport_status', 'holdsport_overview', 'holdsport_activities', 'holdsport_messages', 'holdsport_join', 'holdsport_decline'],
        },
        nemlig: {
          badge: '100% Local · Checkout stays with you',
          title: 'Nemlig.com Groceries',
          sub: 'Search products (with organic filter) and fill your basket. Never places an order.',
          steps: [
            ['Add local credentials', 'Set NEMLIG_USERNAME and NEMLIG_PASSWORD in your MCP client env.'],
            ['Plan & fill basket', 'Ask your assistant to add dinner ingredients (preferring Øko).'],
            ['You check out', 'Review and pay yourself on nemlig.com or in the app.'],
          ],
          code: 'NEMLIG_USERNAME=you@example.dk NEMLIG_PASSWORD=... node dist/index.js status',
          tools: ['nemlig_search', 'nemlig_basket', 'nemlig_add', 'nemlig_set_quantity', 'nemlig_clear'],
        },
      },
    },
    da: {
      title: 'DK-MCP — Hverdagens Danmark, stille forbundet · Skarnlabs',
      description:
        'Én open-source MCP-server til hverdagen i Danmark, bygget af Skarnlabs. Virker med Claude, ChatGPT, Cursor, VS Code og enhver MCP-klient.',
      navConnect: 'Forbind',
      navLive: 'Live test',
      navServices: 'Alle 15 tjenester',
      eyebrow: 'Skarnlabs Open Protocol · Ingen Login · Ingen Tracking',
      h1: 'Hverdagens Danmark, stille forbundet.',
      poemHtml:
        'Mellem ugeplaner og fodboldregn, billige nattetimer og ting der er vokset ud af kælderen — én open-source MCP-server der forbinder <strong>rytmen i dansk hverdag</strong> med den AI-assistent du allerede bruger.',
      worksWith: 'Virker med:',
      anyClient: 'Enhver MCP-klient',
      endpointLabel: 'Offentligt MCP-endpoint (Streamable HTTP)',
      onlinePill: 'Online · 11 offentlige moduler · 20 værktøjer',
      copyUrl: 'Kopiér URL',
      copyShort: 'Kopiér',
      copiedUrl: 'MCP-URL kopieret',
      copiedCli: 'CLI-kommando kopieret',
      copiedJson: 'MCP JSON-konfig kopieret',
      copiedInstaller: '1-linjers installer kopieret',
      copiedGeneric: 'Kopieret til udklipsholder',
      step1Title: 'Kopiér URL’en',
      step1Desc: 'Ingen konto, ingen API-nøgle, ingen cookies. Åben for alle.',
      step2Title: 'Tilføj til din AI',
      step2Desc: 'Indsæt i Claude, ChatGPT, Cursor, VS Code eller en anden MCP-klient.',
      step3Title: 'Spørg Danmark',
      step3Desc: 'DBA, elpriser & CO2, CVR, REMA 1000, DR, Folketinget m.m.',
      demoLabel: 'Live interaktiv demo',
      demoSubHtml: 'Tryk på en knap for at køre en ægte <code>POST /mcp</code>-forespørgsel mod live danske data.',
      flow1: '1. Din AI-klient',
      flow3Default: '3. Dansk API',
      flow4: '4. Live svar ✓',
      demoIdle: 'Klik på en knap ovenfor for at se et live dansk MCP-kald i aktion.',
      demoCalling: 'Kalder',
      servicesH2: 'Åben i skyen. Privat på dit skrivebord.',
      epigraph:
        'Det der tilhører Danmark forbliver åbent her. Det der tilhører dig — din bank, dine børns skole, dine beskeder — forbliver krypteret på din egen maskine.',
      pubPill: 'Hostet på mcp.skarnlabs.dk · 11 moduler · 20 værktøjer',
      pubH3: 'Offentlige danske data',
      pubSub: 'Stateless, read-only, ingen cookies, ingen brugerdata. Klik på et modul for opsætning og værktøjer.',
      privPill: '100% lokalt på din computer · +4 personlige moduler',
      privH3: 'Personligt dansk liv',
      privSub: 'Krypteret lokalt i din Nøglering. Manuel godkendelse ved enhver ændring. Installér med én linje:',
      installNoteHtml:
        'Installerer i <code>~/.dk-mcp</code>, konfigurerer Claude Desktop og åbner den lokale Skarnlabs opsætnings-UI.',
      guideArrow: 'Guide →',
      setupArrow: 'Opsætning →',
      svcDbaPubName: 'DBA.dk (Søgning & priser)',
      svcDbaPubDesc: 'Søg annoncer, filtre og fair brugtpris-tjek',
      svcElName: 'Elpriser & CO2 (Energinet)',
      svcElDesc: 'Timepriser for DK1/DK2, billigste og grønneste timer',
      svcRemaName: 'REMA 1000 (Tilbud & priser)',
      svcRemaDesc: 'Live danske supermarkedspriser, mærker og kampagnetilbud',
      svcCvrName: 'CVR (Erhvervsstyrelsen)',
      svcCvrDesc: 'Virksomhedsopslag, ejere, ledelse og status',
      svcAddrName: 'Adressevælger (DAR)',
      svcAddrDesc: 'Officiel post-DAWA adressesøgning og WGS84',
      svcVejrName: 'DMI Vejr (Harmonie)',
      svcVejrDesc: 'Officiel DMI-vejrudsigt for enhver dansk lokation',
      svcDrName: 'DR Nyheder',
      svcDrDesc: 'Live danske overskrifter fra indland, penge, politik & sport',
      svcFtName: 'Folketinget (oda.ft.dk)',
      svcFtDesc: 'Officielle danske lovforslag, sager og politikere',
      svcDstName: 'Danmarks Statistik',
      svcDstDesc: 'Søg og gennemse officielle Statistikbanken-tabeller',
      svcKalName: 'Helligdage & ugenummer',
      svcKalDesc: 'Danske helligdage, ISO-ugenummer (uge X) og skoleferier',
      svcValName: 'Valuta (DKK)',
      svcValDesc: 'Live ECB-valutakurser og DKK-omregner',
      svcBankName: 'Bank (Enable Banking PSD2)',
      svcBankDesc: 'Read-only saldi, dansk forbrug og abonnementer',
      svcDbaLocName: 'DBA.dk (Fuld sælgerpakke)',
      svcDbaLocDesc: 'Kladde og udgiv annoncer med fotos, håndtér køberbeskeder',
      svcAulaName: 'Aula (MitID)',
      svcAulaDesc: 'Ugeplaner, kalender, beskeder, sygemelding og hentning',
      svcHoldsportName: 'Holdsport',
      svcHoldsportDesc: 'Træning, kampe, til-/afmelding og holdchat',
      svcNemligName: 'Nemlig.com',
      svcNemligDesc: 'Dagligvaresøgning, økologifilter og indkøbskurv',
      studioKicker: 'Bygget af Skarnlabs · København',
      studioH3: 'AI-systemer dit team faktisk driver.',
      studioBody:
        'DK-MCP er open-source til det danske fællesskab. Har din virksomhed brug for privat MCP-infrastruktur — ERP, e-conomic, intern viden eller produktionsklare AI-agenter koblet til jeres rigtige værktøjer — så er det dét vi bygger hos Skarnlabs.',
      studioVisit: 'Besøg skarnlabs.dk →',
      studioSource: 'Se kildekode (MIT)',
      footerLeftHtml: `© 2026 <a href="https://skarnlabs.dk">Skarnlabs</a> · Bygget i København · MIT-licens · v${version}`,
      footerRight: 'Ikke tilknyttet DBA, Aula, Holdsport, Nemlig, REMA 1000, DR, Energinet eller DMI.',
      modalCopy: 'Kopiér kommando / URL',
      modalDone: 'Færdig',
      modalToolsLabel: 'Inkluderede værktøjer',
      services: {
        dba_public: {
          badge: 'Hostet · Ingen login',
          title: 'DBA.dk søgning & pristjek',
          sub: 'Undersøg fair brugtpriser og gennemse DBA-annoncer fra enhver MCP-klient.',
          steps: [
            ['Kopiér den hostede URL', `Tilføj ${mcpUrl} i Claude, ChatGPT, Cursor, VS Code eller en anden MCP-klient.`],
            ['Bed om et pristjek', 'Prøv: "Hvad er en fair pris for en brugt Bugaboo Fox 3 på DBA?"'],
            ['Ingen persondata', 'Read-only offentlig søgning med skånsom caching. Ingen DBA-konto krævet.'],
          ],
          code: mcpUrl,
          tools: ['dba_search', 'dba_get_listing', 'dba_filters', 'dba_price_check'],
        },
        elpriser: {
          badge: 'Hostet · Officielt Energinet API',
          title: 'Elpriser & CO2 (DK1 & DK2)',
          sub: 'Live Energinet DayAheadPrices timepriser, billigste tidsvinduer og CO2-udledning.',
          steps: [
            ['Forbind én gang', `Tilføj ${mcpUrl} til din AI-assistent.`],
            ['Vælg DK1 eller DK2', 'DK1 = Jylland & Fyn · DK2 = Sjælland & Bornholm.'],
            ['Planlæg vask & elbil', 'Spørg: "Hvornår er strømmen billigst OG grønnest i DK2 i aften?"'],
          ],
          code: mcpUrl,
          tools: ['elpriser_today', 'elpriser_cheapest', 'elpriser_greenest'],
        },
        rema: {
          badge: 'Hostet · REMA 1000 Danmark',
          title: 'REMA 1000 priser & tilbud',
          sub: 'Søg live REMA 1000 priser, økologi-/kostmærker og aktuelle kampagnetilbud.',
          steps: [
            ['Forbind én gang', `Tilføj ${mcpUrl} til din AI-assistent.`],
            ['Søg varer eller tilbud', 'Spørg: "Hvad er på tilbud i REMA 1000 lige nu?"'],
            ['Sammenlign med Nemlig', 'Kombinér med det lokale Nemlig-modul til smart madplanlægning.'],
          ],
          code: mcpUrl,
          tools: ['rema_search'],
        },
        dr: {
          badge: 'Hostet · DR Nyheder RSS',
          title: 'DR Nyheder (Live danske nyheder)',
          sub: 'Seneste danske nyhedsoverskrifter på tværs af indland, udland, penge, politik & sport.',
          steps: [
            ['Forbind én gang', `Tilføj ${mcpUrl} til din AI-assistent.`],
            ['Vælg sektion eller emne', 'Spørg: "Giv mig et kort overblik over dagens nyheder fra DR."'],
            ['Altid opdateret', '5 minutters skånsom cache direkte fra DR’s officielle feeds.'],
          ],
          code: mcpUrl,
          tools: ['dk_news'],
        },
        folketinget: {
          badge: 'Hostet · Officiel oda.ft.dk',
          title: 'Folketinget (Lovforslag & politikere)',
          sub: 'Søg officielle danske lovforslag, folketings-sager og politikere.',
          steps: [
            ['Forbind én gang', `Tilføj ${mcpUrl} til din AI-assistent.`],
            ['Søg love & sager', 'Spørg: "Hvilke nye lovforslag om skole eller skat behandler Folketinget?"'],
            ['Direkte officielle data', 'Drevet af Folketingets Åbne Data API (oda.ft.dk).'],
          ],
          code: mcpUrl,
          tools: ['ft_search_cases', 'ft_search_politicians'],
        },
        dst: {
          badge: 'Hostet · Officiel Statistikbanken API',
          title: 'Danmarks Statistik',
          sub: 'Søg og gennemse officielle Statistikbanken-tabeller (inflation, boliger, befolkning, løn).',
          steps: [
            ['Forbind én gang', `Tilføj ${mcpUrl} til din AI-assistent.`],
            ['Find ethvert dansk datasæt', 'Spørg: "Find Danmarks Statistik-tabeller om boligpriser eller inflation."'],
            ['Se dimensioner', 'Viser præcise variable og direkte links til Statistikbanken.'],
          ],
          code: mcpUrl,
          tools: ['dst_search_tables', 'dst_table_info'],
        },
        kalender: {
          badge: 'Hostet · Dansk kalender',
          title: 'Helligdage & ugenummer',
          sub: 'Officielle danske helligdage, dagens ISO-ugenummer (uge X) og skoleferier.',
          steps: [
            ['Forbind én gang', `Tilføj ${mcpUrl} til din AI-assistent.`],
            ['Altid styr på ugenummeret', 'Spørg: "Hvilken uge er det nu, og hvornår er næste helligdag i Danmark?"'],
            ['Skoleferie-oversigt', 'Inkluderer Vinterferie (uge 7/8) og Efterårsferie (uge 42).'],
          ],
          code: mcpUrl,
          tools: ['dk_holidays'],
        },
        valuta: {
          badge: 'Hostet · Live ECB-kurser',
          title: 'Valuta (DKK-omregner)',
          sub: 'Live kurser fra Den Europæiske Centralbank for DKK, EUR, USD, SEK, NOK, GBP m.fl.',
          steps: [
            ['Forbind én gang', `Tilføj ${mcpUrl} til din AI-assistent.`],
            ['Omregn med det samme', 'Spørg: "Hvad er 249 EUR i danske kroner i dag?"'],
            ['Ingen API-nøgle', 'Opdateres dagligt fra ECB’s referencekurser.'],
          ],
          code: mcpUrl,
          tools: ['dk_currency_convert'],
        },
        cvr: {
          badge: 'Hostet · Ingen API-nøgle',
          title: 'Dansk CVR-register',
          sub: 'Tjek danske virksomheder, ejere, ledelse, status og reklamebeskyttelse.',
          steps: [
            ['Forbind én gang', `Tilføj ${mcpUrl} til din AI-assistent.`],
            ['Søg på navn, CVR eller adresse', 'Spørg: "Tjek CVR på håndværkeren / webshoppen før jeg bestiller."'],
            ['Respekterer CVR-loven', 'Markerer altid reklamebeskyttelse og konkursstatus.'],
          ],
          code: mcpUrl,
          tools: ['cvr_lookup', 'cvr_search'],
        },
        adresser: {
          badge: 'Hostet · Klimadatastyrelsen',
          title: 'Adressevælger (DAR)',
          sub: 'Officiel afløser for DAWA (lukket okt. 2026) med WGS84-koordinater.',
          steps: [
            ['Forbind én gang', `Tilføj ${mcpUrl} til din AI-assistent.`],
            ['Fonetisk adressesøgning', 'Håndterer slåfejl som "rentemestervej 8 2400".'],
            ['DAR UUID + WGS84', 'Konverterer automatisk EPSG:25832 til WGS84 bredde/længde.'],
          ],
          code: mcpUrl,
          tools: ['dk_address_search', 'dk_address_details'],
        },
        vejr: {
          badge: 'Hostet · DMI Harmonie-model',
          title: 'Dansk vejr (DMI)',
          sub: 'Aktuelt vejr og 3–7 dages prognose fra DMI Harmonie i m/s og °C.',
          steps: [
            ['Forbind én gang', `Tilføj ${mcpUrl} til din AI-assistent.`],
            ['Enhver dansk by eller adresse', 'Slår automatisk danske adresser op via Adressevælger.'],
            ['Spørg naturligt', 'Prøv: "Skal børnene have regntøj med i Aarhus i morgen?"'],
          ],
          code: mcpUrl,
          tools: ['dk_weather'],
        },
        bank: {
          badge: '100% lokalt · Read-only PSD2',
          title: 'Bank (Enable Banking PSD2)',
          sub: 'Din assistent. Din computer. Din bank. Ingen betalingsværktøjer, ingen gemte transaktioner.',
          steps: [
            ['Start lokal opsætnings-UI', 'Kør 1-linjers installeren eller "node dist/index.js ui" (udelukkende 127.0.0.1:4317).'],
            ['Opret gratis Enable Banking-app', 'Lav en personlig app på enablebanking.com/cp/applications og indsæt App ID + .pem-nøgle.'],
            ['Godkend med MitID', 'Vælg din danske bank (Danske Bank, Nordea, Jyske, Lunar…) — nøgler krypteres med AES-256-GCM lokalt.'],
          ],
          code: 'curl -fsSL https://mcp.skarnlabs.dk/install.sh | sh',
          tools: ['bank_status', 'bank_list_banks', 'bank_accounts', 'bank_balances', 'bank_transactions', 'bank_spending_summary', 'bank_disconnect'],
        },
        dba_local: {
          badge: '100% lokalt · Manuel godkendelse',
          title: 'DBA.dk fuld sælgerpakke',
          sub: 'Gør en mappe fotos til en prissat dansk annonce og håndtér køberbeskeder.',
          steps: [
            ['Kør lokal opsætning', 'Kør 1-linjers installeren eller "node dist/index.js setup --write".'],
            ['Log ind lokalt', 'Kør "node dist/index.js login dba" (eller bed din assistent kalde dba_login).'],
            ['Godkend hver handling', 'Kladder er private; udgivelse, redigering og svar vises altid til godkendelse først.'],
          ],
          code: 'node dist/index.js setup --write\nnode dist/index.js login dba',
          tools: ['dba_my_ads', 'dba_my_ad', 'dba_messages', 'dba_conversation', 'dba_draft_ad', 'dba_publish_ad', 'dba_edit_ad', 'dba_send_message', 'dba_ad_action'],
        },
        aula: {
          badge: '100% lokalt · MitID uden browser',
          title: 'Aula (Skole & dagtilbud)',
          sub: 'Dagens overblik, samlede ugeplaner (EasyIQ, Meebook, Min Uddannelse), kalender og invitationer.',
          steps: [
            ['Log ind med MitID én gang', 'Kør "AULA_MITID_USERNAME=<id> node dist/index.js login aula" og scan QR i MitID.'],
            ['Automatisk fornyelse', 'Tokens gemmes AES-256-GCM-krypteret i din Nøglering.'],
            ['Spørg på barnets navn', 'Prøv: "Hvad skal børnene huske i skolen i morgen?"'],
          ],
          code: 'AULA_MITID_USERNAME=<dit-mitid-id> node dist/index.js login aula',
          tools: ['aula_status', 'aula_today', 'aula_weekplan', 'aula_calendar', 'aula_invitations', 'aula_messages', 'aula_presence', 'aula_report_sick', 'aula_set_pickup'],
        },
        holdsport: {
          badge: '100% lokalt · Sportsklubber',
          title: 'Holdsport',
          sub: 'Kommende træning, kampe, til-/afmelding, beskeder og holdchat.',
          steps: [
            ['Tilføj lokale loginoplysninger', 'Sæt HOLDSPORT_USER og HOLDSPORT_PASSWORD i din MCP-klients env.'],
            ['Dansk navnegenkendelse', 'Forstår æ/ø/å og præfikser som "U12 Aarhus".'],
            ['Markerer aldrig som læst', 'Læser beskeder og chatrum uden at ændre ulæst-status.'],
          ],
          code: 'HOLDSPORT_USER=dig@eksempel.dk HOLDSPORT_PASSWORD=... node dist/index.js status',
          tools: ['holdsport_status', 'holdsport_overview', 'holdsport_activities', 'holdsport_messages', 'holdsport_join', 'holdsport_decline'],
        },
        nemlig: {
          badge: '100% lokalt · Du betaler selv',
          title: 'Nemlig.com dagligvarer',
          sub: 'Søg varer (med økologifilter) og fyld kurven. Gennemfører aldrig en ordre.',
          steps: [
            ['Tilføj lokale loginoplysninger', 'Sæt NEMLIG_USERNAME og NEMLIG_PASSWORD i din MCP-klients env.'],
            ['Planlæg & fyld kurv', 'Bed din assistent tilføje aftensmadens varer (gerne Øko).'],
            ['Du godkender betaling', 'Gennemgå og betal selv på nemlig.com eller i appen.'],
          ],
          code: 'NEMLIG_USERNAME=dig@eksempel.dk NEMLIG_PASSWORD=... node dist/index.js status',
          tools: ['nemlig_search', 'nemlig_basket', 'nemlig_add', 'nemlig_set_quantity', 'nemlig_clear'],
        },
      },
    },
  };
}

export function renderLandingHtml(opts: { mcpUrl?: string; version: string; lang?: UiLang }): string {
  const mcpUrl = opts.mcpUrl ?? 'https://mcp.skarnlabs.dk/mcp';
  const lang: UiLang = opts.lang ?? 'en';
  const allCopy = buildCopy(mcpUrl, opts.version);
  const c = allCopy[lang];
  const cursorJson = JSON.stringify({ mcpServers: { dk: { url: mcpUrl } } }, null, 2);

  return `<!doctype html>
<html lang="${lang}">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  ${SKARNLABS_HEAD_ASSETS}
  <title>${c.title}</title>
  <meta name="description" content="${c.description}" />
  <style>
    :root {
      --font-sans: "Schibsted Grotesk", "Helvetica Neue", Arial, sans-serif;
      --font-mono: "JetBrains Mono", ui-monospace, "SF Mono", Menlo, monospace;
      --bg: #f6f6f2;
      --surface: #ffffff;
      --surface-alt: #efefea;
      --line: #dfdfd8;
      --muted: #5a5a56;
      --sig: #EAFF00;
      --lens: #FF7A00;
      --ink: #0a0a0a;
      --ink-card: #111112;
      --ink-soft: #1a1a1c;
      --on-dark: #f4f4ee;
      --on-dark-muted: rgba(244, 244, 238, 0.68);
      --ch: 11px;
      --ch-sm: 7px;
    }
    * { box-sizing: border-box; }
    html, body {
      margin: 0;
      padding: 0;
      background: var(--bg);
      color: var(--ink);
      font-family: var(--font-sans);
      -webkit-font-smoothing: antialiased;
      line-height: 1.55;
      scroll-behavior: smooth;
    }
    a { color: inherit; text-decoration: none; }
    a:hover { text-decoration: underline; }
    .wrap { position: relative; z-index: 1; max-width: 1000px; margin: 0 auto; padding: 26px max(18px, 4vw) 88px; }
    ${SKARNLABS_SHARDS_CSS}

    /* Signature Skarnlabs chamfered plate */
    .plate {
      background: var(--ink-card);
      color: var(--sig);
      clip-path: polygon(0 0, calc(100% - var(--ch)) 0, 100% var(--ch), 100% 100%, var(--ch) 100%, 0 calc(100% - var(--ch)));
    }
    .plate-sm {
      clip-path: polygon(0 0, calc(100% - var(--ch-sm)) 0, 100% var(--ch-sm), 100% 100%, var(--ch-sm) 100%, 0 calc(100% - var(--ch-sm)));
    }

    @keyframes fadeUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
    @keyframes pulseDot { 0%, 100% { transform: scale(1); opacity: 1; } 50% { transform: scale(1.35); opacity: 0.55; } }
    @keyframes modalIn { from { opacity: 0; transform: translateY(14px) scale(0.985); } to { opacity: 1; transform: translateY(0) scale(1); } }
    @keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }

    .fade-1 { animation: fadeUp .4s cubic-bezier(.16,1,.3,1) both; }
    .fade-2 { animation: fadeUp .5s .07s cubic-bezier(.16,1,.3,1) both; }
    .fade-3 { animation: fadeUp .6s .14s cubic-bezier(.16,1,.3,1) both; }

    /* Top bar — Skarnlabs chamfered mark on calm canvas */
    header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 16px;
      padding-bottom: 22px;
      border-bottom: 1px solid var(--line);
    }
    .mark {
      display: inline-flex;
      align-items: center;
      gap: 11px;
      padding: 9px 16px;
      font-weight: 900;
      letter-spacing: 0.14em;
      font-size: 0.8rem;
      text-transform: uppercase;
      text-decoration: none;
    }
    .mark:hover { text-decoration: none; opacity: 0.92; }
    .mark__logo { height: 1.45em; width: auto; flex: none; display: block; }
    .mark__sep { opacity: 0.35; font-family: var(--font-mono); font-weight: 500; }
    .mark__sub { font-family: var(--font-mono); font-size: 0.7rem; letter-spacing: 0.1em; font-weight: 700; color: var(--on-dark); }

    .nav { display: flex; gap: 18px; align-items: center; flex-wrap: wrap; }
    .nav a {
      font-family: var(--font-mono);
      font-size: 0.72rem;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--muted);
      text-decoration: none;
      transition: color .15s ease;
    }
    .nav a:hover { color: var(--ink); text-decoration: none; }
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
    .nav-cta {
      padding: 8px 14px !important;
      color: var(--sig) !important;
      font-weight: 700 !important;
      text-decoration: none !important;
    }
    .nav-cta:hover { opacity: 0.88; }

    /* Hero */
    .hero { padding: 48px 0 28px; }
    .eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-family: var(--font-mono);
      font-size: 0.7rem;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      padding: 6px 13px;
      margin-bottom: 22px;
      color: var(--on-dark);
    }
    .dot {
      width: 7px;
      height: 7px;
      background: var(--sig);
      display: inline-block;
      animation: pulseDot 2.4s ease-in-out infinite;
    }
    h1 {
      font-size: clamp(38px, 6vw, 60px);
      line-height: 1.02;
      letter-spacing: -0.038em;
      margin: 0 0 20px;
      font-weight: 900;
      max-width: 16ch;
    }
    .poem {
      font-size: clamp(17px, 2.1vw, 19.5px);
      color: var(--muted);
      max-width: 58ch;
      margin: 0 0 18px;
      line-height: 1.6;
      font-weight: 500;
    }
    .poem strong { color: var(--ink); font-weight: 700; }
    .clients-row {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
      align-items: center;
      margin: 0 0 30px;
      font-family: var(--font-mono);
      font-size: 0.7rem;
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--muted);
    }
    .client-chip { padding: 4px 10px; border: 1px solid var(--line); background: var(--surface); color: var(--ink); font-weight: 600; }

    /* Connect Plate */
    .connect { padding: 26px 28px; color: var(--on-dark); }
    .connect-head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 10px; margin-bottom: 14px; }
    .connect-label { font-family: var(--font-mono); font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.11em; color: var(--on-dark-muted); }
    .live-pill { display: inline-flex; align-items: center; gap: 7px; font-family: var(--font-mono); font-size: 0.7rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--sig); }
    .url-row { display: flex; gap: 8px; align-items: stretch; flex-wrap: wrap; }
    .url-box {
      flex: 1;
      min-width: 240px;
      font-family: var(--font-mono);
      font-size: 14px;
      font-weight: 600;
      background: #1a1a1c;
      border: 1px solid rgba(255, 255, 255, 0.14);
      padding: 12px 15px;
      color: var(--on-dark);
      user-select: all;
      display: flex;
      align-items: center;
    }
    button.btn {
      background: var(--sig);
      color: var(--ink);
      border: 0;
      padding: 12px 17px;
      font-family: var(--font-mono);
      font-size: 0.74rem;
      font-weight: 700;
      letter-spacing: 0.09em;
      text-transform: uppercase;
      cursor: pointer;
      transition: transform .12s ease, opacity .15s ease, background .15s ease;
    }
    button.btn:hover { opacity: 0.9; }
    button.btn:active { transform: scale(0.98); }
    button.btn.secondary { background: transparent; color: var(--on-dark); border: 1px solid rgba(255, 255, 255, 0.22); }
    button.btn.secondary:hover { border-color: var(--sig); color: var(--sig); }

    /* Animated 3-step onboarding bar */
    .stepper { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 22px; padding-top: 20px; border-top: 1px solid rgba(255, 255, 255, 0.1); }
    .step { padding: 12px 14px; border: 1px solid rgba(255, 255, 255, 0.08); transition: all .25s ease; cursor: pointer; }
    .step.active { background: rgba(234, 255, 0, 0.06); border-color: rgba(234, 255, 0, 0.45); }
    .step-top { display: flex; align-items: center; gap: 9px; margin-bottom: 5px; }
    .step-num { width: 22px; height: 22px; display: inline-flex; align-items: center; justify-content: center; font-family: var(--font-mono); font-size: 10.5px; font-weight: 700; border: 1px solid rgba(255, 255, 255, 0.22); color: var(--on-dark-muted); transition: all .2s ease; }
    .step.active .step-num { background: var(--sig); color: var(--ink); border-color: var(--sig); }
    .step-title { font-weight: 700; font-size: 14px; color: var(--on-dark); }
    .step-desc { font-size: 12.5px; color: var(--on-dark-muted); margin: 0; }

    /* Live Demo Box */
    .demo { margin-top: 20px; background: var(--surface); border: 1px solid var(--line); padding: 22px 24px; }
    .demo-top { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 12px; }
    .demo-label { font-family: var(--font-mono); font-size: 0.7rem; font-weight: 700; letter-spacing: 0.11em; text-transform: uppercase; color: var(--muted); margin-bottom: 3px; }
    .demo-sub { font-size: 14px; color: var(--muted); font-weight: 500; }
    .demo-sub code { font-family: var(--font-mono); font-weight: 600; font-size: 12.5px; background: var(--surface-alt); color: var(--ink); padding: 1px 5px; }
    .demo-tabs { display: flex; gap: 7px; flex-wrap: wrap; }
    .demo-tab {
      background: var(--bg);
      color: var(--ink);
      border: 1px solid var(--line);
      padding: 7px 12px;
      font-family: var(--font-mono);
      font-size: 0.69rem;
      font-weight: 700;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      cursor: pointer;
      transition: background .15s ease, color .15s ease, border-color .15s ease;
    }
    .demo-tab:hover { border-color: var(--ink); }
    .demo-tab.running { background: var(--ink-card); color: var(--sig); border-color: var(--ink-card); }
    .demo-flow { display: flex; align-items: center; gap: 8px; font-family: var(--font-mono); font-size: 0.69rem; font-weight: 600; color: var(--muted); margin: 14px 0 11px; flex-wrap: wrap; }
    .flow-node { padding: 4px 9px; border: 1px solid var(--line); background: var(--bg); color: var(--muted); transition: all .2s ease; }
    .flow-node.lit { background: var(--ink-card); color: var(--sig); border-color: var(--ink-card); }
    .demo-out { background: var(--ink-card); color: #e8e8e2; padding: 15px 17px; font-family: var(--font-mono); font-size: 12.5px; white-space: pre-wrap; min-height: 84px; margin: 0; overflow-x: auto; }
    .demo-out.loading { background: linear-gradient(90deg, #111112 25%, #1d1d20 50%, #111112 75%); background-size: 200% 100%; animation: shimmer 1.3s infinite; }

    /* Sections */
    section { margin-top: 60px; }
    h2 { font-size: clamp(26px, 3.8vw, 34px); letter-spacing: -0.03em; margin: 0 0 10px; font-weight: 900; line-height: 1.08; }
    .epigraph { font-size: 15.5px; color: var(--muted); font-weight: 500; border-left: 3px solid var(--ink); padding-left: 15px; margin: 0 0 26px; max-width: 64ch; }

    /* Interactive Service Cards */
    .split { display: grid; grid-template-columns: 1fr 1fr; gap: 18px; align-items: start; }
    .card { border: 1px solid var(--line); background: var(--surface); padding: 25px; }
    .card.dark { background: var(--ink-card); color: var(--on-dark); border: 0; }
    .card h3 { margin: 0 0 6px; font-size: 20px; letter-spacing: -0.02em; font-weight: 800; }
    .card-sub { font-size: 14px; color: var(--muted); margin: 0; font-weight: 500; }
    .card.dark .card-sub { color: var(--on-dark-muted); }
    .install-row { display: flex; gap: 8px; align-items: stretch; margin: 14px 0 6px; flex-wrap: wrap; }
    .install-note { font-size: 12px; color: var(--on-dark-muted); margin: 4px 0 14px; }
    .install-note code { font-family: var(--font-mono); color: var(--sig); }
    .pill { display: inline-block; font-family: var(--font-mono); font-size: 0.66rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.09em; padding: 4px 9px; margin-bottom: 13px; }
    .pill.ink { background: var(--ink-card); color: var(--sig); }
    .pill.sig { background: rgba(234, 255, 0, 0.14); color: var(--sig); border: 1px solid rgba(234, 255, 0, 0.35); }

    .svc-list { display: grid; gap: 7px; margin-top: 16px; }
    .svc-btn {
      width: 100%;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      padding: 11px 13px;
      border: 1px solid var(--line);
      background: var(--bg);
      color: var(--ink);
      cursor: pointer;
      text-align: left;
      font-family: inherit;
      transition: transform .12s ease, background .15s ease, border-color .15s ease;
    }
    .svc-btn:hover { background: var(--surface); border-color: var(--ink); transform: translateX(3px); }
    .card.dark .svc-btn { background: var(--ink-soft); border: 1px solid rgba(255, 255, 255, 0.1); color: var(--on-dark); }
    .card.dark .svc-btn:hover { border-color: var(--sig); background: #222226; }
    .svc-name { font-weight: 700; font-size: 14px; display: block; }
    .svc-desc { font-size: 12.5px; color: var(--muted); display: block; }
    .card.dark .svc-desc { color: var(--on-dark-muted); }
    .svc-arrow { font-family: var(--font-mono); font-size: 0.7rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.07em; color: var(--muted); white-space: nowrap; }
    .card.dark .svc-arrow { color: var(--sig); opacity: 0.85; }

    pre.cmd {
      background: #1a1a1c;
      color: var(--sig);
      padding: 11px 13px;
      font-family: var(--font-mono);
      font-size: 12px;
      overflow-x: auto;
      margin: 0;
      border: 1px solid rgba(255, 255, 255, 0.14);
      flex: 1;
      min-width: 220px;
    }

    /* Skarnlabs Studio Band */
    .studio { margin-top: 60px; padding: 30px 32px; color: var(--on-dark); display: flex; justify-content: space-between; align-items: center; gap: 28px; flex-wrap: wrap; }
    .studio-copy { max-width: 58ch; }
    .studio-kicker { display: inline-flex; align-items: center; gap: 10px; font-family: var(--font-mono); font-size: 0.7rem; font-weight: 700; letter-spacing: 0.13em; text-transform: uppercase; color: var(--sig); margin-bottom: 10px; }
    .studio-kicker .mark__logo { height: 1.35em; }
    .studio h3 { margin: 0 0 9px; font-size: 24px; letter-spacing: -0.025em; font-weight: 900; color: var(--on-dark); }
    .studio p { margin: 0; color: var(--on-dark-muted); font-size: 14.5px; line-height: 1.55; }
    .studio-actions { display: flex; gap: 10px; flex-wrap: wrap; }
    .studio-btn { display: inline-flex; align-items: center; gap: 6px; background: var(--sig); color: var(--ink); padding: 12px 18px; font-family: var(--font-mono); font-size: 0.74rem; font-weight: 700; letter-spacing: 0.09em; text-transform: uppercase; text-decoration: none; }
    .studio-btn:hover { opacity: 0.9; text-decoration: none; }
    .studio-btn.outline { background: transparent; color: var(--on-dark); border: 1px solid rgba(255, 255, 255, 0.24); }
    .studio-btn.outline:hover { border-color: var(--sig); color: var(--sig); }

    /* Modal Popup */
    .backdrop { position: fixed; inset: 0; background: rgba(10, 10, 10, 0.56); backdrop-filter: blur(5px); display: none; align-items: center; justify-content: center; padding: 20px; z-index: 50; }
    .backdrop.open { display: flex; }
    .modal { background: var(--ink-card); color: var(--on-dark); max-width: 580px; width: 100%; padding: 26px 28px; animation: modalIn .22s cubic-bezier(.16,1,.3,1) both; max-height: 90vh; overflow-y: auto; }
    .modal-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 16px; }
    .modal-close { background: var(--sig); color: var(--ink); border: 0; padding: 7px 11px; font-family: var(--font-mono); font-size: 14px; font-weight: 700; cursor: pointer; }
    .modal h3 { margin: 6px 0 6px; font-size: 22px; letter-spacing: -0.02em; font-weight: 900; color: var(--on-dark); }
    .modal-sub { font-size: 14px; color: var(--on-dark-muted); }
    .modal-steps { display: grid; gap: 9px; margin: 16px 0; }
    .m-step { display: flex; gap: 12px; align-items: flex-start; padding: 11px 13px; background: var(--ink-soft); border: 1px solid rgba(255, 255, 255, 0.1); }
    .m-num { width: 22px; height: 22px; background: var(--sig); color: var(--ink); font-size: 10.5px; font-weight: 700; font-family: var(--font-mono); display: inline-flex; align-items: center; justify-content: center; flex-shrink: 0; margin-top: 1px; }
    .m-title { font-weight: 700; font-size: 14px; color: var(--on-dark); }
    .m-desc { font-size: 13px; color: var(--on-dark-muted); margin-top: 2px; }
    .m-code { font-family: var(--font-mono); font-size: 12.5px; background: #1a1a1c; color: var(--sig); border: 1px solid rgba(255, 255, 255, 0.14); padding: 12px 14px; overflow-x: auto; margin: 14px 0; white-space: pre; }
    .m-tools-label { font-family: var(--font-mono); font-size: 0.66rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.11em; color: var(--on-dark-muted); }
    .m-tools { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 10px; }
    .m-tool { font-family: var(--font-mono); font-size: 11.5px; border: 1px solid rgba(234, 255, 0, 0.35); color: var(--sig); padding: 3px 8px; font-weight: 600; }

    footer { margin-top: 52px; padding-top: 22px; border-top: 1px solid var(--line); display: flex; justify-content: space-between; flex-wrap: wrap; gap: 14px; font-family: var(--font-mono); font-size: 0.72rem; color: var(--muted); }
    footer a { color: var(--ink); font-weight: 700; text-decoration: underline; text-underline-offset: 3px; }
    .toast { position: fixed; bottom: 24px; right: 24px; background: var(--ink-card); color: var(--sig); padding: 10px 16px; font-family: var(--font-mono); font-size: 0.72rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; opacity: 0; transform: translateY(8px); transition: all .18s ease; pointer-events: none; z-index: 60; }
    .toast.show { opacity: 1; transform: translateY(0); }

    @media (max-width: 780px) {
      .stepper, .split { grid-template-columns: 1fr; }
      header { flex-direction: column; align-items: flex-start; gap: 14px; }
    }
  </style>
</head>
<body>
  ${SKARNLABS_SHARDS_HTML}
  <div class="wrap">
    <header class="fade-1">
      <a class="plate mark" href="https://skarnlabs.dk">
        ${SKARNLABS_LOGO_SVG}
        <span>SKARNLABS</span>
        <span class="mark__sep">/</span>
        <span class="mark__sub">DK-MCP</span>
      </a>
      <nav class="nav">
        <a href="#try" data-i18n="navConnect">${c.navConnect}</a>
        <a href="#live" data-i18n="navLive">${c.navLive}</a>
        <a href="#services" data-i18n="navServices">${c.navServices}</a>
        <a href="https://github.com/thrugz/dk-mcp">GitHub</a>
        <div class="lang-switch" role="group" aria-label="Language">
          <button class="lang-btn ${lang === 'da' ? 'active' : ''}" id="btnDa" onclick="setLang('da')">DA</button>
          <button class="lang-btn ${lang === 'en' ? 'active' : ''}" id="btnEn" onclick="setLang('en')">EN</button>
        </div>
        <a class="plate plate-sm nav-cta" href="https://skarnlabs.dk">skarnlabs.dk →</a>
      </nav>
    </header>

    <div class="hero fade-2" id="try">
      <div class="plate plate-sm eyebrow"><span class="dot"></span><span data-i18n="eyebrow">${c.eyebrow}</span></div>
      <h1 data-i18n="h1">${c.h1}</h1>
      <p class="poem" data-i18n-html="poemHtml">${c.poemHtml}</p>
      <div class="clients-row">
        <span data-i18n="worksWith">${c.worksWith}</span>
        <span class="client-chip">Claude</span>
        <span class="client-chip">ChatGPT</span>
        <span class="client-chip">Cursor</span>
        <span class="client-chip">VS Code</span>
        <span class="client-chip">Windsurf</span>
        <span class="client-chip" data-i18n="anyClient">${c.anyClient}</span>
      </div>

      <div class="plate connect">
        <div class="connect-head">
          <div class="connect-label" data-i18n="endpointLabel">${c.endpointLabel}</div>
          <div class="live-pill"><span class="dot"></span><span data-i18n="onlinePill">${c.onlinePill}</span></div>
        </div>
        <div class="url-row">
          <div class="url-box" id="mcpUrl">${mcpUrl}</div>
          <button class="btn plate-sm" onclick="copyText(MCP_URL, COPY[LANG].copiedUrl)" data-i18n="copyUrl">${c.copyUrl}</button>
          <button class="btn secondary" onclick="copyText('claude mcp add dk --transport http ' + MCP_URL, COPY[LANG].copiedCli)">CLI</button>
          <button class="btn secondary" onclick="copyText(CURSOR_JSON, COPY[LANG].copiedJson)">JSON</button>
        </div>

        <div class="stepper" id="heroStepper">
          <div class="step active" onclick="setStep(0)">
            <div class="step-top"><span class="step-num">01</span><span class="step-title" data-i18n="step1Title">${c.step1Title}</span></div>
            <p class="step-desc" data-i18n="step1Desc">${c.step1Desc}</p>
          </div>
          <div class="step" onclick="setStep(1)">
            <div class="step-top"><span class="step-num">02</span><span class="step-title" data-i18n="step2Title">${c.step2Title}</span></div>
            <p class="step-desc" data-i18n="step2Desc">${c.step2Desc}</p>
          </div>
          <div class="step" onclick="setStep(2)">
            <div class="step-top"><span class="step-num">03</span><span class="step-title" data-i18n="step3Title">${c.step3Title}</span></div>
            <p class="step-desc" data-i18n="step3Desc">${c.step3Desc}</p>
          </div>
        </div>
      </div>

      <div class="demo fade-3" id="live">
        <div class="demo-top">
          <div>
            <div class="demo-label" data-i18n="demoLabel">${c.demoLabel}</div>
            <div class="demo-sub" data-i18n-html="demoSubHtml">${c.demoSubHtml}</div>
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
          <span class="flow-node" id="fn1" data-i18n="flow1">${c.flow1}</span>
          <span>→</span>
          <span class="flow-node" id="fn2">2. mcp.skarnlabs.dk/mcp</span>
          <span>→</span>
          <span class="flow-node" id="fn3" data-i18n="flow3Default">${c.flow3Default}</span>
          <span>→</span>
          <span class="flow-node" id="fn4" data-i18n="flow4">${c.flow4}</span>
        </div>
        <pre class="demo-out plate-sm" id="demoOut" data-i18n="demoIdle">${c.demoIdle}</pre>
      </div>
    </div>

    <section id="services">
      <h2 data-i18n="servicesH2">${c.servicesH2}</h2>
      <p class="epigraph" data-i18n="epigraph">${c.epigraph}</p>
      <div class="split">
        <div class="card">
          <span class="pill ink" data-i18n="pubPill">${c.pubPill}</span>
          <h3 data-i18n="pubH3">${c.pubH3}</h3>
          <p class="card-sub" data-i18n="pubSub">${c.pubSub}</p>
          <div class="svc-list">
            <button class="svc-btn" onclick="openService('dba_public')">
              <span><span class="svc-name" data-i18n="svcDbaPubName">${c.svcDbaPubName}</span><span class="svc-desc" data-i18n="svcDbaPubDesc">${c.svcDbaPubDesc}</span></span>
              <span class="svc-arrow" data-i18n="guideArrow">${c.guideArrow}</span>
            </button>
            <button class="svc-btn" onclick="openService('elpriser')">
              <span><span class="svc-name" data-i18n="svcElName">${c.svcElName}</span><span class="svc-desc" data-i18n="svcElDesc">${c.svcElDesc}</span></span>
              <span class="svc-arrow" data-i18n="guideArrow">${c.guideArrow}</span>
            </button>
            <button class="svc-btn" onclick="openService('rema')">
              <span><span class="svc-name" data-i18n="svcRemaName">${c.svcRemaName}</span><span class="svc-desc" data-i18n="svcRemaDesc">${c.svcRemaDesc}</span></span>
              <span class="svc-arrow" data-i18n="guideArrow">${c.guideArrow}</span>
            </button>
            <button class="svc-btn" onclick="openService('cvr')">
              <span><span class="svc-name" data-i18n="svcCvrName">${c.svcCvrName}</span><span class="svc-desc" data-i18n="svcCvrDesc">${c.svcCvrDesc}</span></span>
              <span class="svc-arrow" data-i18n="guideArrow">${c.guideArrow}</span>
            </button>
            <button class="svc-btn" onclick="openService('adresser')">
              <span><span class="svc-name" data-i18n="svcAddrName">${c.svcAddrName}</span><span class="svc-desc" data-i18n="svcAddrDesc">${c.svcAddrDesc}</span></span>
              <span class="svc-arrow" data-i18n="guideArrow">${c.guideArrow}</span>
            </button>
            <button class="svc-btn" onclick="openService('vejr')">
              <span><span class="svc-name" data-i18n="svcVejrName">${c.svcVejrName}</span><span class="svc-desc" data-i18n="svcVejrDesc">${c.svcVejrDesc}</span></span>
              <span class="svc-arrow" data-i18n="guideArrow">${c.guideArrow}</span>
            </button>
            <button class="svc-btn" onclick="openService('dr')">
              <span><span class="svc-name" data-i18n="svcDrName">${c.svcDrName}</span><span class="svc-desc" data-i18n="svcDrDesc">${c.svcDrDesc}</span></span>
              <span class="svc-arrow" data-i18n="guideArrow">${c.guideArrow}</span>
            </button>
            <button class="svc-btn" onclick="openService('folketinget')">
              <span><span class="svc-name" data-i18n="svcFtName">${c.svcFtName}</span><span class="svc-desc" data-i18n="svcFtDesc">${c.svcFtDesc}</span></span>
              <span class="svc-arrow" data-i18n="guideArrow">${c.guideArrow}</span>
            </button>
            <button class="svc-btn" onclick="openService('dst')">
              <span><span class="svc-name" data-i18n="svcDstName">${c.svcDstName}</span><span class="svc-desc" data-i18n="svcDstDesc">${c.svcDstDesc}</span></span>
              <span class="svc-arrow" data-i18n="guideArrow">${c.guideArrow}</span>
            </button>
            <button class="svc-btn" onclick="openService('kalender')">
              <span><span class="svc-name" data-i18n="svcKalName">${c.svcKalName}</span><span class="svc-desc" data-i18n="svcKalDesc">${c.svcKalDesc}</span></span>
              <span class="svc-arrow" data-i18n="guideArrow">${c.guideArrow}</span>
            </button>
            <button class="svc-btn" onclick="openService('valuta')">
              <span><span class="svc-name" data-i18n="svcValName">${c.svcValName}</span><span class="svc-desc" data-i18n="svcValDesc">${c.svcValDesc}</span></span>
              <span class="svc-arrow" data-i18n="guideArrow">${c.guideArrow}</span>
            </button>
          </div>
        </div>

        <div class="card dark plate" id="local">
          <span class="pill sig" data-i18n="privPill">${c.privPill}</span>
          <h3 data-i18n="privH3">${c.privH3}</h3>
          <p class="card-sub" data-i18n="privSub">${c.privSub}</p>
          <div class="install-row">
            <pre class="cmd">curl -fsSL https://mcp.skarnlabs.dk/install.sh | sh</pre>
            <button class="btn plate-sm" onclick="copyText('curl -fsSL https://mcp.skarnlabs.dk/install.sh | sh', COPY[LANG].copiedInstaller)" data-i18n="copyShort">${c.copyShort}</button>
          </div>
          <p class="install-note" data-i18n-html="installNoteHtml">${c.installNoteHtml}</p>
          <div class="svc-list">
            <button class="svc-btn" onclick="openService('bank')">
              <span><span class="svc-name" data-i18n="svcBankName">${c.svcBankName}</span><span class="svc-desc" data-i18n="svcBankDesc">${c.svcBankDesc}</span></span>
              <span class="svc-arrow" data-i18n="setupArrow">${c.setupArrow}</span>
            </button>
            <button class="svc-btn" onclick="openService('dba_local')">
              <span><span class="svc-name" data-i18n="svcDbaLocName">${c.svcDbaLocName}</span><span class="svc-desc" data-i18n="svcDbaLocDesc">${c.svcDbaLocDesc}</span></span>
              <span class="svc-arrow" data-i18n="setupArrow">${c.setupArrow}</span>
            </button>
            <button class="svc-btn" onclick="openService('aula')">
              <span><span class="svc-name" data-i18n="svcAulaName">${c.svcAulaName}</span><span class="svc-desc" data-i18n="svcAulaDesc">${c.svcAulaDesc}</span></span>
              <span class="svc-arrow" data-i18n="setupArrow">${c.setupArrow}</span>
            </button>
            <button class="svc-btn" onclick="openService('holdsport')">
              <span><span class="svc-name" data-i18n="svcHoldsportName">${c.svcHoldsportName}</span><span class="svc-desc" data-i18n="svcHoldsportDesc">${c.svcHoldsportDesc}</span></span>
              <span class="svc-arrow" data-i18n="setupArrow">${c.setupArrow}</span>
            </button>
            <button class="svc-btn" onclick="openService('nemlig')">
              <span><span class="svc-name" data-i18n="svcNemligName">${c.svcNemligName}</span><span class="svc-desc" data-i18n="svcNemligDesc">${c.svcNemligDesc}</span></span>
              <span class="svc-arrow" data-i18n="setupArrow">${c.setupArrow}</span>
            </button>
          </div>
        </div>
      </div>
    </section>

    <div class="plate studio">
      <div class="studio-copy">
        <div class="studio-kicker">${SKARNLABS_LOGO_SVG}<span data-i18n="studioKicker">${c.studioKicker}</span></div>
        <h3 data-i18n="studioH3">${c.studioH3}</h3>
        <p data-i18n="studioBody">${c.studioBody}</p>
      </div>
      <div class="studio-actions">
        <a class="studio-btn plate-sm" href="https://skarnlabs.dk" data-i18n="studioVisit">${c.studioVisit}</a>
        <a class="studio-btn outline" href="https://github.com/thrugz/dk-mcp" data-i18n="studioSource">${c.studioSource}</a>
      </div>
    </div>

    <footer>
      <div data-i18n-html="footerLeftHtml">${c.footerLeftHtml}</div>
      <div data-i18n="footerRight">${c.footerRight}</div>
    </footer>
  </div>

  <!-- Animated Service Onboarding Modal -->
  <div class="backdrop" id="modalBackdrop" onclick="if(event.target===this)closeModal()">
    <div class="plate modal" role="dialog" aria-modal="true">
      <div class="modal-head">
        <div>
          <span class="pill sig" id="mBadge"></span>
          <h3 id="mTitle"></h3>
          <div class="modal-sub" id="mSub"></div>
        </div>
        <button class="modal-close plate-sm" onclick="closeModal()" aria-label="Close">×</button>
      </div>
      <div class="modal-steps" id="mSteps"></div>
      <pre class="m-code" id="mCode"></pre>
      <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:16px">
        <button class="btn plate-sm" id="mCopyBtn" data-i18n="modalCopy">${c.modalCopy}</button>
        <button class="btn secondary" onclick="closeModal()" data-i18n="modalDone">${c.modalDone}</button>
      </div>
      <div class="m-tools-label" data-i18n="modalToolsLabel">${c.modalToolsLabel}</div>
      <div class="m-tools" id="mTools"></div>
    </div>
  </div>

  <div class="toast plate-sm" id="toast"></div>
  <script>
    const MCP_URL = ${JSON.stringify(mcpUrl)};
    const CURSOR_JSON = ${JSON.stringify(cursorJson)};
    const COPY = ${JSON.stringify(allCopy)};
    let LANG = ${JSON.stringify(lang)};
    let activeServiceKey = null;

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
      if (activeServiceKey && document.getElementById('modalBackdrop').classList.contains('open')) {
        openService(activeServiceKey);
      }
    }

    function setLang(next) {
      try { localStorage.setItem('dk_mcp_lang', next); } catch (e) {}
      applyLang(next);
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

    let currentStep = 0;
    let stepTimer = setInterval(() => setStep((currentStep + 1) % 3, true), 3600);
    function setStep(i, fromTimer) {
      if (!fromTimer) clearInterval(stepTimer);
      currentStep = i;
      document.querySelectorAll('#heroStepper .step').forEach((el, idx) => el.classList.toggle('active', idx === i));
    }

    function openService(key) {
      const s = COPY[LANG].services[key];
      if (!s) return;
      activeServiceKey = key;
      document.getElementById('mBadge').textContent = s.badge;
      document.getElementById('mTitle').textContent = s.title;
      document.getElementById('mSub').textContent = s.sub;
      document.getElementById('mSteps').innerHTML = s.steps.map((st, idx) =>
        '<div class="m-step"><span class="m-num">0' + (idx + 1) + '</span><div><div class="m-title">' + st[0] + '</div><div class="m-desc">' + st[1] + '</div></div></div>'
      ).join('');
      document.getElementById('mCode').textContent = s.code;
      document.getElementById('mCopyBtn').onclick = () => copyText(s.code, COPY[LANG].copiedGeneric);
      document.getElementById('mTools').innerHTML = s.tools.map(t => '<span class="m-tool">' + t + '</span>').join('');
      document.getElementById('modalBackdrop').classList.add('open');
    }

    function closeModal() {
      activeServiceKey = null;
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
      out.textContent = COPY[LANG].demoCalling + ' ' + toolName + '…';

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
    ${SKARNLABS_SHARDS_SCRIPT}
  </script>
</body>
</html>`;
}
