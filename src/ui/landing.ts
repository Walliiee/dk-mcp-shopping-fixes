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
  heroCta: string;
  heroHow: string;
  stageOneBadge: string;
  stageSub: string;
  stageAuto: string;
  stagePlay: string;
  stageAsk: string;
  stageHub: string;
  stageLiveTag: string;
  stageLocalTag: string;
  stageLiveSample: string;
  stageLocalEnc: string;
  stageCalling: string;
  stageAnswer: string;
  stageProto: string;
  stageMore: string;
  spec1K: string;
  spec1T: string;
  spec1D: string;
  spec2K: string;
  spec2T: string;
  spec2DHtml: string;
  spec3K: string;
  spec3T: string;
  spec3D: string;
  spec4K: string;
  spec4T: string;
  spec4D: string;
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
  svcGgName: string;
  svcGgDesc: string;
  svcHavName: string;
  svcHavDesc: string;
  svcLuftName: string;
  svcLuftDesc: string;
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
      navLive: 'Live demo',
      navServices: 'Services',
      eyebrow: 'One MCP · 15 Danish Services · Free & Open',
      h1: 'Everyday Denmark, quietly connected.',
      poemHtml:
        'Add <strong>one link</strong> to your AI assistant. Ask about electricity prices, REMA deals, school plans, weather, DBA, or your bank — without juggling 15 apps.',
      worksWith: 'Works with:',
      anyClient: 'Any MCP client',
      endpointLabel: 'One Public MCP Endpoint · Streamable HTTP',
      onlinePill: 'Online · 14 public modules · 24 tools',
      copyUrl: 'Copy URL',
      copyShort: 'Copy',
      copiedUrl: 'Copied MCP URL',
      copiedCli: 'Copied CLI command',
      copiedJson: 'Copied MCP JSON config',
      copiedInstaller: 'Copied 1-line installer',
      copiedGeneric: 'Copied to clipboard',
      step1Title: 'Copy one link',
      step1Desc: 'No signup, no API key, no cookies. Open to all.',
      step2Title: 'Paste into your AI',
      step2Desc: 'Works in Claude, ChatGPT, Cursor, VS Code, or any MCP client.',
      step3Title: 'Ask in plain Danish',
      step3Desc: 'One server routes to Elpriser, REMA, DBA, GulogGratis, CVR, DR & local tools.',
      heroCta: 'Copy MCP link',
      heroHow: 'How to connect →',
      stageOneBadge: '1 MCP',
      stageSub: '· 18 sub-MCPs',
      stageAuto: '❚❚ Auto',
      stagePlay: '▶ Play',
      stageAsk: 'Ask',
      stageHub: 'ONE MCP · dk-mcp',
      stageLiveTag: 'Live',
      stageLocalTag: 'Local',
      stageLiveSample: 'Live · Sample',
      stageLocalEnc: 'Local · Encrypted',
      stageCalling: 'Calling /mcp',
      stageAnswer: 'Answer',
      stageProto: 'Protocol',
      stageMore: '+9 more: GulogGratis · Vinterbadning · Pollen · Nemlig · Adresser · Folketinget · DST · Valuta · Helligdage',
      spec1K: '01 · ONE SERVER',
      spec1T: 'Streamable HTTP + stdio',
      spec1D: 'One modular MCP server routing 18 Danish domains — stateless HTTP in the cloud, full stdio on your desk.',
      spec2K: '02 · HARD BOUNDARY',
      spec2T: 'Zero-PII public split',
      spec2DHtml: 'Personal tools (<code>bank_*</code>, <code>aula_*</code>, <code>dba_publish_*</code>) are physically excluded from the hosted server.',
      spec3K: '03 · LOCAL CRYPTO',
      spec3T: 'AES-256-GCM Keychain',
      spec3D: 'MitID and PSD2 Open Banking tokens stay encrypted on your machine. Nothing personal ever leaves.',
      spec4K: '04 · SAFE WRITES',
      spec4T: 'Human-in-the-loop',
      spec4D: 'Every write action — publishing ads, replying, RSVPs — previews first and waits for your explicit approval.',
      servicesH2: 'Open in the cloud. Private on your desk.',
      epigraph:
        "What belongs to Denmark stays open here. What belongs to you — your bank, your kids' school, your messages — stays encrypted on your own machine.",
      pubPill: 'Hosted at mcp.skarnlabs.dk · 14 modules · 24 tools',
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
      svcGgName: 'GulogGratis.dk',
      svcGgDesc: 'Search & compare Danish second-hand listings',
      svcHavName: 'Vinterbadning & Strand',
      svcHavDesc: 'Live Danish sea temperature & waves (Amager, Bellevue, Skagen…)',
      svcLuftName: 'Pollen, Air & Sunrise',
      svcLuftDesc: 'Birch/grass pollen, EAQI, Danish sunrise/sunset & UV index',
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
      footerRight: 'Not affiliated with DBA, GulogGratis, Aula, Holdsport, Nemlig, REMA 1000, DR, Energinet, or DMI.',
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
        guloggratis: {
          badge: 'Hosted · Zero Login',
          title: 'GulogGratis.dk',
          sub: 'Search Danish second-hand listings and compare prices side-by-side with DBA.dk.',
          steps: [
            ['Connect once', `Add ${mcpUrl} to your AI assistant.`],
            ['Compare marketplaces', 'Ask: "Find en brugt ladcykel under 8.000 kr på både DBA og GulogGratis."'],
            ['Read full listings', 'Fetches full description, condition, and location from any GulogGratis URL.'],
          ],
          code: mcpUrl,
          tools: ['gg_search', 'gg_get_listing'],
        },
        hav: {
          badge: 'Hosted · Vinterbadning & Strand',
          title: 'Danish Sea Temp & Waves',
          sub: 'Live sea surface temperature (°C) and waves for Amager Strand, Bellevue, Aarhus Havnebad, Skagen, Cold Hawaii & more.',
          steps: [
            ['Connect once', `Add ${mcpUrl} to your AI assistant.`],
            ['Check before you dip', 'Ask: "Hvor koldt er vandet ved Amager Strand eller Aarhus Havnebad i dag?"'],
            ['Surf & beach ready', 'Includes wave height (m) and wave period (s) for Klitmøller and Danish coasts.'],
          ],
          code: mcpUrl,
          tools: ['dk_sea_temp'],
        },
        luft: {
          badge: 'Hosted · Pollen, AQI & Daylight',
          title: 'Pollen, Air Quality & Sunrise',
          sub: 'Live birch, grass, alder & mugwort pollen, European AQI, plus exact Danish sunrise, sunset, daylight length & UV.',
          steps: [
            ['Connect once', `Add ${mcpUrl} to your AI assistant.`],
            ['Allergy & daylight check', 'Ask: "Hvordan er birkepollen, luftkvalitet og solnedgang i København i dag?"'],
            ['Any Danish town', 'Resolves cities and addresses via Adressevælger automatically.'],
          ],
          code: mcpUrl,
          tools: ['dk_pollen_aqi'],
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
      navLive: 'Live demo',
      navServices: 'Tjenester',
      eyebrow: 'Én MCP · 18 danske tjenester · Gratis & åben',
      h1: 'Hverdagens Danmark, stille forbundet.',
      poemHtml:
        'Tilføj <strong>ét link</strong> til din AI-assistent. Spørg om elpriser, REMA-tilbud, skoleplaner, vejr, DBA, GulogGratis eller din bank — uden at skifte mellem 18 apps.',
      worksWith: 'Virker med:',
      anyClient: 'Enhver MCP-klient',
      endpointLabel: 'Ét offentligt MCP-endpoint · Streamable HTTP',
      onlinePill: 'Online · 14 offentlige moduler · 24 værktøjer',
      copyUrl: 'Kopiér URL',
      copyShort: 'Kopiér',
      copiedUrl: 'MCP-URL kopieret',
      copiedCli: 'CLI-kommando kopieret',
      copiedJson: 'MCP JSON-konfig kopieret',
      copiedInstaller: '1-linjers installer kopieret',
      copiedGeneric: 'Kopieret til udklipsholder',
      step1Title: 'Kopiér ét link',
      step1Desc: 'Ingen konto, ingen API-nøgle, ingen cookies. Åben for alle.',
      step2Title: 'Indsæt i din AI',
      step2Desc: 'Virker i Claude, ChatGPT, Cursor, VS Code eller en anden MCP-klient.',
      step3Title: 'Spørg på helt almindeligt dansk',
      step3Desc: 'Én server router til Elpriser, REMA, DBA, GulogGratis, CVR, DR & lokale værktøjer.',
      heroCta: 'Kopiér MCP-link',
      heroHow: 'Sådan forbinder du →',
      stageOneBadge: '1 MCP',
      stageSub: '· 18 under-MCP’er',
      stageAuto: '❚❚ Auto',
      stagePlay: '▶ Afspil',
      stageAsk: 'Spørg',
      stageHub: 'ÉN MCP · dk-mcp',
      stageLiveTag: 'Live',
      stageLocalTag: 'Lokal',
      stageLiveSample: 'Live · Eksempel',
      stageLocalEnc: 'Lokal · Krypteret',
      stageCalling: 'Kalder /mcp',
      stageAnswer: 'Svar',
      stageProto: 'Protokol',
      stageMore: '+9 mere: GulogGratis · Vinterbadning · Pollen · Nemlig · Adresser · Folketinget · DST · Valuta · Helligdage',
      spec1K: '01 · ÉN SERVER',
      spec1T: 'Streamable HTTP + stdio',
      spec1D: 'Én modulær MCP-server over 18 danske domæner — stateless HTTP i skyen, fuld stdio på dit skrivebord.',
      spec2K: '02 · HÅRD GRÆNSE',
      spec2T: 'Zero-PII opdeling',
      spec2DHtml: 'Personlige værktøjer (<code>bank_*</code>, <code>aula_*</code>, <code>dba_publish_*</code>) er fysisk udelukket fra den hostede server.',
      spec3K: '03 · LOKAL KRYPTO',
      spec3T: 'AES-256-GCM Nøglering',
      spec3D: 'MitID- og PSD2-tokens forbliver krypteret på din egen maskine. Intet personligt forlader den nogensinde.',
      spec4K: '04 · SIKRE HANDLINGER',
      spec4T: 'Manuel godkendelse',
      spec4D: 'Enhver ændring — udgivelse af annoncer, svar, tilmeldinger — vises først og afventer din godkendelse.',
      servicesH2: 'Åben i skyen. Privat på dit skrivebord.',
      epigraph:
        'Det der tilhører Danmark forbliver åbent her. Det der tilhører dig — din bank, dine børns skole, dine beskeder — forbliver krypteret på din egen maskine.',
      pubPill: 'Hostet på mcp.skarnlabs.dk · 14 moduler · 24 værktøjer',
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
      svcGgName: 'GulogGratis.dk',
      svcGgDesc: 'Søg og sammenlign danske brugtannoncer side om side med DBA',
      svcHavName: 'Vinterbadning & strand',
      svcHavDesc: 'Live badevandstemperatur og bølger (Amager, Bellevue, Skagen…)',
      svcLuftName: 'Pollen, luft & solopgang',
      svcLuftDesc: 'Birk-/græspollen, luftkvalitet, solopgang/solnedgang og UV',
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
      footerRight: 'Ikke tilknyttet DBA, GulogGratis, Aula, Holdsport, Nemlig, REMA 1000, DR, Energinet eller DMI.',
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
        guloggratis: {
          badge: 'Hostet · Ingen login',
          title: 'GulogGratis.dk',
          sub: 'Søg i danske brugtannoncer og sammenlign priser direkte med DBA.dk.',
          steps: [
            ['Forbind én gang', `Tilføj ${mcpUrl} til din AI-assistent.`],
            ['Sammenlign markedspladser', 'Spørg: "Find en brugt ladcykel under 8.000 kr på både DBA og GulogGratis."'],
            ['Læs hele annoncen', 'Henter beskrivelse, stand og lokation fra ethvert GulogGratis-link.'],
          ],
          code: mcpUrl,
          tools: ['gg_search', 'gg_get_listing'],
        },
        hav: {
          badge: 'Hostet · Vinterbadning & strand',
          title: 'Badevand & bølger i Danmark',
          sub: 'Live havtemperatur (°C) og bølgehøjde ved Amager Strand, Bellevue, Aarhus Havnebad, Skagen, Cold Hawaii m.fl.',
          steps: [
            ['Forbind én gang', `Tilføj ${mcpUrl} til din AI-assistent.`],
            ['Tjek før du hopper i', 'Spørg: "Hvor koldt er vandet ved Amager Strand eller Aarhus Havnebad i dag?"'],
            ['Klar til surf og strand', 'Inkluderer bølgehøjde (m) og bølgeperiode (s) for danske kyster.'],
          ],
          code: mcpUrl,
          tools: ['dk_sea_temp'],
        },
        luft: {
          badge: 'Hostet · Pollen, luft & dagslys',
          title: 'Pollen, luftkvalitet & solopgang',
          sub: 'Live birk-, græs-, el- og bynkepollen, europæisk AQI samt dagens solopgang, solnedgang, dagslængde og UV.',
          steps: [
            ['Forbind én gang', `Tilføj ${mcpUrl} til din AI-assistent.`],
            ['Allergi- og dagslystjek', 'Spørg: "Hvordan er birkepollen, luftkvalitet og solnedgang i København i dag?"'],
            ['Enhver dansk by', 'Finder automatisk danske byer og adresser via Adressevælger.'],
          ],
          code: mcpUrl,
          tools: ['dk_pollen_aqi'],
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
    .wrap { position: relative; z-index: 1; max-width: 1080px; margin: 0 auto; padding: 26px max(18px, 4vw) 88px; }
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
    @keyframes shimmer { 0% { background-position: -200% 0; } 100% { background-position: 200% 0; } }
    @keyframes signalTravel { 0% { left: -24%; opacity: 0; } 20% { opacity: 1; } 80% { opacity: 1; } 100% { left: 100%; opacity: 0; } }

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
      white-space: nowrap;
      flex-shrink: 0;
    }
    .mark:hover { text-decoration: none; opacity: 0.92; }
    .mark__logo { height: 1.45em; width: auto; flex: none; display: block; }
    .mark__sep { opacity: 0.35; font-family: var(--font-mono); font-weight: 500; }
    .mark__sub { font-family: var(--font-mono); font-size: 0.7rem; letter-spacing: 0.1em; font-weight: 700; color: var(--on-dark); }

    .nav { display: flex; gap: 20px; align-items: center; flex-wrap: nowrap; }
    .nav a {
      font-family: var(--font-mono);
      font-size: 0.72rem;
      font-weight: 600;
      letter-spacing: 0.08em;
      text-transform: uppercase;
      color: var(--muted);
      text-decoration: none;
      white-space: nowrap;
      transition: color .15s ease;
    }
    .nav a:hover { color: var(--ink); text-decoration: none; }
    .lang-switch { display: inline-flex; border: 1px solid var(--line); background: var(--surface); flex-shrink: 0; }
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

    /* Hero — Apple-clean two-column split */
    .hero { padding: 44px 0 28px; }
    .hero-grid { display: grid; grid-template-columns: minmax(0, 0.92fr) minmax(0, 1.15fr); gap: 34px; align-items: center; margin-bottom: 30px; }
    .eyebrow {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-family: var(--font-mono);
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      padding: 6px 13px;
      margin-bottom: 18px;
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
      font-size: clamp(36px, 4.7vw, 54px);
      line-height: 1.02;
      letter-spacing: -0.038em;
      margin: 0 0 18px;
      font-weight: 900;
      max-width: 14ch;
    }
    .poem {
      font-size: clamp(16.5px, 1.8vw, 18.5px);
      color: var(--muted);
      max-width: 44ch;
      margin: 0 0 22px;
      line-height: 1.58;
      font-weight: 500;
    }
    .poem strong { color: var(--ink); font-weight: 700; }
    .hero-actions { display: flex; gap: 12px; align-items: center; flex-wrap: wrap; margin: 0 0 22px; }
    .hero-link { font-family: var(--font-mono); font-size: 0.74rem; font-weight: 700; letter-spacing: 0.07em; text-transform: uppercase; color: var(--ink); padding: 10px 4px; }
    .clients-row {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
      align-items: center;
      margin: 0;
      font-family: var(--font-mono);
      font-size: 0.68rem;
      font-weight: 600;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      color: var(--muted);
    }
    .client-chip { padding: 3px 9px; border: 1px solid var(--line); background: var(--surface); color: var(--ink); font-weight: 600; }

    /* Autonomous Hero Demo Stage */
    .stage {
      position: relative;
      overflow: hidden;
      background: var(--surface);
      border: 1px solid var(--line);
      padding: 18px 20px 20px;
      box-shadow: 0 1px 2px rgba(10,10,10,0.03), 0 18px 44px rgba(10,10,10,0.06);
    }
    .stage-head { display: flex; justify-content: space-between; align-items: center; gap: 10px; margin-bottom: 13px; }
    .stage-id { display: inline-flex; align-items: center; gap: 8px; font-family: var(--font-mono); font-size: 0.74rem; font-weight: 700; color: var(--ink); }
    .one-badge { display: inline-flex; align-items: center; gap: 5px; padding: 3px 8px; background: var(--ink-card); color: var(--sig); font-size: 0.66rem; font-weight: 700; letter-spacing: 0.09em; text-transform: uppercase; }
    .stage-sub { font-size: 0.7rem; color: var(--muted); font-weight: 600; }
    .play-btn {
      background: var(--bg);
      border: 1px solid var(--line);
      color: var(--muted);
      padding: 4px 10px;
      font-family: var(--font-mono);
      font-size: 0.68rem;
      font-weight: 700;
      letter-spacing: 0.06em;
      text-transform: uppercase;
      cursor: pointer;
      transition: border-color .15s ease, color .15s ease;
    }
    .play-btn:hover { border-color: var(--ink); color: var(--ink); }

    .prompt-bubble {
      background: var(--bg);
      border: 1px solid var(--line);
      padding: 10px 13px;
      margin-bottom: 12px;
      display: flex;
      align-items: baseline;
      gap: 9px;
      transition: opacity .22s ease, transform .24s cubic-bezier(.22,1,.36,1);
    }
    .prompt-bubble.swap { opacity: 0.35; transform: translateY(3px); }
    .prompt-who { font-family: var(--font-mono); font-size: 0.65rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.08em; color: var(--muted); flex-shrink: 0; }
    .prompt-text { font-size: 14px; font-weight: 600; color: var(--ink); letter-spacing: -0.01em; line-height: 1.4; }

    /* One-MCP Router Strip */
    .router-bar {
      display: flex;
      align-items: center;
      gap: 10px;
      margin-bottom: 10px;
      font-family: var(--font-mono);
      font-size: 0.68rem;
    }
    .hub-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      background: var(--ink-card);
      color: var(--sig);
      font-weight: 700;
      letter-spacing: 0.05em;
      flex-shrink: 0;
    }
    .hub-pill .dot { width: 6px; height: 6px; }
    .router-wire { position: relative; flex: 1; height: 2px; background: var(--line); overflow: hidden; min-width: 20px; }
    .router-wire::after {
      content: "";
      position: absolute;
      top: 0;
      left: -24%;
      width: 34%;
      height: 100%;
      background: linear-gradient(90deg, transparent, var(--ink), transparent);
      animation: signalTravel 1.5s cubic-bezier(.4,0,.2,1) infinite;
    }
    .active-sub-pill {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      padding: 4px 10px;
      background: var(--surface-alt);
      color: var(--ink);
      border: 1px solid var(--ink);
      font-weight: 700;
      flex-shrink: 0;
      transition: all .2s ease;
    }

    /* 9 Curated Sub-MCP Dock */
    .sub-dock { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px; margin-bottom: 8px; }
    .sub-chip {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 5px;
      padding: 6px 8px;
      border: 1px solid var(--line);
      background: var(--bg);
      color: var(--muted);
      font-family: inherit;
      font-size: 12px;
      font-weight: 600;
      cursor: pointer;
      text-align: left;
      opacity: 0.76;
      transition: transform .18s cubic-bezier(.22,1,.36,1), background .18s ease, border-color .18s ease, color .18s ease, opacity .18s ease, box-shadow .18s ease;
    }
    .sub-chip:hover { opacity: 1; border-color: var(--ink); color: var(--ink); }
    .sub-chip.active {
      opacity: 1;
      background: var(--ink-card);
      color: var(--on-dark);
      border-color: var(--ink-card);
      transform: translateY(-1px);
      box-shadow: 0 6px 16px rgba(10,10,10,0.14);
    }
    .sub-chip-l { display: inline-flex; align-items: center; gap: 5px; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .sub-dot { width: 5px; height: 5px; background: transparent; flex-shrink: 0; transition: background .2s ease; }
    .sub-chip.active .sub-dot { background: var(--sig); }
    .sub-scope { font-family: var(--font-mono); font-size: 0.58rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.05em; opacity: 0.65; }
    .sub-chip.active .sub-scope { color: var(--sig); opacity: 1; }
    .stage-more { font-family: var(--font-mono); font-size: 0.64rem; color: var(--muted); margin-bottom: 11px; letter-spacing: 0.02em; }

    /* Answer / Protocol Console */
    .console { background: var(--ink-card); color: #e8e8e2; overflow: hidden; }
    .console-bar {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 8px;
      flex-wrap: wrap;
      padding: 8px 12px;
      border-bottom: 1px solid rgba(255,255,255,0.1);
      background: #171719;
      font-size: 11px;
      color: var(--on-dark-muted);
    }
    .console-meta { display: inline-flex; align-items: center; gap: 7px; font-family: var(--font-mono); min-width: 0; }
    .mode-tag { padding: 2px 7px; font-size: 0.62rem; font-weight: 700; letter-spacing: 0.06em; text-transform: uppercase; font-family: var(--font-mono); }
    .mode-tag.live { background: rgba(234,255,0,0.14); color: var(--sig); border: 1px solid rgba(234,255,0,0.32); }
    .mode-tag.local { background: rgba(255,255,255,0.08); color: var(--on-dark); border: 1px solid rgba(255,255,255,0.16); }
    .seg { display: inline-flex; background: #0d0d0e; border: 1px solid rgba(255,255,255,0.14); padding: 2px; gap: 2px; }
    .seg button {
      background: transparent;
      color: var(--on-dark-muted);
      border: 0;
      padding: 3px 9px;
      font-family: var(--font-mono);
      font-size: 0.64rem;
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      cursor: pointer;
      transition: background .15s ease, color .15s ease;
    }
    .seg button.on { background: var(--sig); color: var(--ink); }
    .demo-out {
      padding: 13px 14px;
      font-family: var(--font-mono);
      font-size: 12px;
      line-height: 1.55;
      white-space: pre-wrap;
      word-break: break-word;
      height: 146px;
      overflow-y: auto;
      margin: 0;
      color: #e8e8e2;
      transition: opacity .18s ease;
    }
    .demo-out.loading { background: linear-gradient(90deg, #111112 25%, #1d1d20 50%, #111112 75%); background-size: 200% 100%; animation: shimmer 1.2s infinite; color: var(--on-dark-muted); }
    .stage-progress { position: absolute; left: 0; right: 0; bottom: 0; height: 2.5px; background: var(--line); }
    .stage-progress-fill { height: 100%; width: 0%; background: var(--ink-card); transition: width .1s linear; }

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
    button.btn.ink-primary { background: var(--ink-card); color: var(--sig); }

    /* Animated 3-step onboarding bar */
    .stepper { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin-top: 22px; padding-top: 20px; border-top: 1px solid rgba(255, 255, 255, 0.1); }
    .step { padding: 12px 14px; border: 1px solid rgba(255, 255, 255, 0.08); transition: all .25s ease; cursor: pointer; }
    .step.active { background: rgba(234, 255, 0, 0.06); border-color: rgba(234, 255, 0, 0.45); }
    .step-top { display: flex; align-items: center; gap: 9px; margin-bottom: 5px; }
    .step-num { width: 22px; height: 22px; display: inline-flex; align-items: center; justify-content: center; font-family: var(--font-mono); font-size: 10.5px; font-weight: 700; border: 1px solid rgba(255, 255, 255, 0.22); color: var(--on-dark-muted); transition: all .2s ease; }
    .step.active .step-num { background: var(--sig); color: var(--ink); border-color: var(--sig); }
    .step-title { font-weight: 700; font-size: 14px; color: var(--on-dark); }
    .step-desc { font-size: 12.5px; color: var(--on-dark-muted); margin: 0; }

    /* Under the hood — Apple-style quiet technical depth */
    .specs { margin-top: 18px; display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
    .spec { background: var(--surface); border: 1px solid var(--line); padding: 15px 16px; }
    .spec-k { font-family: var(--font-mono); font-size: 0.65rem; font-weight: 700; color: var(--ink); letter-spacing: 0.08em; margin-bottom: 6px; }
    .spec-t { font-size: 14px; font-weight: 800; color: var(--ink); margin-bottom: 4px; letter-spacing: -0.015em; }
    .spec-d { font-size: 12.5px; color: var(--muted); line-height: 1.5; margin: 0; }
    .spec-d code { font-family: var(--font-mono); font-size: 11.5px; background: var(--surface-alt); color: var(--ink); padding: 1px 4px; }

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

    /* Modal Popup — smooth enter/exit transitions */
    .backdrop {
      position: fixed;
      inset: 0;
      background: rgba(10, 10, 10, 0.56);
      backdrop-filter: blur(0px);
      -webkit-backdrop-filter: blur(0px);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
      z-index: 50;
      opacity: 0;
      visibility: hidden;
      pointer-events: none;
      transition: opacity .24s cubic-bezier(.22,1,.36,1), visibility 0s linear .24s, backdrop-filter .24s cubic-bezier(.22,1,.36,1), -webkit-backdrop-filter .24s cubic-bezier(.22,1,.36,1);
    }
    .backdrop.open {
      opacity: 1;
      visibility: visible;
      pointer-events: auto;
      backdrop-filter: blur(5px);
      -webkit-backdrop-filter: blur(5px);
      transition: opacity .26s cubic-bezier(.22,1,.36,1), visibility 0s linear 0s, backdrop-filter .26s cubic-bezier(.22,1,.36,1), -webkit-backdrop-filter .26s cubic-bezier(.22,1,.36,1);
    }
    .modal {
      background: var(--ink-card);
      color: var(--on-dark);
      max-width: 580px;
      width: 100%;
      padding: 26px 28px;
      max-height: 90vh;
      overflow-y: auto;
      opacity: 0;
      transform: translateY(16px) scale(0.96);
      transition: transform .22s cubic-bezier(.4,0,.2,1), opacity .18s ease;
      will-change: transform, opacity;
    }
    .backdrop.open .modal {
      opacity: 1;
      transform: translateY(0) scale(1);
      transition: transform .28s cubic-bezier(.22,1,.36,1), opacity .22s ease;
    }
    .modal-head { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; margin-bottom: 16px; }
    .modal-close { background: var(--sig); color: var(--ink); border: 0; padding: 7px 11px; font-family: var(--font-mono); font-size: 14px; font-weight: 700; cursor: pointer; transition: opacity .15s ease, transform .15s ease; }
    .modal-close:hover { opacity: 0.88; }
    .modal-close:active { transform: scale(0.92); }
    .modal h3 { margin: 6px 0 6px; font-size: 22px; letter-spacing: -0.02em; font-weight: 900; color: var(--on-dark); }
    .modal-sub { font-size: 14px; color: var(--on-dark-muted); }
    .modal-steps { display: grid; gap: 9px; margin: 16px 0; }
    .m-step {
      display: flex;
      gap: 12px;
      align-items: flex-start;
      padding: 11px 13px;
      background: var(--ink-soft);
      border: 1px solid rgba(255, 255, 255, 0.1);
      opacity: 0;
      transform: translateY(8px);
      transition: opacity .24s ease, transform .28s cubic-bezier(.22,1,.36,1);
    }
    .backdrop.open .m-step { opacity: 1; transform: translateY(0); }
    .backdrop.open .m-step:nth-child(1) { transition-delay: .05s; }
    .backdrop.open .m-step:nth-child(2) { transition-delay: .10s; }
    .backdrop.open .m-step:nth-child(3) { transition-delay: .15s; }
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

    @media (max-width: 940px) {
      .hero-grid { grid-template-columns: 1fr; gap: 24px; }
      .specs { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 780px) {
      .stepper, .split, .specs { grid-template-columns: 1fr; }
      header { flex-direction: column; align-items: flex-start; gap: 14px; }
      .nav { flex-wrap: wrap; gap: 14px; }
      .sub-dock { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (prefers-reduced-motion: reduce) {
      .backdrop, .backdrop.open, .modal, .backdrop.open .modal, .m-step, .backdrop.open .m-step, .prompt-bubble, .sub-chip {
        transition-duration: .01ms !important;
        transition-delay: 0s !important;
        transform: none !important;
      }
      .router-wire::after { animation: none !important; }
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
        <a href="#live" data-i18n="navLive">${c.navLive}</a>
        <a href="#try" data-i18n="navConnect">${c.navConnect}</a>
        <a href="#services" data-i18n="navServices">${c.navServices}</a>
        <a href="https://github.com/thrugz/dk-mcp">GitHub</a>
        <div class="lang-switch" role="group" aria-label="Language">
          <button class="lang-btn ${lang === 'da' ? 'active' : ''}" id="btnDa" onclick="setLang('da')">DA</button>
          <button class="lang-btn ${lang === 'en' ? 'active' : ''}" id="btnEn" onclick="setLang('en')">EN</button>
        </div>
      </nav>
    </header>

    <div class="hero fade-2">
      <div class="hero-grid">
        <div>
          <div class="plate plate-sm eyebrow"><span class="dot"></span><span data-i18n="eyebrow">${c.eyebrow}</span></div>
          <h1 data-i18n="h1">${c.h1}</h1>
          <p class="poem" data-i18n-html="poemHtml">${c.poemHtml}</p>
          <div class="hero-actions">
            <button class="btn ink-primary plate-sm" onclick="copyText(MCP_URL, COPY[LANG].copiedUrl)" data-i18n="heroCta">${c.heroCta}</button>
            <a class="hero-link" href="#try" data-i18n="heroHow">${c.heroHow}</a>
          </div>
          <div class="clients-row">
            <span data-i18n="worksWith">${c.worksWith}</span>
            <span class="client-chip">Claude</span>
            <span class="client-chip">ChatGPT</span>
            <span class="client-chip">Cursor</span>
            <span class="client-chip">VS Code</span>
            <span class="client-chip">Windsurf</span>
          </div>
        </div>

        <div class="stage" id="live" onmouseenter="setDemoHover(true)" onmouseleave="setDemoHover(false)">
          <div class="stage-head">
            <div class="stage-id">
              <span class="one-badge plate-sm" data-i18n="stageOneBadge">${c.stageOneBadge}</span>
              <span>dk-mcp</span>
              <span class="stage-sub" data-i18n="stageSub">${c.stageSub}</span>
            </div>
            <button class="play-btn" id="demoPlayBtn" onclick="toggleAutoPlay()" aria-label="Pause auto demo" data-i18n="stageAuto">${c.stageAuto}</button>
          </div>

          <div class="prompt-bubble" id="demoPromptWrap">
            <span class="prompt-who" data-i18n="stageAsk">${c.stageAsk}</span>
            <span class="prompt-text" id="demoPrompt">Hvornår er strømmen billigst til opvaskemaskinen i DK2 i aften?</span>
          </div>

          <div class="router-bar" aria-label="Active MCP routing">
            <span class="hub-pill plate-sm"><span class="dot"></span><span data-i18n="stageHub">${c.stageHub}</span></span>
            <span class="router-wire" aria-hidden="true"></span>
            <span class="active-sub-pill" id="activeSubPill">⚡ Elpriser</span>
          </div>

          <div class="sub-dock" id="subDock" role="tablist" aria-label="Active Danish sub-MCP modules">
            <button class="sub-chip active" data-id="elpriser" onclick="selectScenario('elpriser')">
              <span class="sub-chip-l"><span class="sub-dot"></span>⚡ Elpriser</span>
              <span class="sub-scope" data-i18n="stageLiveTag">${c.stageLiveTag}</span>
            </button>
            <button class="sub-chip" data-id="aula" onclick="selectScenario('aula')">
              <span class="sub-chip-l"><span class="sub-dot"></span>🏫 Aula</span>
              <span class="sub-scope" data-i18n="stageLocalTag">${c.stageLocalTag}</span>
            </button>
            <button class="sub-chip" data-id="rema" onclick="selectScenario('rema')">
              <span class="sub-chip-l"><span class="sub-dot"></span>🛒 REMA 1000</span>
              <span class="sub-scope" data-i18n="stageLiveTag">${c.stageLiveTag}</span>
            </button>
            <button class="sub-chip" data-id="bank" onclick="selectScenario('bank')">
              <span class="sub-chip-l"><span class="sub-dot"></span>🏦 Bank</span>
              <span class="sub-scope" data-i18n="stageLocalTag">${c.stageLocalTag}</span>
            </button>
            <button class="sub-chip" data-id="vejr" onclick="selectScenario('vejr')">
              <span class="sub-chip-l"><span class="sub-dot"></span>🌦 DMI Vejr</span>
              <span class="sub-scope" data-i18n="stageLiveTag">${c.stageLiveTag}</span>
            </button>
            <button class="sub-chip" data-id="holdsport" onclick="selectScenario('holdsport')">
              <span class="sub-chip-l"><span class="sub-dot"></span>⚽ Holdsport</span>
              <span class="sub-scope" data-i18n="stageLocalTag">${c.stageLocalTag}</span>
            </button>
            <button class="sub-chip" data-id="dba" onclick="selectScenario('dba')">
              <span class="sub-chip-l"><span class="sub-dot"></span>🚲 DBA.dk</span>
              <span class="sub-scope" data-i18n="stageLiveTag">${c.stageLiveTag}</span>
            </button>
            <button class="sub-chip" data-id="dr" onclick="selectScenario('dr')">
              <span class="sub-chip-l"><span class="sub-dot"></span>📰 DR Nyheder</span>
              <span class="sub-scope" data-i18n="stageLiveTag">${c.stageLiveTag}</span>
            </button>
            <button class="sub-chip" data-id="cvr" onclick="selectScenario('cvr')">
              <span class="sub-chip-l"><span class="sub-dot"></span>🏢 CVR</span>
              <span class="sub-scope" data-i18n="stageLiveTag">${c.stageLiveTag}</span>
            </button>
          </div>
          <div class="stage-more" data-i18n="stageMore">${c.stageMore}</div>

          <div class="console plate-sm">
            <div class="console-bar">
              <div class="console-meta">
                <span class="mode-tag live" id="demoModeTag">${c.stageCalling}</span>
                <span id="demoToolRoute">dk-mcp › elpriser_cheapest</span>
              </div>
              <div class="seg" role="group" aria-label="Output view mode">
                <button id="viewSimple" class="on" onclick="setDemoView('simple')" data-i18n="stageAnswer">${c.stageAnswer}</button>
                <button id="viewProto" onclick="setDemoView('proto')" data-i18n="stageProto">${c.stageProto}</button>
              </div>
            </div>
            <pre class="demo-out" id="demoOut">…</pre>
          </div>

          <div class="stage-progress" aria-hidden="true"><div class="stage-progress-fill" id="demoProgress"></div></div>
        </div>
      </div>

      <div class="plate connect fade-3" id="try">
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

      <div class="specs fade-3" aria-label="Technical architecture">
        <div class="spec">
          <div class="spec-k" data-i18n="spec1K">${c.spec1K}</div>
          <div class="spec-t" data-i18n="spec1T">${c.spec1T}</div>
          <p class="spec-d" data-i18n="spec1D">${c.spec1D}</p>
        </div>
        <div class="spec">
          <div class="spec-k" data-i18n="spec2K">${c.spec2K}</div>
          <div class="spec-t" data-i18n="spec2T">${c.spec2T}</div>
          <p class="spec-d" data-i18n-html="spec2DHtml">${c.spec2DHtml}</p>
        </div>
        <div class="spec">
          <div class="spec-k" data-i18n="spec3K">${c.spec3K}</div>
          <div class="spec-t" data-i18n="spec3T">${c.spec3T}</div>
          <p class="spec-d" data-i18n="spec3D">${c.spec3D}</p>
        </div>
        <div class="spec">
          <div class="spec-k" data-i18n="spec4K">${c.spec4K}</div>
          <div class="spec-t" data-i18n="spec4T">${c.spec4T}</div>
          <p class="spec-d" data-i18n="spec4D">${c.spec4D}</p>
        </div>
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
            <button class="svc-btn" onclick="openService('guloggratis')">
              <span><span class="svc-name" data-i18n="svcGgName">${c.svcGgName}</span><span class="svc-desc" data-i18n="svcGgDesc">${c.svcGgDesc}</span></span>
              <span class="svc-arrow" data-i18n="guideArrow">${c.guideArrow}</span>
            </button>
            <button class="svc-btn" onclick="openService('hav')">
              <span><span class="svc-name" data-i18n="svcHavName">${c.svcHavName}</span><span class="svc-desc" data-i18n="svcHavDesc">${c.svcHavDesc}</span></span>
              <span class="svc-arrow" data-i18n="guideArrow">${c.guideArrow}</span>
            </button>
            <button class="svc-btn" onclick="openService('luft')">
              <span><span class="svc-name" data-i18n="svcLuftName">${c.svcLuftName}</span><span class="svc-desc" data-i18n="svcLuftDesc">${c.svcLuftDesc}</span></span>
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
  <div class="backdrop" id="modalBackdrop" aria-hidden="true" onclick="if(event.target===this)closeModal()">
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
      if (typeof demoAuto !== 'undefined') {
        const playBtn = document.getElementById('demoPlayBtn');
        if (playBtn) playBtn.textContent = demoAuto ? dict.stageAuto : dict.stagePlay;
        if (typeof refreshDemoConsole === 'function') refreshDemoConsole();
      }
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
      const backdrop = document.getElementById('modalBackdrop');
      backdrop.setAttribute('aria-hidden', 'false');
      void backdrop.offsetWidth;
      backdrop.classList.add('open');
    }

    function closeModal() {
      activeServiceKey = null;
      const backdrop = document.getElementById('modalBackdrop');
      backdrop.classList.remove('open');
      backdrop.setAttribute('aria-hidden', 'true');
    }
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeModal(); });

    const SCENARIOS = [
      {
        id: 'elpriser',
        subLabel: '⚡ Elpriser',
        live: true,
        prompt: 'Hvornår er strømmen billigst til opvaskemaskinen i DK2 i aften?',
        tool: 'elpriser_cheapest',
        args: { area: 'DK2', hours: 2 },
        fallback: 'Cheapest 2h window in DK2 (Energinet):\\n  02:00 – 04:00 · avg 0.41 kr/kWh (spot)\\n  Peak today: 18:00 · 1.89 kr/kWh\\n  Savings vs peak: ~78% lower spot price.'
      },
      {
        id: 'aula',
        subLabel: '🏫 Aula',
        live: false,
        prompt: 'Hvad skal Maja huske i skolen i morgen?',
        tool: 'aula_today',
        args: { child: 'Maja' },
        fallback: 'Maja (3.B · Nordvangskolen) — I morgen:\\n  • 08:15 Idræt: Husk indendørssko og drikkedunk\\n  • 11:30 Tur til biblioteket (EasyIQ ugeplan)\\n  • Ny besked fra Mette: Juleklip på fredag kl. 13'
      },
      {
        id: 'rema',
        subLabel: '🛒 REMA 1000',
        live: true,
        prompt: 'Hvad er på tilbud i REMA 1000 lige nu?',
        tool: 'rema_search',
        args: { dealsOnly: true, limit: 4 },
        fallback: 'REMA 1000 · Aktuelle kampagnetilbud:\\n  • Arla ØKO Letmælk 1L — 10,00 kr (spar 4,95)\\n  • Hakket oksekød 8-12% 400g — 35,00 kr\\n  • Danske øko æbler 1 kg — 15,00 kr'
      },
      {
        id: 'bank',
        subLabel: '🏦 Bank (PSD2)',
        live: false,
        prompt: 'Hvad bruger vi på faste abonnementer om måneden?',
        tool: 'bank_spending_summary',
        args: { days: 30 },
        fallback: 'Faste danske abonnementer (seneste 30d · read-only):\\n  • FitnessX .............. 299 kr\\n  • Netflix Denmark ....... 149 kr\\n  • Spotify Family ........ 169 kr\\n  • Telmore Mobil ......... 199 kr\\n  Total: 816 kr/md (9.792 kr/år)'
      },
      {
        id: 'vejr',
        subLabel: '🌦 DMI Vejr',
        live: true,
        prompt: 'Skal børnene have regntøj med i Aarhus i morgen?',
        tool: 'dk_weather',
        args: { place: 'Aarhus', days: 2 },
        fallback: 'DMI Harmonie · Aarhus:\\n  Today: 8°C · 6 m/s SW · scattered showers (2.4 mm)\\n  Tomorrow: 6°C · 9 m/s W · rain 07:00–13:00 (5.8 mm)\\n  Verdict: Ja — regntøj og gummistøvler.'
      },
      {
        id: 'holdsport',
        subLabel: '⚽ Holdsport',
        live: false,
        prompt: 'Hvornår har U12 træning, og er vi tilmeldt?',
        tool: 'holdsport_activities',
        args: { days: 7 },
        fallback: 'U12 Drenge · AGF Fodbold (næste 7 dage):\\n  • Tir 17:00 Træning (Fredensvang) — Tilmeldt ✓\\n  • Tor 17:00 Træning (Fredensvang) — Afventer svar\\n  • Lør 10:30 Udekamp mod Lyseng — Tilmeldt ✓'
      },
      {
        id: 'dba',
        subLabel: '🚲 DBA.dk',
        live: true,
        prompt: 'Find brugte ladcykler på DBA lige nu',
        tool: 'dba_search',
        args: { query: 'ladcykel', limit: 3 },
        fallback: 'DBA.dk · "ladcykel" (3 latest):\\n  1. Christiania Light el-ladcykel — 14.500 kr (Kbh N)\\n  2. Babboe Curve-E m/ kaleche — 11.900 kr (Aarhus C)\\n  3. Bullitt Clockwork — 16.000 kr (Frederiksberg)'
      },
      {
        id: 'dr',
        subLabel: '📰 DR Nyheder',
        live: true,
        prompt: 'Giv mig et kort overblik over dagens nyheder fra DR',
        tool: 'dk_news',
        args: { section: 'allenyheder', limit: 4 },
        fallback: 'DR Nyheder · Seneste overskrifter:\\n  • Nye tal fra Danmarks Statistik viser faldende inflation\\n  • Elpriserne falder i weekenden efter blæsevejr\\n  • Folketinget førstebehandler nyt udspil om folkeskolen'
      },
      {
        id: 'cvr',
        subLabel: '🏢 CVR',
        live: true,
        prompt: 'Tjek CVR på Novo Nordisk før jeg sender faktura',
        tool: 'cvr_lookup',
        args: { cvr: '24256790' },
        fallback: 'NOVO NORDISK A/S (CVR 24256790)\\n  Status: NORMAL · Aktieselskab (A/S)\\n  Address: Novo Allé 1, 2880 Bagsværd\\n  Reklamebeskyttelse: Nej'
      }
    ];

    const DEMO_INTERVAL_MS = 5200;
    const liveCache = {};
    let demoIdx = 0;
    let demoView = 'simple';
    let demoAuto = true;
    let demoHovered = false;
    let demoElapsed = 0;
    let demoRunToken = 0;

    function renderConsole(s, entry) {
      const dict = COPY[LANG];
      const out = document.getElementById('demoOut');
      const modeTag = document.getElementById('demoModeTag');
      const routeEl = document.getElementById('demoToolRoute');
      routeEl.textContent = 'dk-mcp › ' + s.tool;
      if (s.live) {
        modeTag.className = 'mode-tag live';
        modeTag.textContent = entry.liveOk ? ('Live · ' + entry.ms + 'ms') : dict.stageLiveSample;
      } else {
        modeTag.className = 'mode-tag local';
        modeTag.textContent = dict.stageLocalEnc;
      }
      out.classList.remove('loading');
      if (demoView === 'proto') {
        const req = {
          jsonrpc: '2.0',
          id: demoIdx + 1,
          method: 'tools/call',
          params: { name: s.tool, arguments: s.args }
        };
        const transport = s.live ? 'POST /mcp (Streamable HTTP · stateless)' : 'stdio (local dk-mcp · Keychain vault)';
        out.textContent = '// ' + transport + '\\n→ ' + JSON.stringify(req) + '\\n\\n← ' + entry.text;
      } else {
        out.textContent = entry.text;
      }
    }

    function refreshDemoConsole() {
      const s = SCENARIOS[demoIdx];
      const entry = s.live ? (liveCache[s.id] || { text: s.fallback, liveOk: false, ms: null }) : { text: s.fallback, liveOk: false, ms: null };
      renderConsole(s, entry);
    }

    async function selectScenario(id) {
      const idx = SCENARIOS.findIndex(x => x.id === id);
      if (idx === -1) return;
      demoIdx = idx;
      demoElapsed = 0;
      document.getElementById('demoProgress').style.width = '0%';
      const s = SCENARIOS[idx];
      const token = ++demoRunToken;

      document.querySelectorAll('#subDock .sub-chip').forEach(el => {
        el.classList.toggle('active', el.getAttribute('data-id') === s.id);
      });
      document.getElementById('activeSubPill').textContent = s.subLabel;

      const wrap = document.getElementById('demoPromptWrap');
      wrap.classList.add('swap');
      setTimeout(() => {
        if (token !== demoRunToken) return;
        document.getElementById('demoPrompt').textContent = s.prompt;
        wrap.classList.remove('swap');
      }, 90);

      if (!s.live) {
        renderConsole(s, { text: s.fallback, liveOk: false, ms: null });
        return;
      }

      if (liveCache[s.id]) {
        renderConsole(s, liveCache[s.id]);
        return;
      }

      const out = document.getElementById('demoOut');
      const modeTag = document.getElementById('demoModeTag');
      document.getElementById('demoToolRoute').textContent = 'dk-mcp › ' + s.tool;
      modeTag.className = 'mode-tag live';
      modeTag.textContent = COPY[LANG].stageCalling;
      out.classList.add('loading');
      out.textContent = 'POST /mcp → ' + s.tool + '…';

      const t0 = performance.now();
      try {
        const res = await fetch('/mcp', {
          method: 'POST',
          headers: { 'content-type': 'application/json', 'accept': 'application/json, text/event-stream' },
          body: JSON.stringify({ jsonrpc: '2.0', id: idx + 1, method: 'tools/call', params: { name: s.tool, arguments: s.args } })
        });
        if (!res.ok) throw new Error('HTTP ' + res.status);
        const raw = await res.text();
        const dataLine = raw.split('\\n').find(l => l.startsWith('data: '));
        const parsed = JSON.parse(dataLine ? dataLine.slice(6) : raw);
        const text = parsed?.result?.content?.[0]?.text || s.fallback;
        const entry = { text: text.trim(), ms: Math.max(1, Math.round(performance.now() - t0)), liveOk: true };
        liveCache[s.id] = entry;
        if (token === demoRunToken) renderConsole(s, entry);
      } catch (_) {
        const entry = { text: s.fallback, ms: null, liveOk: false };
        liveCache[s.id] = entry;
        if (token === demoRunToken) renderConsole(s, entry);
      }
    }

    function setDemoView(mode) {
      demoView = mode;
      document.getElementById('viewSimple').classList.toggle('on', mode === 'simple');
      document.getElementById('viewProto').classList.toggle('on', mode === 'proto');
      refreshDemoConsole();
    }

    function toggleAutoPlay() {
      demoAuto = !demoAuto;
      const btn = document.getElementById('demoPlayBtn');
      btn.textContent = demoAuto ? COPY[LANG].stageAuto : COPY[LANG].stagePlay;
      btn.setAttribute('aria-label', demoAuto ? 'Pause auto demo' : 'Resume auto demo');
    }

    function setDemoHover(h) { demoHovered = h; }

    setInterval(() => {
      const modalOpen = document.getElementById('modalBackdrop').classList.contains('open');
      if (!demoAuto || demoHovered || modalOpen) return;
      demoElapsed += 100;
      const pct = Math.min(100, (demoElapsed / DEMO_INTERVAL_MS) * 100);
      document.getElementById('demoProgress').style.width = pct + '%';
      if (demoElapsed >= DEMO_INTERVAL_MS) {
        const next = SCENARIOS[(demoIdx + 1) % SCENARIOS.length];
        selectScenario(next.id);
      }
    }, 100);

    selectScenario(SCENARIOS[0].id);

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
