import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash, createVerify, generateKeyPairSync } from 'node:crypto';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import type { AddressInfo } from 'node:net';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { ALL_SERVICES, parseEnabledServices, isWriteEnabled } from '../src/core/config.js';
import { safeJsonForScript, sha256CspHash } from '../src/core/http-guard.js';
import { prefersJson, prefersMarkdown } from '../src/discovery.js';
import { createPublicHttpApp, extractClientIp, RateLimiter, runPublicHttp } from '../src/http-server.js';
import { listPublicPromptNames, listPublicToolNames, PUBLIC_PROBES, StatusMonitor } from '../src/health-check.js';
import { createServer } from '../src/server.js';
import { compareSemver } from '../src/update.js';
import { utm32nToWgs84 } from '../src/modules/adresser/client.js';
import { summarizeSpending } from '../src/modules/bank/analytics.js';
import { maskIban, signEnableBankingJwt } from '../src/modules/bank/client.js';
import { normalizePlate } from '../src/modules/bil/client.js';
import {
  BoligClient,
  estimateMortgageMonthly,
  normalizeAddressTypes,
  parseRentalMarketStats,
  slugifyDkCity,
} from '../src/modules/bolig/client.js';
import { renderCompany } from '../src/modules/cvr/client.js';
import { Http as DbaHttp } from '../src/modules/dba/http.js';
import { DstClient } from '../src/modules/dst/client.js';
import { aggregateHourly, ElpriserClient, findCheapestWindow } from '../src/modules/elpriser/client.js';
import { FacebookMarketplaceClient } from '../src/modules/facebook/browser.js';
import {
  buildMarketplaceSearchUrl,
  detectAccessBlock,
  detectMessengerPinPrompt,
  extractJsonScripts,
  extractMarketplaceListingDetail,
  extractMarketplaceListings,
  extractMarketplaceThreads,
  extractMySellingListings,
  extractThreadMessages,
  formatFbCondition,
  normalizeMarketplaceItemUrl,
  normalizeMessengerThreadUrl,
  parseGraphqlBody,
  parsePriceAmount,
  resolveDkCitySlug,
  validateLocalPhotoPaths,
} from '../src/modules/facebook/parser.js';
import { registerFacebookTools } from '../src/modules/facebook/tools.js';
import { FolketingetClient } from '../src/modules/folketinget/client.js';
import { GulogGratisClient, parseGgListingHtml, parseGgSearchHtml } from '../src/modules/guloggratis/client.js';
import { registerHavTools } from '../src/modules/hav/tools.js';
import { matchByNameOrId, normalizeText } from '../src/modules/holdsport/client.js';
import { isoWeekNumber, KalenderClient, registerKalenderTools } from '../src/modules/kalender/tools.js';
import { buildRetsinfoQuery, LoveClient, parseParagraffer } from '../src/modules/love/client.js';
import { registerLuftTools } from '../src/modules/luft/tools.js';
import { NemligClient } from '../src/modules/nemlig/client.js';
import { decodeNuxtData, parseSvoemKbhHours } from '../src/modules/svoemmehal/client.js';
import { registerValutaTools, ValutaClient } from '../src/modules/valuta/tools.js';
import { VejrClient } from '../src/modules/vejr/client.js';
import { buildServerEntry, mergeDesktopConfig } from '../src/setup.js';
import { DenmarkPulseService, PUBLIC_TOOL_TO_MODULE, PublicStatsStore } from '../src/stats.js';
import { createLocalSetupApp } from '../src/ui/local-setup.js';

test('config parses enabled services and write flags', () => {
  const all = parseEnabledServices(undefined);
  assert.equal(all.size, 23);
  const sub = parseEnabledServices('dba, bank, elpriser, cvr, dr, rema, bolig, bil, tilbud, love, svoemmehal');
  assert.deepEqual(Array.from(sub), ['dba', 'bank', 'elpriser', 'cvr', 'dr', 'rema', 'bolig', 'bil', 'tilbud', 'love', 'svoemmehal']);
  assert.equal(isWriteEnabled('dba', { DK_ENABLE_WRITE: '1' }), true);
  assert.equal(isWriteEnabled('bank', { DK_ENABLE_WRITE: '1' }), false); // bank is strictly read-only
  assert.equal(isWriteEnabled('elpriser', { DK_ENABLE_WRITE: '1' }), false);
  assert.equal(isWriteEnabled('bolig', { DK_ENABLE_WRITE: '1' }), false);
  assert.equal(isWriteEnabled('bil', { DK_ENABLE_WRITE: '1' }), false);
  assert.equal(isWriteEnabled('tilbud', { DK_ENABLE_WRITE: '1' }), false);
  assert.equal(isWriteEnabled('love', { DK_ENABLE_WRITE: '1' }), false);
  assert.equal(isWriteEnabled('svoemmehal', { DK_ENABLE_WRITE: '1' }), false);
  assert.equal(isWriteEnabled('dr', { DK_ENABLE_WRITE: '1' }), false);
  assert.equal(isWriteEnabled('nemlig', { NEMLIG_ENABLE_WRITE: '1' }), true);
  assert.equal(isWriteEnabled('dba', {}), false);
});

test('bolig, bil, love, and svoemmehal helpers normalize inputs and parse XML/Nuxt/SvømKBH HTML', () => {
  assert.equal(normalizeAddressTypes('ejerlejlighed, rækkehus, hus, byggegrund'), 'condo,terraced house,villa,full year plot,holiday plot');
  assert.equal(slugifyDkCity('København'), 'koebenhavn');
  assert.equal(normalizePlate('ab 12 345'), 'AB12345');
  assert.throws(() => normalizePlate('!'), /valid Danish license plate/i);
  const paras = parseParagraffer(
    '<Paragraf><Explicatus>§ 1.</Explicatus><Stk><Exitus><Linea><Char>Loven gælder for leje.</Char></Linea></Exitus></Stk></Paragraf>',
  );
  assert.equal(paras.length, 1);
  assert.equal(paras[0]!.number, '1');
  assert.match(paras[0]!.text, /Loven gælder for leje\./);

  const decoded = decodeNuxtData([['ShallowReactive', 1], { name: 2 }, 'Valby Vandkulturhus']) as { name: string };
  assert.equal(decoded.name, 'Valby Vandkulturhus');
  const kbh = parseSvoemKbhHours(
    '<details><summary>Valby Vandkulturhus</summary><div class="kk-contact-opening-hours__label">Mandag</div><div class="kk-contact-opening-hours__value"><p>14:00 - 20:30</p></div></details>',
  );
  assert.deepEqual(kbh.get('valby vandkulturhus'), [{ day: 'Mandag', hours: '14:00 - 20:30' }]);
});

test('Enable Banking RS256 JWT signs and verifies with RSA keypair and masks IBAN', () => {
  const { publicKey, privateKey } = generateKeyPairSync('rsa', {
    modulusLength: 2048,
    publicKeyEncoding: { type: 'spki', format: 'pem' },
    privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
  });
  const jwt = signEnableBankingJwt('app-1234', privateKey, 1700000000);
  const [h, p, s] = jwt.split('.');
  assert.ok(h && p && s);
  const header = JSON.parse(Buffer.from(h, 'base64url').toString('utf8'));
  const payload = JSON.parse(Buffer.from(p, 'base64url').toString('utf8'));
  assert.equal(header.alg, 'RS256');
  assert.equal(header.kid, 'app-1234');
  assert.equal(payload.iss, 'enablebanking.com');
  assert.equal(payload.aud, 'api.enablebanking.com');
  assert.equal(payload.exp, 1700003600);

  const verifier = createVerify('RSA-SHA256');
  verifier.update(`${h}.${p}`);
  verifier.end();
  assert.equal(verifier.verify(publicKey, Buffer.from(s, 'base64url')), true);
  assert.equal(maskIban('DK5000400440116243'), 'DK50 •••• 6243');
});

test('bank spending analytics categorizes Danish merchants and detects recurring subscriptions', () => {
  const summary = summarizeSpending([
    { booking_date: '2026-10-05', credit_debit_indicator: 'DBIT', transaction_amount: { amount: '109.00', currency: 'DKK' }, creditor: { name: 'Spotify AB' } },
    { booking_date: '2026-11-05', credit_debit_indicator: 'DBIT', transaction_amount: { amount: '109.00', currency: 'DKK' }, creditor: { name: 'Spotify AB' } },
    { booking_date: '2026-11-10', credit_debit_indicator: 'DBIT', transaction_amount: { amount: '425.50', currency: 'DKK' }, creditor: { name: 'Rema 1000 Aarhus' } },
    { booking_date: '2026-11-12', credit_debit_indicator: 'DBIT', transaction_amount: { amount: '180.00', currency: 'DKK' }, creditor: { name: 'DSB Rejsekort' } },
    { booking_date: '2026-11-01', credit_debit_indicator: 'CRDT', transaction_amount: { amount: '25000.00', currency: 'DKK' }, debtor: { name: 'Løn' } },
  ]);
  assert.equal(summary.totalOutflow, 823.5);
  assert.equal(summary.totalInflow, 25000);
  assert.equal(summary.byCategory[0]!.category, 'Dagligvarer');
  assert.equal(summary.recurring.length, 1);
  assert.equal(summary.recurring[0]!.merchant, 'Spotify AB');
  assert.equal(summary.recurring[0]!.avgAmount, 109);
});

test('utm32nToWgs84 accurately converts Copenhagen Rentemestervej 8 EPSG:25832 coordinates', () => {
  const { lat, lon } = utm32nToWgs84(722125.86, 6178892.29);
  assert.ok(Math.abs(lat - 55.70482) < 0.0005, `lat=${lat}`);
  assert.ok(Math.abs(lon - 12.535472) < 0.0005, `lon=${lon}`);
});

test('elpriser aggregates 15-min DayAheadPrices to hourly DKK/kWh and finds cheapest window', () => {
  const hourly = aggregateHourly('DK2', [
    { TimeDK: '2026-12-11T20:00:00', TimeUTC: '2026-12-11T19:00:00', DayAheadPriceDKK: 1000 },
    { TimeDK: '2026-12-11T20:15:00', TimeUTC: '2026-12-11T19:15:00', DayAheadPriceDKK: 1200 },
    { TimeDK: '2026-12-11T21:00:00', TimeUTC: '2026-12-11T20:00:00', DayAheadPriceDKK: 300 },
    { TimeDK: '2026-12-11T22:00:00', TimeUTC: '2026-12-11T21:00:00', DayAheadPriceDKK: 200 },
    { TimeDK: '2026-12-11T23:00:00', TimeUTC: '2026-12-11T22:00:00', DayAheadPriceDKK: 900 },
  ]);
  assert.equal(hourly.length, 4);
  assert.equal(hourly[0]!.dkkPerKwh, 1.1);
  const best = findCheapestWindow(hourly, 2, '2026-12-11T20:00:00');
  assert.ok(best);
  assert.equal(best.startHourDk, '2026-12-11T21:00:00');
  assert.equal(best.avgDkkPerKwh, 0.25);
});

test('holdsport Danish text normalization and team matching', () => {
  assert.equal(normalizeText('U12 Århus'), 'u12 aarhus');
  assert.equal(normalizeText('Søren'), 'soeren');
  const teams = [
    { id: 10, name: 'U12 Århus Fodbold' },
    { id: 20, name: 'Senior Håndbold' },
  ];
  assert.equal(matchByNameOrId(teams, 'u12 aarhus', (t) => t.name, 'team').id, 10);
  assert.equal(matchByNameOrId(teams, 20, (t) => t.name, 'team').name, 'Senior Håndbold');
});

test('cvr renderCompany includes reklamebeskyttelse and owners', () => {
  const out = renderCompany({
    vat: 24256790,
    name: 'NOVO NORDISK A/S',
    address: 'Novo Alle 1',
    zipcode: 2880,
    city: 'Bagsværd',
    status: 'NORMAL',
    protected: true,
    employees: 27131,
    ejere: [{ name: 'Novo Holdings A/S', ownership_range: '25-33.33%' }],
  });
  assert.match(out, /NOVO NORDISK A\/S \(CVR 24256790\)/);
  assert.match(out, /Reklamebeskyttelse\): YES/);
  assert.match(out, /Novo Holdings A\/S/);
});

test('nemlig client performs 3-step login, searches, and detects organic products', async () => {
  const fetchImpl = (async (url: string) => {
    if (url.endsWith('/webapi/AntiForgery')) return new Response(JSON.stringify({ Value: 'xsrf1' }), { status: 200 });
    if (url.endsWith('/webapi/Token')) return new Response(JSON.stringify({ access_token: 'tok1' }), { status: 200 });
    if (url.endsWith('/webapi/login')) return new Response(JSON.stringify({ IsLoggedIn: true }), { status: 200 });
    if (url.endsWith('/webapi/v2/AppSettings/Website')) {
      return new Response(JSON.stringify({ CombinedProductsAndSitecoreTimestamp: 'ts1' }), { status: 200 });
    }
    if (url.endsWith('/?GetAsJson=1')) {
      return new Response(JSON.stringify({ Settings: { TimeslotUtc: '2026121208-60', DeliveryZoneId: '1' } }), { status: 200 });
    }
    if (url.includes('/searchgateway/api/search')) {
      return new Response(
        JSON.stringify({
          Products: { Products: [{ Id: 42, Name: 'Øko Letmælk', Price: 14.95, UnitPrice: '14,95 kr/L', Labels: [{ Name: 'Økologisk' }] }] },
        }),
        { status: 200 },
      );
    }
    return new Response('{}', { status: 404 });
  }) as unknown as typeof fetch;

  const client = new NemligClient('test@example.dk', 'secret', fetchImpl);
  const hits = await client.search('mælk', 5);
  assert.equal(hits.length, 1);
  assert.equal(hits[0]!.id, 42);
  assert.equal(hits[0]!.organic, true);
});

test('setup merges dk entry without removing other MCP servers', () => {
  const merged = JSON.parse(
    mergeDesktopConfig(
      JSON.stringify({ mcpServers: { existing: { command: 'x', args: [] } } }),
      buildServerEntry({ services: ['dba', 'elpriser'], writeEnabled: true, useNpx: true }),
    ),
  );
  assert.ok(merged.mcpServers.existing);
  assert.deepEqual(merged.mcpServers.dk, {
    command: 'npx',
    args: ['-y', 'dk-mcp'],
    env: { DK_SERVICES: 'dba,elpriser', DK_ENABLE_WRITE: '1' },
  });
});

test('local setup UI serves Skarnlabs dashboard and status JSON on loopback', async () => {
  const server = createLocalSetupApp(4317);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const { port } = server.address() as AddressInfo;
  try {
    const html = await fetch(`http://127.0.0.1:${port}/`);
    assert.equal(html.status, 200);
    assert.equal(html.headers.get('vary'), 'Accept-Language');
    const enText = await html.text();
    assert.match(enText, /Skarnlabs · DK-MCP Local Setup/);
    assert.match(enText, /all 23 DK-MCP modules/);
    assert.match(enText, /03 \/ Connect Your AI Client/);
    assert.match(enText, /Copy MCP JSON/);
    assert.match(enText, /#EAFF00/);
    assert.match(enText, /Schibsted Grotesk/);
    assert.match(enText, /class="mark__logo"/);
    const localScript = enText.match(/<script>([\s\S]*?)<\/script>/)?.[1];
    assert.ok(localScript, 'missing inline script in local setup UI');
    new Function(localScript);

    const daHtml = await fetch(`http://127.0.0.1:${port}/`, { headers: { 'accept-language': 'da-DK,da;q=0.9,en;q=0.8' } });
    assert.equal(daHtml.status, 200);
    const localDaText = await daHtml.text();
    assert.match(localDaText, /Styr dine danske AI-værktøjer\./);
    assert.match(localDaText, /alle 23 DK-MCP-moduler/);
    assert.match(localDaText, /03 \/ Forbind din AI-klient/);
    assert.match(localDaText, /Kopiér MCP JSON/);

    const st = await fetch(`http://127.0.0.1:${port}/api/status?lang=en`);
    assert.equal(st.status, 200);
    const data = (await st.json()) as { services: { name: string; detail: string }[] };
    assert.equal(data.services.length, ALL_SERVICES.length);
    assert.deepEqual(
      data.services.map((s) => s.name),
      [...ALL_SERVICES],
    );
    assert.match(data.services.find((s) => s.name === 'svoemmehal')!.detail, /Public · 104\+ swimming pools/);
    assert.match(data.services.find((s) => s.name === 'facebook')!.detail, /Experimental · (Lookup|Full mode) ready/);

    const stDa = await fetch(`http://127.0.0.1:${port}/api/status?lang=da`);
    assert.equal(stDa.status, 200);
    const dataDa = (await stDa.json()) as { services: { name: string; detail: string }[] };
    assert.equal(dataDa.services.length, ALL_SERVICES.length);
    assert.match(dataDa.services.find((s) => s.name === 'svoemmehal')!.detail, /Offentlig · 104\+ svømmehaller/);
    assert.match(dataDa.services.find((s) => s.name === 'facebook')!.detail, /Eksperimentel · (Opslag|Fuld tilstand) klar/);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('public HTTP server exposes all 37 zero-PII Danish tools and blocks personal tools', async () => {
  const rl = new RateLimiter(1, 1000);
  assert.equal(rl.allow('1.1.1.1', 100), true);
  assert.equal(rl.allow('1.1.1.1', 200), false);

  const mockElpriser = new ElpriserClient((async () => new Response(JSON.stringify({ records: [] }), { status: 200 })) as unknown as typeof fetch);
  const server = createPublicHttpApp({ rateLimitPerMin: 30, statsFile: null, pulse: false, elpriser: mockElpriser });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const { port } = server.address() as AddressInfo;
  const base = `http://127.0.0.1:${port}`;
  try {
    const health = await fetch(`${base}/health`);
    assert.equal(health.status, 200);

    const html = await fetch(`${base}/`, { headers: { accept: 'text/html' } });
    assert.equal(html.status, 200);
    assert.equal(html.headers.get('vary'), 'Accept, Accept-Language');
    assert.match(html.headers.get('link') ?? '', /rel="api-catalog"/);
    assert.match(html.headers.get('link') ?? '', /rel="describedby"/);
    assert.equal(html.headers.get('x-content-type-options'), 'nosniff');
    const htmlText = await html.text();
    assert.match(htmlText, /Everyday Denmark, connected/);
    assert.match(htmlText, /<meta name="application-name" content="DK-MCP" \/>/);
    assert.match(htmlText, /<meta property="og:site_name" content="DK-MCP" \/>/);
    assert.match(htmlText, /<link rel="canonical" href="https:\/\/dkmcp\.dk\/" \/>/);
    assert.match(htmlText, /hreflang="da" href="https:\/\/dkmcp\.dk\/\?lang=da"/);
    assert.match(htmlText, /hreflang="en" href="https:\/\/dkmcp\.dk\/\?lang=en"/);
    assert.match(htmlText, /document\.modelContext/);
    const ldJsonMatch = htmlText.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
    assert.ok(ldJsonMatch, 'missing Schema.org JSON-LD block');
    const ldJson = JSON.parse(ldJsonMatch[1]!) as { '@graph': { '@type': string; url?: string }[] };
    assert.ok(ldJson['@graph'].some((n) => n['@type'] === 'SoftwareApplication' && n.url === 'https://dkmcp.dk/'));
    assert.ok(ldJson['@graph'].some((n) => n['@type'] === 'WebAPI' && n.url === 'https://dkmcp.dk/mcp'));
    assert.match(htmlText, /Public MCP counter/);
    assert.match(htmlText, /Continuously verified/);
    assert.match(htmlText, /\/status\.json/);
    assert.match(htmlText, /\/stats/);
    assert.match(htmlText, /data-mod-dot="bolig"/);
    assert.match(htmlText, /data-mod-dot="svoemmehal"/);
    assert.match(htmlText, /href="#workflows"/);
    assert.match(htmlText, /Ready-made Danish flows/);
    assert.match(htmlText, /Home buyer check \(Boligtjek\)/);
    assert.match(htmlText, /Tenant &amp; deposit check|Tenant & deposit check/);
    assert.match(htmlText, /data-filter="daily"/);
    assert.match(htmlText, /Daily &amp; weather|Daily & weather/);
    assert.match(htmlText, /Show all 19 modules/);
    assert.match(htmlText, /EU-hosted · GDPR/);
    assert.match(htmlText, /Made in Europe/);
    assert.match(htmlText, /class="eu-seal-svg"/);
    assert.match(htmlText, /class="eu-flag-dot"/);
    assert.match(htmlText, /Boligsiden, Byggegrunde &amp; Leje|Boligsiden, Byggegrunde & Leje/);
    assert.match(htmlText, /https:\/\/skarnlabs\.dk\/\?utm_source=dk-mcp&amp;utm_medium=referral&amp;utm_campaign=mcp_landing&amp;utm_content=studio_cta/);
    assert.doesNotMatch(htmlText, /utm_content=header/);
    assert.match(htmlText, /class="dk-brand__title">DK-MCP<\/span>/);
    assert.match(htmlText, /class="dk-brand__flag"/);
    assert.match(htmlText, /https:\/\/skarnlabs\.dk\/\?utm_source=dk-mcp&amp;utm_medium=referral&amp;utm_campaign=mcp_landing&amp;utm_content=footer/);
    assert.match(htmlText, /dkmcp\.dk\/mcp/);
    for (const id of ['chatgpt', 'claude', 'gemini', 'codex', 'cursor', 'vscode', 'windsurf', 'generic']) {
      assert.match(htmlText, new RegExp(`data-client-tab="${id}"`), `missing client tab ${id}`);
      assert.match(htmlText, new RegExp(`data-client-pill="${id}"`), `missing client pill ${id}`);
    }
    assert.match(htmlText, /gemini mcp add --transport http dk/);
    assert.match(htmlText, /codex mcp add dk --url/);
    assert.match(htmlText, /claude mcp add --transport http dk/);
    assert.match(htmlText, /Any MCP/);
    assert.match(htmlText, /#EAFF00/);
    assert.match(htmlText, /Schibsted Grotesk/);
    assert.match(htmlText, /class="mark__logo"/);
    const landingScript = htmlText.match(/<script>([\s\S]*?)<\/script>/)?.[1];
    assert.ok(landingScript, 'missing inline script in landing page');
    new Function(landingScript);

    const faviconRes = await fetch(`${base}/favicon.svg`);
    assert.equal(faviconRes.status, 200);
    assert.match(faviconRes.headers.get('content-type') ?? '', /image\/svg\+xml/);
    assert.match(await faviconRes.text(), /#C8102E/);

    const icoRes = await fetch(`${base}/favicon.ico`);
    assert.equal(icoRes.status, 200);
    assert.equal(icoRes.headers.get('content-type'), 'image/x-icon');
    const icoBuf = Buffer.from(await icoRes.arrayBuffer());
    assert.equal(icoBuf.readUInt16LE(0), 0);
    assert.equal(icoBuf.readUInt16LE(2), 1);
    assert.equal(icoBuf.readUInt16LE(4), 3);

    const headIco = await fetch(`${base}/favicon.ico`, { method: 'HEAD' });
    assert.equal(headIco.status, 200);
    assert.equal(headIco.headers.get('content-type'), 'image/x-icon');

    const pngRes = await fetch(`${base}/apple-touch-icon.png`);
    assert.equal(pngRes.status, 200);
    assert.equal(pngRes.headers.get('content-type'), 'image/png');
    const pngBuf = Buffer.from(await pngRes.arrayBuffer());
    assert.deepEqual(Array.from(pngBuf.subarray(0, 8)), [137, 80, 78, 71, 13, 10, 26, 10]);

    const iconPngRes = await fetch(`${base}/icon.png`);
    assert.equal(iconPngRes.status, 200);
    assert.equal(iconPngRes.headers.get('content-type'), 'image/png');

    assert.match(htmlText, /property="og:image" content="https:\/\/dkmcp\.dk\/og-image\.png"/);
    assert.match(htmlText, /property="og:image:type" content="image\/png"/);
    assert.match(htmlText, /property="og:locale" content="en_GB"/);
    assert.match(htmlText, /name="twitter:card" content="summary_large_image"/);
    assert.match(htmlText, /name="twitter:image:alt"/);
    assert.match(htmlText, /name="robots" content="index, follow, max-image-preview:large/);
    assert.match(htmlText, /rel="manifest" href="\/site\.webmanifest"/);
    assert.ok(ldJson['@graph'].some((n) => n['@type'] === 'Organization'));
    assert.ok(ldJson['@graph'].some((n) => n['@type'] === 'WebSite'));
    assert.ok(ldJson['@graph'].some((n) => n['@type'] === 'FAQPage'));

    // Verify exact share network order: Theta & Danish/open networks first, Bluesky & LinkedIn last
    const shareOrder = ['theta', 'meningspunktet', 'feddit', 'mastodon', 'bluesky', 'linkedin'];
    const shareIndices = shareOrder.map((net) => htmlText.indexOf(`data-share="${net}"`));
    for (let i = 0; i < shareOrder.length; i++) {
      assert.ok(shareIndices[i]! > 0, `missing share link for ${shareOrder[i]}`);
      if (i > 0) {
        assert.ok(
          shareIndices[i]! > shareIndices[i - 1]!,
          `expected ${shareOrder[i]} after ${shareOrder[i - 1]}`,
        );
      }
    }
    assert.match(htmlText, /Share DK-MCP/);
    assert.match(htmlText, /Copy link/);

    for (const ogPath of ['/og-image.png', '/og-image-da.png']) {
      const ogRes = await fetch(`${base}${ogPath}`);
      assert.equal(ogRes.status, 200, ogPath);
      assert.equal(ogRes.headers.get('content-type'), 'image/png');
      assert.equal(ogRes.headers.get('cross-origin-resource-policy'), 'cross-origin');
      const ogBuf = Buffer.from(await ogRes.arrayBuffer());
      assert.deepEqual(Array.from(ogBuf.subarray(0, 8)), [137, 80, 78, 71, 13, 10, 26, 10]);
      assert.equal(ogBuf.readUInt32BE(16), 1200);
      assert.equal(ogBuf.readUInt32BE(20), 630);
      const headOg = await fetch(`${base}${ogPath}`, { method: 'HEAD' });
      assert.equal(headOg.status, 200);
      assert.equal(headOg.headers.get('content-type'), 'image/png');
    }

    const manifestRes = await fetch(`${base}/site.webmanifest`);
    assert.equal(manifestRes.status, 200);
    assert.match(manifestRes.headers.get('content-type') ?? '', /application\/manifest\+json/);
    const manifestJson = (await manifestRes.json()) as { short_name: string; icons: { src: string }[] };
    assert.equal(manifestJson.short_name, 'DK-MCP');
    assert.ok(manifestJson.icons.some((i) => i.src === '/favicon-512.png'));
    const icon512Res = await fetch(`${base}/favicon-512.png`);
    assert.equal(icon512Res.status, 200);
    assert.equal(icon512Res.headers.get('content-type'), 'image/png');

    // Social unfurlers (Bluesky Cardyb, LinkedInBot, Slack, curl) sending Accept: */* must receive HTML with OG tags
    const unfurlRes = await fetch(`${base}/?lang=da`, { headers: { accept: '*/*' } });
    assert.equal(unfurlRes.status, 200);
    assert.match(unfurlRes.headers.get('content-type') ?? '', /text\/html/);
    const unfurlHtml = await unfurlRes.text();
    assert.match(unfurlHtml, /<link rel="canonical" href="https:\/\/dkmcp\.dk\/\?lang=da" \/>/);
    assert.match(unfurlHtml, /property="og:url" content="https:\/\/dkmcp\.dk\/\?lang=da"/);
    assert.match(unfurlHtml, /property="og:locale" content="da_DK"/);
    assert.match(unfurlHtml, /property="og:image" content="https:\/\/dkmcp\.dk\/og-image-da\.png"/);
    assert.match(unfurlHtml, /https:\/\/feddit\.dk\/create_post\?url=https%3A%2F%2Fdkmcp\.dk%2F%3Flang%3Dda/);
    assert.match(unfurlHtml, /https:\/\/www\.linkedin\.com\/sharing\/share-offsite\/\?url=https%3A%2F%2Fdkmcp\.dk%2F%3Flang%3Dda/);

    const daHtml = await fetch(`${base}/`, {
      headers: { accept: 'text/html', 'accept-language': 'da,en;q=0.8' },
    });
    assert.equal(daHtml.status, 200);
    const daText = await daHtml.text();
    assert.match(daText, /Hverdagens Danmark, forbundet/);
    assert.match(daText, /Færdige danske flows/);
    assert.match(daText, /Boligtjek før køb/);
    assert.match(daText, /Lejer- &amp; depositumstjek|Lejer- & depositumstjek/);
    assert.match(daText, /<meta property="og:site_name" content="DK-MCP" \/>/);
    assert.match(daText, /property="og:image" content="https:\/\/dkmcp\.dk\/og-image-da\.png"/);
    assert.match(daText, /Del DK-MCP/);
    assert.match(daText, /Del med en dansk gruppe eller kollega/);
    assert.match(daText, /Kopiér link/);
    assert.match(daText, /Offentlig MCP-tæller/);
    assert.match(daText, /Løbende verificeret/);
    assert.match(daText, /EU-hostet · GDPR/);
    assert.match(daText, /Bygget i Europa/);
    assert.match(daText, /Hverdag &amp; vejr|Hverdag & vejr/);
    assert.match(daText, /Vis alle 19 moduler/);
    assert.match(daText, /Nøglering &amp; privatliv|Nøglering & privatliv/);
    assert.match(daText, /Privatliv, GDPR & driftssikkerhed/);
    assert.match(daText, /Nummerplade \(Motorregister\)/);
    assert.match(daText, /Danske Love \(Retsinformation\)/);
    assert.match(daText, /Svømmehaller/);
    assert.match(daText, /Opsætningsguides:/);
    assert.match(daText, /Anden MCP/);

    const discoveryRes = await fetch(`${base}/`, { headers: { accept: 'application/json' } });
    assert.equal(discoveryRes.status, 200);
    const discovery = (await discoveryRes.json()) as {
      title: string;
      serverCardEndpoint: string;
      tools: string[];
      prompts: string[];
      statusEndpoint: string;
      statsEndpoint: string;
    };
    assert.equal(discovery.title, 'DK-MCP');
    assert.equal(discovery.serverCardEndpoint, '/mcp/server-card');
    assert.equal(discovery.statusEndpoint, '/status.json');
    assert.equal(discovery.statsEndpoint, '/stats');
    assert.equal(discovery.tools.length, 37);
    assert.equal(discovery.prompts.length, 11);
    assert.ok(discovery.prompts.includes('home_check'));
    assert.ok(discovery.prompts.includes('used_car_check'));
    assert.ok(discovery.prompts.includes('tenant_rights_check'));
    assert.ok(discovery.prompts.includes('sell_item'));
    assert.ok(!discovery.prompts.includes('family_dinner_shop'));
    assert.ok(!discovery.prompts.includes('budget_audit'));

    for (const cardPath of ['/mcp/server-card', '/.well-known/mcp/server-card.json', '/.well-known/mcp.json']) {
      const cardRes = await fetch(`${base}${cardPath}`);
      assert.equal(cardRes.status, 200, cardPath);
      const card = (await cardRes.json()) as {
        name: string;
        title: string;
        description: string;
        remotes: { type: string; url: string }[];
      };
      assert.equal(card.title, 'DK-MCP');
      assert.match(card.name, /^[a-zA-Z0-9.-]+\/[a-zA-Z0-9._-]+$/);
      assert.ok(card.description.length <= 100);
      assert.equal(card.remotes[0]?.type, 'streamable-http');
      assert.equal(card.remotes[0]?.url, 'https://dkmcp.dk/mcp');
    }

    const catalogRes = await fetch(`${base}/.well-known/ai-catalog.json`);
    assert.equal(catalogRes.status, 200);
    const catalog = (await catalogRes.json()) as {
      host: { name: string };
      entries: { displayName: string; type: string }[];
    };
    assert.equal(catalog.host.name, 'DK-MCP');
    assert.equal(catalog.entries[0]?.displayName, 'DK-MCP');
    assert.equal(catalog.entries[0]?.type, 'application/mcp-server-card+json');

    const statusRes = await fetch(`${base}/status.json`);
    assert.equal(statusRes.status, 200);
    const statusJson = (await statusRes.json()) as {
      status: string;
      summary: { total: number };
      tiers: { official: { total: number }; commercial: { total: number } };
    };
    assert.equal(statusJson.status, 'pending');
    assert.equal(statusJson.summary.total, 19);
    assert.equal(statusJson.tiers.official.total, 13);
    assert.equal(statusJson.tiers.commercial.total, 6);

    assert.match(htmlText, /Open-Meteo\.com \(CC BY 4\.0\)/);
    assert.match(daText, /Open-Meteo\.com \(CC BY 4\.0\)/);
    assert.doesNotMatch(htmlText, /fonts\.googleapis\.com|fonts\.gstatic\.com/);

    for (const fontPath of [
      '/fonts/schibsted-grotesk-latin.woff2',
      '/fonts/schibsted-grotesk-latin-ext.woff2',
      '/fonts/jetbrains-mono-latin.woff2',
      '/fonts/jetbrains-mono-latin-ext.woff2',
    ]) {
      const fRes = await fetch(`${base}${fontPath}`);
      assert.equal(fRes.status, 200, fontPath);
      assert.equal(fRes.headers.get('content-type'), 'font/woff2');
      assert.match(fRes.headers.get('cache-control') ?? '', /immutable/);
      const fBuf = Buffer.from(await fRes.arrayBuffer());
      assert.equal(fBuf.subarray(0, 4).toString('ascii'), 'wOF2', `invalid WOFF2 header for ${fontPath}`);
    }

    const installRes = await fetch(`${base}/install.sh`);
    assert.equal(installRes.status, 200);
    const installScript = await installRes.text();
    assert.match(installScript, /thrugz\/dk-mcp\.git/);
    assert.match(installScript, /ln -sf "\$BIN_TARGET"/);

    const initRes = await fetch(`${base}/mcp`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 0,
        method: 'initialize',
        params: { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'test', version: '1.0' } },
      }),
    });
    assert.equal(initRes.status, 200);
    const initBody = await initRes.text();
    assert.match(initBody, /"name":"dk-mcp"/);
    assert.match(initBody, /"title":"DK-MCP"/);
    assert.match(initBody, /"websiteUrl":"https:\/\/dkmcp\.dk"/);
    assert.match(initBody, /"src":"https:\/\/dkmcp\.dk\/favicon\.svg"/);

    const listRes = await fetch(`${base}/mcp`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }),
    });
    assert.equal(listRes.status, 200);
    const body = await listRes.text();
    for (const expected of discovery.tools) {
      assert.match(body, new RegExp(expected), `missing public tool ${expected}`);
    }
    assert.match(body, /bolig_rentals/);
    assert.match(body, /bolig_rental_details/);
    assert.match(body, /bolig_mortgage_rates/);
    assert.match(body, /svoemmehal_search/);
    assert.match(body, /svoemmehal_info/);
    assert.doesNotMatch(body, /bank_|aula_|holdsport_|nemlig_|dba_my_ads|dba_messages|dba_publish_ad|dba_login/);

    const promptsRes = await fetch(`${base}/mcp`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 11, method: 'prompts/list', params: {} }),
    });
    assert.equal(promptsRes.status, 200);
    const promptsBody = await promptsRes.text();
    for (const expected of discovery.prompts) {
      assert.match(promptsBody, new RegExp(`"${expected}"`), `missing public prompt ${expected}`);
    }
    assert.doesNotMatch(promptsBody, /family_dinner_shop|budget_audit/);

    // Verify background hydration header is NOT counted, while /install.sh IS counted
    const bgRes = await fetch(`${base}/mcp`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'x-dk-mcp-bg': '1' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'elpriser_today', arguments: {} } }),
    });
    await bgRes.text();

    const statsRes = await fetch(`${base}/stats`);
    assert.equal(statsRes.status, 200);
    assert.equal(statsRes.headers.get('cache-control'), 'no-store');
    const statsJson = (await statsRes.json()) as {
      counters: { totalToolCalls: number; installScriptFetches: number };
    };
    assert.equal(statsJson.counters.installScriptFetches, 1);
    assert.equal(statsJson.counters.totalToolCalls, 0);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('health probes cover all 19 public modules with valid registered tools and StatusMonitor caches snapshots', async () => {
  const publicTools = new Set(await listPublicToolNames());
  assert.equal(publicTools.size, 37);
  const publicPrompts = await listPublicPromptNames();
  assert.equal(publicPrompts.length, 11);
  assert.equal(PUBLIC_PROBES.length, 19);
  assert.equal(PUBLIC_PROBES.filter((p) => p.tier === 'official').length, 13);
  assert.equal(PUBLIC_PROBES.filter((p) => p.tier === 'commercial').length, 6);
  assert.deepEqual(Object.keys(PUBLIC_TOOL_TO_MODULE).sort(), Array.from(publicTools).sort());
  const seenModules = new Set<string>();
  for (const p of PUBLIC_PROBES) {
    assert.ok(!seenModules.has(p.module), `duplicate probe module ${p.module}`);
    seenModules.add(p.module);
    assert.ok(publicTools.has(p.tool), `probe tool ${p.tool} is not registered on createPublicServer()`);
  }

  let calls = 0;
  const monitor = new StatusMonitor({
    intervalMs: 60_000,
    runProbe: async () => {
      calls++;
      return {
        status: 'ok',
        version: '0.1.0',
        checkedAt: '2026-12-12T01:00:00.000Z',
        durationMs: 120,
        summary: { total: 19, ok: 19, failed: 0 },
        tiers: {
          official: { total: 13, ok: 13, failed: 0 },
          commercial: { total: 6, ok: 6, failed: 0 },
        },
        modules: {
          elpriser: { module: 'elpriser', label: 'Elpriser', tier: 'official', tool: 'elpriser_today', ok: true, latencyMs: 42 },
        },
      };
    },
  });
  assert.equal(monitor.getSnapshot().status, 'pending');
  assert.equal(monitor.getSnapshot().tiers.official.total, 13);
  assert.equal(monitor.getSnapshot().tiers.commercial.total, 6);
  await Promise.all([monitor.refreshNow(), monitor.refreshNow()]);
  assert.equal(calls, 1, 'concurrent refreshNow calls should be deduplicated');
  const snap = monitor.getSnapshot();
  assert.equal(snap.status, 'ok');
  assert.equal(snap.summary.ok, 19);
  assert.equal(snap.tiers.official.ok, 13);
  assert.equal(snap.tiers.commercial.ok, 6);
  assert.equal(snap.modules.elpriser?.tier, 'official');
  assert.equal(snap.modules.elpriser?.latencyMs, 42);
});

test('PublicStatsStore only counts allowlisted public tool integers and persists safely', () => {
  const dir = mkdtempSync(join(tmpdir(), 'dk-mcp-stats-'));
  const file = join(dir, 'stats.json');
  try {
    const store = new PublicStatsStore({ statsFile: file, flushDelayMs: 0 });
    store.recordFromJsonRpcBody({
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/call',
      params: { name: 'elpriser_cheapest', arguments: { secretQuery: 'must-never-be-stored' } },
    });
    store.recordFromJsonRpcBody([
      { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'svoemmehal_search', arguments: { city: 'København' } } },
      { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'bank_balances', arguments: {} } },
      { jsonrpc: '2.0', id: 4, method: 'tools/call', params: { name: 'elpriser_today', arguments: {} } },
      { jsonrpc: '2.0', id: 5, method: 'tools/list', params: {} },
    ]);
    store.recordInstallFetch();

    const snap = store.snapshot();
    assert.equal(snap.persisted, true);
    assert.equal(snap.counters.totalToolCalls, 3);
    assert.equal(snap.counters.installScriptFetches, 1);
    assert.equal(snap.counters.byTool.bank_balances, undefined);
    assert.equal(snap.counters.byModule.elpriser, 2);
    assert.equal(snap.counters.byModule.svoemmehal, 1);
    assert.deepEqual(snap.counters.topModules[0], { module: 'elpriser', calls: 2, sharePct: 67 });

    const diskText = readFileSync(file, 'utf8');
    assert.doesNotMatch(diskText, /must-never-be-stored|København|bank_balances/);

    const reloaded = new PublicStatsStore({ statsFile: file, flushDelayMs: 0 });
    assert.equal(reloaded.snapshot().counters.totalToolCalls, 3);
    assert.equal(reloaded.snapshot().counters.installScriptFetches, 1);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('DenmarkPulseService aggregates live Danish facts with caching and graceful fallback', async () => {
  let calls = 0;
  const mockFetch = (async (url: string) => {
    calls += 1;
    if (url.includes('DayAheadPrices') && url.includes('DK2')) {
      return new Response(
        JSON.stringify({ records: [{ TimeDK: '2026-12-12T10:00:00', TimeUTC: '2026-12-12T09:00:00', DayAheadPriceDKK: 780 }] }),
        { status: 200 },
      );
    }
    if (url.includes('CO2EmisProg')) {
      return new Response(JSON.stringify({ records: [{ CO2Emission: 84.4 }] }), { status: 200 });
    }
    if (url.includes('marine-api.open-meteo.com')) {
      return new Response(JSON.stringify({ current: { sea_surface_temperature: 5.36 } }), { status: 200 });
    }
    if (url.includes('date.nager.at')) {
      return new Response(
        JSON.stringify([{ date: '2026-12-25', localName: 'Juledag', name: 'Christmas Day' }]),
        { status: 200 },
      );
    }
    if (url.includes('frankfurter.dev')) {
      return new Response(JSON.stringify({ date: '2026-12-11', rates: { DKK: 7.4582 } }), { status: 200 });
    }
    return new Response('{}', { status: 404 });
  }) as unknown as typeof fetch;

  const pulse = new DenmarkPulseService({ fetchImpl: mockFetch, ttlMs: 60_000 });
  const now = new Date('2026-12-12T09:15:00Z');
  const first = await pulse.get(now);
  assert.equal(first.elpriser?.dk2, 0.78);
  assert.equal(first.elpriser?.co2Dk2, 84);
  assert.equal(first.seaTemp?.celsius, 5.4);
  assert.equal(first.nextHoliday?.name, 'Juledag');
  assert.equal(first.nextHoliday?.daysUntil, 13);
  assert.equal(first.eurDkk, 7.4582);

  const countAfterFirst = calls;
  const second = await pulse.get(new Date('2026-12-12T09:15:30Z'));
  assert.equal(calls, countAfterFirst, 'pulse result should be served from cache');
  assert.equal(second.eurDkk, 7.4582);
});

test('compareSemver orders versions accurately', () => {
  assert.equal(compareSemver('0.1.0', '0.1.0'), 0);
  assert.ok(compareSemver('0.2.0', '0.1.9') > 0);
  assert.ok(compareSemver('1.0.0', '0.9.9') > 0);
  assert.ok(compareSemver('0.1.0', '0.1.1') < 0);
});

test('landing page renders server-side live snapshot for crawlers and link previews in EN and DA', async () => {
  const mockFetch = (async (url: string) => {
    if (url.includes('DayAheadPrices') && url.includes('DK2')) {
      return new Response(
        JSON.stringify({
          records: [
            { TimeDK: '2026-12-12T10:00:00', TimeUTC: '2026-12-12T09:00:00', DayAheadPriceDKK: 900 },
            { TimeDK: '2026-12-12T11:00:00', TimeUTC: '2026-12-12T10:00:00', DayAheadPriceDKK: 600 },
            { TimeDK: '2026-12-12T12:00:00', TimeUTC: '2026-12-12T11:00:00', DayAheadPriceDKK: 700 },
          ],
        }),
        { status: 200 },
      );
    }
    if (url.includes('CO2EmisProg')) {
      return new Response(JSON.stringify({ records: [{ CO2Emission: 72 }] }), { status: 200 });
    }
    if (url.includes('marine-api.open-meteo.com')) {
      return new Response(JSON.stringify({ current: { sea_surface_temperature: 5.4, wave_height: 0.3 } }), { status: 200 });
    }
    if (url.includes('api.open-meteo.com/v1/forecast')) {
      return new Response(JSON.stringify({ current: { temperature_2m: 4.2, wind_speed_10m: 5.1 } }), { status: 200 });
    }
    if (url.includes('date.nager.at')) {
      return new Response(JSON.stringify([{ date: '2026-12-25', localName: 'Juledag', name: 'Christmas Day' }]), { status: 200 });
    }
    if (url.includes('frankfurter.dev')) {
      return new Response(JSON.stringify({ date: '2026-12-12', rates: { DKK: 7.458 } }), { status: 200 });
    }
    return new Response('{}', { status: 404 });
  }) as unknown as typeof fetch;

  const pulse = new DenmarkPulseService({ fetchImpl: mockFetch, ttlMs: 60_000 });
  const server = createPublicHttpApp({ rateLimitPerMin: 30, statsFile: null, pulse });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const { port } = server.address() as AddressInfo;
  try {
    const enRes = await fetch(`http://127.0.0.1:${port}/`, { headers: { accept: 'text/html' } });
    assert.equal(enRes.status, 200);
    const enHtml = await enRes.text();
    assert.match(enHtml, /id="hzPowerVal">0,65 kr\/kWh</);
    assert.match(enHtml, /id="hzWeatherVal">4,2°C</);
    assert.match(enHtml, /id="hzSeaVal">5,4°C</);
    assert.match(enHtml, /Cheapest 2-hour window in DK2/);
    assert.match(enHtml, /property="og:description" content="Power DK2: 0,65 kr\/kWh/);
    assert.doesNotMatch(enHtml, /id="demoOut"[^>]*>Fetching…/);
    const enScript = enHtml.match(/<script>([\s\S]*?)<\/script>/)?.[1];
    assert.ok(enScript);
    new Function(enScript);

    const daRes = await fetch(`http://127.0.0.1:${port}/`, {
      headers: { accept: 'text/html', 'accept-language': 'da-DK,da;q=0.9' },
    });
    const daHtml = await daRes.text();
    assert.match(daHtml, /Billigste 2-timers vindue i DK2/);
    assert.match(daHtml, /property="og:description" content="Strøm DK2: 0,65 kr\/kWh/);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('DstClient expands Danish/English synonyms and resolves (-N) relative periods before querying StatBank', async () => {
  let postedBody: { table?: string; variables?: { code: string; values: string[] }[] } | undefined;
  const mockFetch = (async (url: string, init?: RequestInit) => {
    if (url.includes('/v1/tables')) {
      return new Response(
        JSON.stringify([
          { id: 'EJ5', text: 'Prisindeks for ejendomssalg', latestPeriod: '2026K2', variables: ['EJENDOMSKATE', 'TAL', 'Tid'] },
          { id: 'PRIS111', text: 'Forbrugerprisindeks', latestPeriod: '2026M11', variables: ['VAREGR', 'ENHED', 'Tid'] },
          { id: 'FOLK1A', text: 'Folketal den 1. i kvartalet', latestPeriod: '2026K4', variables: ['OMRÅDE', 'Tid'] },
        ]),
        { status: 200 },
      );
    }
    if (url.includes('/v1/tableinfo/EJ5')) {
      return new Response(
        JSON.stringify({
          id: 'EJ5',
          text: 'Prisindeks for ejendomssalg',
          variables: [
            { id: 'EJENDOMSKATE', text: 'Ejendomskategori', values: [{ id: '0111', text: 'Enfamiliehuse' }] },
            {
              id: 'Tid',
              text: 'Tid',
              values: [
                { id: '2025K1', text: '2025K1' },
                { id: '2025K2', text: '2025K2' },
                { id: '2025K3', text: '2025K3' },
                { id: '2025K4', text: '2025K4' },
                { id: '2026K1', text: '2026K1' },
                { id: '2026K2', text: '2026K2' },
              ],
            },
          ],
        }),
        { status: 200 },
      );
    }
    if (url.includes('/v1/data')) {
      postedBody = JSON.parse(String(init?.body ?? '{}'));
      return new Response('EJENDOMSKATE;TID;INDHOLD\nEnfamiliehuse;2026K2;142,1\n', { status: 200 });
    }
    return new Response('{}', { status: 404 });
  }) as unknown as typeof fetch;

  const dst = new DstClient(mockFetch);
  const boligHits = await dst.searchTables('boligpriser');
  assert.equal(boligHits[0]?.id, 'EJ5');
  const enHits = await dst.searchTables('house prices');
  assert.equal(enHits[0]?.id, 'EJ5');
  const inflHits = await dst.searchTables('inflation');
  assert.equal(inflHits[0]?.id, 'PRIS111');

  const res = await dst.queryData('EJ5', [
    { code: 'EJENDOMSKATE', values: ['0111'] },
    { code: 'tid', values: ['(-4)'] },
  ]);
  assert.equal(res.rows.length, 1);
  assert.deepEqual(postedBody?.variables?.[1], {
    code: 'Tid',
    values: ['2025K3', '2025K4', '2026K1', '2026K2'],
  });
});

test('LoveClient joins multi-word queries with AND and falls back cleanly on zero hits', async () => {
  assert.equal(buildRetsinfoQuery('asbest bygninger'), 'asbest AND bygninger');
  assert.equal(buildRetsinfoQuery('lejeloven'), 'lejeloven');
  assert.equal(buildRetsinfoQuery('asbest OR bly'), 'asbest OR bly');

  const seenUrls: string[] = [];
  const mockFetch = (async (url: string) => {
    seenUrls.push(url);
    const t = new URL(url).searchParams.get('t');
    if (t === 'meget AND sjældent') {
      return new Response(JSON.stringify({ resultCount: 0, documents: [] }), { status: 200 });
    }
    return new Response(
      JSON.stringify({
        resultCount: 1,
        documents: [{ id: 1, shortName: 'BEK nr 1', title: 'Test', retsinfoLink: '/eli/lta/2026/1', isHistoryFlag: false }],
      }),
      { status: 200 },
    );
  }) as unknown as typeof fetch;

  const love = new LoveClient(mockFetch);
  const hit = await love.search('meget sjældent', false, 5);
  assert.equal(hit.documents.length, 1);
  assert.equal(seenUrls.length, 2);
  assert.equal(new URL(seenUrls[0]!).searchParams.get('t'), 'meget AND sjældent');
  assert.equal(new URL(seenUrls[1]!).searchParams.get('t'), 'meget sjældent');
});

test('BoligClient parses postcode rental medians and fetches live mortgage rates with monthly payment estimator', async () => {
  const rentalHtml = `<html><head>
    <script type="application/ld+json">{"@type":"Place","name":"Østerbro","subjectOf":{"@type":"Dataset","dateModified":"2026-12-12","variableMeasured":[
      {"name":"Available listings","value":156},
      {"name":"Median rent, apartment","value":17950},
      {"name":"Median size, apartment","value":85},
      {"name":"Median monthly rent per square meter","value":219},
      {"name":"Change in rent per square meter, past year","value":-0.5},
      {"name":"Median days from listing to rented","value":11},
      {"name":"Demand index, contacts per listing (country = 100)","value":307}
    ]}}</script>
    <script type="application/ld+json">{"@type":"CollectionPage","description":"156 ledige på Østerbro","mainEntity":{"numberOfItems":156,"itemListElement":[{"name":"3-vær. Østerbro","url":"https://www.lejebolig.dk/lejebolig/1/test"}]}}</script>
  </head></html>`;

  let mortgageCalls = 0;
  const mockFetch = (async (url: string) => {
    if (url.includes('lejebolig.dk/lejeboliger/2100')) {
      return new Response(rentalHtml, { status: 200 });
    }
    if (url.includes('get-bond-products-and-prices') && url.includes('FIXED_RATE_COUPON_BOND')) {
      mortgageCalls++;
      return new Response(
        JSON.stringify({
          bondProductsAndPrices: [
            {
              isinCode: 'DK0009552994',
              interestRateInformation: { interestRate: { percentage: 4 } },
              characteristics: { loanTenorPeriod: 'P30Y', loanTypeDisplayName: '4% 2059 med afdrag', maturityDate: '2059-10-01' },
              disbursementPriceInformation: {
                offerPrice: { value: 96.48 },
                spotPrice: { value: 96.19 },
                yieldToMaturity: { percentage: 4.39 },
              },
            },
          ],
        }),
        { status: 200 },
      );
    }
    if (url.includes('get-bond-products-and-prices') && url.includes('FLOATING_RATE_COUPON_BOND')) {
      mortgageCalls++;
      return new Response(
        JSON.stringify({
          bondProductsAndPrices: [
            {
              isinCode: 'DK0009555823',
              interestRateInformation: { interestRate: { percentage: 2.51 } },
              characteristics: { loanTenorPeriod: 'P30Y', loanTypeDisplayName: 'Aktuel rente 2,51%, refinansiering 01-01-2030' },
              disbursementPriceInformation: { offerPrice: { value: 99.9 }, yieldToMaturity: { percentage: 2.63 } },
            },
          ],
        }),
        { status: 200 },
      );
    }
    if (url.includes('get-loan-products-and-prices')) {
      mortgageCalls++;
      return new Response(
        JSON.stringify({
          loanProductsAndPrices: [
            { loanTenorPeriod: 'P30Y', loanTypeDisplayName: 'F3 med afdrag', cashInterestRate: { percentage: 3.2 } },
            { loanTenorPeriod: 'P30Y', loanTypeDisplayName: 'F5 med afdrag', cashInterestRate: { percentage: 3.32 } },
          ],
        }),
        { status: 200 },
      );
    }
    return new Response('{}', { status: 404 });
  }) as unknown as typeof fetch;

  const parsedStats = parseRentalMarketStats([
    { '@type': 'Place', name: 'Østerbro', subjectOf: { variableMeasured: [{ name: 'Median monthly rent per square meter', value: 219 }] } },
  ]);
  assert.equal(parsedStats?.medianRentPerSqmDkk, 219);

  const bolig = new BoligClient(mockFetch);
  const rentals = await bolig.searchRentals({ zipCode: '2100', limit: 5 });
  assert.equal(rentals.city, 'Østerbro');
  assert.equal(rentals.zipCode, '2100');
  assert.equal(rentals.marketStats?.medianRentApartmentDkk, 17950);
  assert.equal(rentals.marketStats?.medianRentPerSqmDkk, 219);
  assert.equal(rentals.marketStats?.demandIndex, 307);

  const rates1 = await bolig.getMortgageRates();
  assert.equal(rates1.fixed[0]?.couponPct, 4);
  assert.equal(rates1.fixed[0]?.offerPrice, 96.48);
  assert.equal(rates1.floating[0]?.couponPct, 2.51);
  assert.equal(rates1.adjustable.length, 2);
  const callsAfterFirst = mortgageCalls;
  await bolig.getMortgageRates();
  assert.equal(mortgageCalls, callsAfterFirst, 'mortgage rates should be served from 15-min cache');

  const est = estimateMortgageMonthly({
    label: 'Fast 4%',
    loanAmountDkk: 3_200_000,
    nominalRatePct: 4,
    offerPrice: 96.48,
    tenorYears: 30,
    monthlyExpenseDkk: 3500,
  });
  assert.ok(est.principalDkk > 3_300_000, 'kurs < 100 increases bond principal');
  assert.ok(est.grossMonthlyDkk > est.netMonthlyDkk, 'tax deduction reduces net monthly payment');
  assert.equal(est.totalWithExpenseNetDkk, est.netMonthlyDkk + 3500);
});

test('all 14 portable SKILL.md files exist with valid YAML frontmatter', () => {
  const slugs = [
    'boligtjek',
    'biltjek',
    'virksomhedstjek',
    'lejertjek',
    'indkoebstjek',
    'elplan',
    'weekend-dk',
    'brugtfund',
    'morgenbrief',
    'lovtjek',
    'madplan-indkoeb',
    'oekonomitjek',
    'dk-ugeplan',
    'dk-tjek',
  ];
  for (const slug of slugs) {
    const skillPath = join(process.cwd(), 'skills', slug, 'SKILL.md');
    assert.ok(existsSync(skillPath), `missing skill file ${skillPath}`);
    const content = readFileSync(skillPath, 'utf8');
    assert.match(content, /^---\n[\s\S]*?\bname:\s*\S+[\s\S]*?\bdescription:\s*.+[\s\S]*?\n---/, `invalid frontmatter in ${slug}`);
    assert.doesNotMatch(content, /\brealkredit_rates\b|\brealkredit_monthly_cost\b|\bnemlig_add_to_basket\b/, `stale tool name in ${slug}`);
  }
});

test('web agent discovery endpoints, Markdown negotiation, Agent Skills SHA-256 digests, and server.json stay spec-valid', async () => {
  assert.equal(prefersMarkdown('text/markdown'), true);
  assert.equal(prefersMarkdown('text/markdown, text/html;q=0.9'), true);
  assert.equal(prefersMarkdown('text/markdown, text/html'), true);
  assert.equal(prefersMarkdown('text/html, application/xhtml+xml, */*;q=0.8'), false);
  assert.equal(prefersMarkdown('application/json'), false);
  assert.equal(prefersJson('application/json'), true);
  assert.equal(prefersJson('application/json, text/html;q=0.5'), true);
  assert.equal(prefersJson('text/html, application/xhtml+xml, */*;q=0.8'), false);
  assert.equal(prefersJson('*/*'), false);
  assert.equal(prefersJson(undefined), false);

  const server = createPublicHttpApp({ rateLimitPerMin: 60, statsFile: null, pulse: false });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const { port } = server.address() as AddressInfo;
  const base = `http://127.0.0.1:${port}`;
  try {
    // robots.txt & sitemap.xml
    const robotsRes = await fetch(`${base}/robots.txt`);
    assert.equal(robotsRes.status, 200);
    assert.match(robotsRes.headers.get('content-signal') ?? '', /ai-input=yes/);
    const robots = await robotsRes.text();
    assert.match(robots, /User-agent: \*/);
    assert.match(robots, /Allow: \//);
    assert.match(robots, /Content-Signal: search=yes, ai-input=yes, ai-train=yes/);
    assert.match(robots, /Sitemap: https:\/\/dkmcp\.dk\/sitemap\.xml/);

    const sitemapRes = await fetch(`${base}/sitemap.xml`);
    assert.equal(sitemapRes.status, 200);
    assert.match(sitemapRes.headers.get('content-type') ?? '', /application\/xml/);
    const sitemap = await sitemapRes.text();
    assert.match(sitemap, /xmlns:xhtml="http:\/\/www\.w3\.org\/1999\/xhtml"/);
    assert.match(sitemap, /<xhtml:link rel="alternate" hreflang="da" href="https:\/\/dkmcp\.dk\/\?lang=da" \/>/);
    assert.match(sitemap, /<loc>https:\/\/dkmcp\.dk\/<\/loc>/);
    assert.match(sitemap, /<loc>https:\/\/dkmcp\.dk\/llms\.txt<\/loc>/);
    assert.match(sitemap, /<loc>https:\/\/dkmcp\.dk\/\.well-known\/agent-skills\/dk-tjek\/SKILL\.md<\/loc>/);

    // AI Catalog & ARD alias
    for (const path of ['/.well-known/ai-catalog.json', '/.well-known/ard.json']) {
      const catRes = await fetch(`${base}${path}`);
      assert.equal(catRes.status, 200);
      const cat = (await catRes.json()) as { host: { name: string }; entries: { type: string; url: string }[] };
      assert.equal(cat.host.name, 'DK-MCP');
      assert.ok(cat.entries.some((e) => e.url === 'https://dkmcp.dk/mcp/server-card'));
      assert.ok(cat.entries.some((e) => e.url === 'https://dkmcp.dk/.well-known/agent-skills/index.json'));
      assert.ok(cat.entries.some((e) => e.url === 'https://dkmcp.dk/.well-known/api-catalog'));
    }

    // RFC 9727 API Catalog
    const apiCatRes = await fetch(`${base}/.well-known/api-catalog`);
    assert.equal(apiCatRes.status, 200);
    assert.match(apiCatRes.headers.get('content-type') ?? '', /application\/linkset\+json/);
    const apiCat = (await apiCatRes.json()) as { linkset: { anchor: string }[] };
    assert.ok(apiCat.linkset.some((l) => l.anchor === 'https://dkmcp.dk/mcp'));

    // Agent Skills Discovery Index + byte-exact SHA-256 verification + traversal block
    const skillsIdxRes = await fetch(`${base}/.well-known/agent-skills/index.json`);
    assert.equal(skillsIdxRes.status, 200);
    const skillsIdx = (await skillsIdxRes.json()) as {
      skills: { name: string; type: string; url: string; digest: string; description: string }[];
    };
    assert.equal(skillsIdx.skills.length, 14, 'should publish all 14 bundled skills');
    for (const s of skillsIdx.skills) {
      assert.equal(s.type, 'skill-md');
      assert.match(s.url, /^https:\/\/dkmcp\.dk\/\.well-known\/agent-skills\/[a-z0-9-]+\/SKILL\.md$/);
      const skillPath = new URL(s.url).pathname;
      const skillRes = await fetch(`${base}${skillPath}`);
      assert.equal(skillRes.status, 200);
      const bytes = Buffer.from(await skillRes.arrayBuffer());
      const actualDigest = `sha256:${createHash('sha256').update(bytes).digest('hex')}`;
      assert.equal(actualDigest, s.digest, `SHA-256 digest mismatch for ${s.name}`);
      const aliasSkillRes = await fetch(`${base}/skills/${s.name}/SKILL.md`);
      assert.equal(aliasSkillRes.status, 200);
      assert.deepEqual(Buffer.from(await aliasSkillRes.arrayBuffer()), bytes);
    }
    const badSkillRes = await fetch(`${base}/.well-known/agent-skills/../package.json/SKILL.md`);
    assert.equal(badSkillRes.status, 404);

    // llms.txt, llms-full.txt, /index.md, and Accept: text/markdown content negotiation
    const llmsRes = await fetch(`${base}/llms.txt`);
    assert.equal(llmsRes.status, 200);
    assert.match(llmsRes.headers.get('content-type') ?? '', /text\/markdown/);
    assert.ok(Number(llmsRes.headers.get('x-markdown-tokens')) > 100);
    const llmsText = await llmsRes.text();
    assert.match(llmsText, /https:\/\/dkmcp\.dk\/mcp/);
    assert.match(llmsText, /agent-skills\/index\.json/);

    const llmsFullRes = await fetch(`${base}/llms-full.txt`);
    assert.equal(llmsFullRes.status, 200);
    const llmsFullText = await llmsFullRes.text();
    assert.match(llmsFullText, /All Public Tools \(37 tools/);
    assert.match(llmsFullText, /`elpriser_today`/);
    assert.match(llmsFullText, /`bolig_mortgage_rates`/);

    const mdRootRes = await fetch(`${base}/`, { headers: { accept: 'text/markdown, text/html;q=0.9' } });
    assert.equal(mdRootRes.status, 200);
    assert.match(mdRootRes.headers.get('content-type') ?? '', /text\/markdown/);
    assert.equal(mdRootRes.headers.get('vary'), 'Accept, Accept-Language');
    assert.match(mdRootRes.headers.get('link') ?? '', /rel="api-catalog"/);
    assert.ok(Number(mdRootRes.headers.get('x-markdown-tokens')) > 100);
    assert.match(await mdRootRes.text(), /^---\ntitle: DK-MCP/);

    const indexMdRes = await fetch(`${base}/index.md`);
    assert.equal(indexMdRes.status, 200);
    assert.match(indexMdRes.headers.get('content-type') ?? '', /text\/markdown/);

    // HEAD requests work cleanly and HEAD /install.sh does not inflate install counters
    const headRoot = await fetch(`${base}/`, { method: 'HEAD', headers: { accept: 'text/markdown' } });
    assert.equal(headRoot.status, 200);
    assert.equal(await headRoot.text(), '');
    const headCard = await fetch(`${base}/mcp/server-card`, { method: 'HEAD' });
    assert.equal(headCard.status, 200);
    const headInstall = await fetch(`${base}/install.sh`, { method: 'HEAD' });
    assert.equal(headInstall.status, 200);
    const statsAfterHead = (await (await fetch(`${base}/stats`)).json()) as {
      counters: { installScriptFetches: number };
    };
    assert.equal(statsAfterHead.counters.installScriptFetches, 0);

    // Root server.json & package.json stay aligned for Official MCP Registry publishing
    const serverJson = JSON.parse(readFileSync(join(process.cwd(), 'server.json'), 'utf8')) as {
      name: string;
      title: string;
      description: string;
      version: string;
      websiteUrl: string;
      remotes: { type: string; url: string }[];
    };
    const pkgJson = JSON.parse(readFileSync(join(process.cwd(), 'package.json'), 'utf8')) as {
      version: string;
      mcpName: string;
      homepage: string;
    };
    assert.equal(serverJson.name, pkgJson.mcpName);
    assert.equal(serverJson.title, 'DK-MCP');
    assert.equal(serverJson.version, pkgJson.version);
    assert.equal(serverJson.websiteUrl, 'https://dkmcp.dk');
    assert.equal(pkgJson.homepage, 'https://dkmcp.dk');
    assert.equal(serverJson.remotes[0]?.url, 'https://dkmcp.dk/mcp');
    assert.ok(serverJson.description.length <= 100, `server.json description must be <= 100 chars (got ${serverJson.description.length})`);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('public HTTP server enforces security headers, SHA-256 CSP, HEAD, proxy-safe rate limits, batch/content-type guards, and shared client caching', async () => {
  // Proxy-safe client IP extraction ignores spoofed leftmost X-Forwarded-For entries
  const fakeReq = (remoteAddress: string, xff?: string) =>
    ({
      socket: { remoteAddress },
      headers: xff ? { 'x-forwarded-for': xff } : {},
    }) as unknown as import('node:http').IncomingMessage;
  assert.equal(extractClientIp(fakeReq('172.18.0.2', '9.9.9.9, 203.0.113.42')), '203.0.113.42');
  assert.equal(extractClientIp(fakeReq('198.51.100.7', '9.9.9.9, 203.0.113.42')), '198.51.100.7');
  assert.equal(extractClientIp(fakeReq('127.0.0.1', '9.9.9.9, 203.0.113.42'), 0), '127.0.0.1');

  // Bounded RateLimiter evicts old keys and charges batch cost
  const rl = new RateLimiter(3, 60_000, 2);
  assert.equal(rl.check('1.1.1.1', 1000, 2).allowed, true);
  assert.equal(rl.check('1.1.1.1', 1001, 2).allowed, false);
  assert.equal(rl.check('2.2.2.2', 1002, 1).allowed, true);
  assert.equal(rl.check('3.3.3.3', 1003, 1).allowed, true); // triggers eviction of 1.1.1.1

  let elpriserFetches = 0;
  const mockElpriser = new ElpriserClient((async () => {
    elpriserFetches++;
    return new Response(
      JSON.stringify({
        records: [{ TimeDK: '2026-12-12T10:00:00', TimeUTC: '2026-12-12T09:00:00', DayAheadPriceDKK: 750 }],
      }),
      { status: 200 },
    );
  }) as unknown as typeof fetch);

  const server = createPublicHttpApp({
    rateLimitPerMin: 2,
    statsFile: null,
    pulse: false,
    elpriser: mockElpriser,
    allowedHosts: ['127.0.0.1', 'localhost'],
    allowedOrigins: ['https://dkmcp.dk'],
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const { port } = server.address() as AddressInfo;
  const base = `http://127.0.0.1:${port}`;
  try {
    // HTML landing page has strict SHA-256 CSP, security headers, HSTS over forwarded HTTPS, and zero inline onclick handlers
    const htmlRes = await fetch(`${base}/`, {
      headers: { accept: 'text/html', 'x-forwarded-proto': 'https' },
    });
    assert.equal(htmlRes.status, 200);
    assert.equal(htmlRes.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(htmlRes.headers.get('x-frame-options'), 'DENY');
    assert.equal(htmlRes.headers.get('cross-origin-opener-policy'), 'same-origin');
    assert.match(htmlRes.headers.get('strict-transport-security') ?? '', /max-age=31536000/);
    const htmlText = await htmlRes.text();
    assert.doesNotMatch(htmlText, /\sonclick="/i, 'landing HTML must not contain inline onclick attributes');
    const scriptBody = htmlText.match(/<script>([\s\S]*?)<\/script>/)?.[1];
    assert.ok(scriptBody, 'expected inline script');
    const expectedHash = sha256CspHash(scriptBody);
    const csp = htmlRes.headers.get('content-security-policy') ?? '';
    assert.ok(csp.includes(`script-src ${expectedHash}`), `CSP script-src hash mismatch: ${csp}`);
    assert.doesNotMatch(csp, /script-src[^;]*unsafe-inline/);
    assert.doesNotMatch(csp, /fonts\.googleapis\.com|fonts\.gstatic\.com/);

    // HEAD requests work for monitoring & link checkers without incrementing install fetches
    const headHealth = await fetch(`${base}/health`, { method: 'HEAD' });
    assert.equal(headHealth.status, 200);
    assert.equal(await headHealth.text(), '');
    const headInstall = await fetch(`${base}/install.sh`, { method: 'HEAD' });
    assert.equal(headInstall.status, 200);
    const statsAfterHead = (await (await fetch(`${base}/stats?pulse=0`)).json()) as { counters: { installScriptFetches: number } };
    assert.equal(statsAfterHead.counters.installScriptFetches, 0);

    // Non-JSON Content-Type rejected with 415 (blocks cross-site text/plain simple POSTs)
    const textPost = await fetch(`${base}/mcp`, {
      method: 'POST',
      headers: { 'content-type': 'text/plain', accept: 'application/json, text/event-stream' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }),
    });
    assert.equal(textPost.status, 415);

    // Disallowed Origin rejected with 403
    const badOrigin = await fetch(`${base}/mcp`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        origin: 'https://evil.example',
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }),
    });
    assert.equal(badOrigin.status, 403);

    // Oversized JSON-RPC batch (>10) rejected with 400
    const giantBatch = Array.from({ length: 11 }, (_, i) => ({
      jsonrpc: '2.0',
      id: i + 1,
      method: 'tools/list',
      params: {},
    }));
    const batchRes = await fetch(`${base}/mcp`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
      body: JSON.stringify(giantBatch),
    });
    assert.equal(batchRes.status, 400);

    // Two valid tool calls reuse the shared ElpriserClient cache, and spoofed leftmost XFF cannot bypass the 2/min rate limit
    const call1 = await fetch(`${base}/mcp`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        'x-forwarded-for': '1.1.1.1, 203.0.113.99',
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'elpriser_today', arguments: { area: 'DK2' } } }),
    });
    assert.equal(call1.status, 200);
    assert.equal(call1.headers.get('ratelimit-limit'), '2');
    assert.equal(call1.headers.get('ratelimit-remaining'), '1');
    await call1.text();

    const call2 = await fetch(`${base}/mcp`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        'x-forwarded-for': '2.2.2.2, 203.0.113.99',
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'elpriser_today', arguments: { area: 'DK2' } } }),
    });
    assert.equal(call2.status, 200);
    await call2.text();
    assert.equal(elpriserFetches, 1, 'shared ElpriserClient should serve second HTTP request from cache');

    const call3 = await fetch(`${base}/mcp`, {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
        'x-forwarded-for': '3.3.3.3, 203.0.113.99',
      },
      body: JSON.stringify({ jsonrpc: '2.0', id: 3, method: 'tools/list', params: {} }),
    });
    assert.equal(call3.status, 429, 'spoofed leftmost X-Forwarded-For must not bypass rate limiter');
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('local setup UI blocks DNS rebinding, CSRF, OAuth state bypass, and reflected XSS', async () => {
  const server = createLocalSetupApp(0);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const { port } = server.address() as AddressInfo;
  const base = `http://127.0.0.1:${port}`;
  try {
    // HTML has strict SHA-256 CSP and zero inline onclick handlers
    const uiRes = await fetch(`${base}/`);
    assert.equal(uiRes.status, 200);
    assert.equal(uiRes.headers.get('x-frame-options'), 'DENY');
    const html = await uiRes.text();
    assert.doesNotMatch(html, /\sonclick="/i);
    const scriptBody = html.match(/<script>([\s\S]*?)<\/script>/)?.[1];
    assert.ok(scriptBody);
    const csp = uiRes.headers.get('content-security-policy') ?? '';
    assert.ok(csp.includes(`script-src ${sha256CspHash(scriptBody)}`));

    // Missing CSRF token on POST is rejected with 403
    const noCsrf = await fetch(`${base}/api/setup/desktop`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ services: ['elpriser'], writeEnabled: true }),
    });
    assert.equal(noCsrf.status, 403);

    // Cross-site text/plain simple POST is rejected with 415
    const simplePost = await fetch(`${base}/api/setup/desktop`, {
      method: 'POST',
      headers: { 'content-type': 'text/plain', origin: 'https://evil.example' },
      body: JSON.stringify({ services: ['elpriser'], writeEnabled: true }),
    });
    assert.equal(simplePost.status, 415);

    // Forged OAuth callback state is rejected with 400 (cannot inject unauthorized bank session)
    const forgedState = await fetch(`${base}/callback/enablebanking?code=fake&state=not-issued-here`);
    assert.equal(forgedState.status, 400);
    assert.match(await forgedState.text(), /Invalid or expired bank authorization state/);

    // Reflected XSS payload in OAuth error parameter is HTML-escaped
    const xssRes = await fetch(`${base}/callback/enablebanking?error=${encodeURIComponent('<script>alert(1)</script>')}`);
    assert.equal(xssRes.status, 400);
    const xssHtml = await xssRes.text();
    assert.doesNotMatch(xssHtml, /<script>alert\(1\)<\/script>/);
    assert.match(xssHtml, /&lt;script&gt;alert\(1\)&lt;\/script&gt;/);

    // DNS rebinding with non-loopback Host header is rejected with 403
    const rebindRes = await new Promise<{ statusCode: number }>((resolve, reject) => {
      import('node:http').then(({ request }) => {
        const req = request(
          { hostname: '127.0.0.1', port, path: '/api/status', method: 'GET', headers: { Host: `attacker.example:${port}` } },
          (res) => {
            res.resume();
            resolve({ statusCode: res.statusCode ?? 0 });
          },
        );
        req.on('error', reject);
        req.end();
      });
    });
    assert.equal(rebindRes.statusCode, 403);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('upstream clients block SSRF host confusion, path traversal, cross-host redirects, and script breakouts', async () => {
  // safeJsonForScript neutralizes </script> and <!--
  const encoded = safeJsonForScript({ msg: '</script><!-- x' });
  assert.doesNotMatch(encoded, /<\/script>|<!--/);
  assert.deepEqual(JSON.parse(encoded), { msg: '</script><!-- x' });

  const redirectToMetadata = (async () =>
    new Response(null, { status: 302, headers: { location: 'https://169.254.169.254/latest/meta-data' } })) as unknown as typeof fetch;

  const bolig = new BoligClient(redirectToMetadata);
  await assert.rejects(() => bolig.getRentalDetail('https://www.lejebolig.dk@evil.example/lejebolig/1'), /Expected a Lejebolig\.dk/);
  await assert.rejects(() => bolig.getRentalDetail('https://www.lejebolig.dk/lejebolig/../../admin'), /Expected a Lejebolig\.dk/);
  await assert.rejects(() => bolig.getRentalDetail('https://www.lejebolig.dk/lejebolig/1/test'), /Refusing to fetch non-Lejebolig\.dk host/);

  const love = new LoveClient(redirectToMetadata);
  await assert.rejects(() => love.fetchXml('/eli/../../etc/passwd'), /Expected an ELI link/);
  await assert.rejects(() => love.fetchXml('/eli/lta/2026/1'), /Refusing to fetch non-Retsinformation host/);

  const gg = new GulogGratisClient(redirectToMetadata);
  await assert.rejects(() => gg.getListing('https://www.guloggratis.dk/annonce/123'), /Refusing to fetch non-GulogGratis host/);

  const dba = new DbaHttp({ fetchImpl: redirectToMetadata, minGapMs: 0 });
  await assert.rejects(() => dba.getText('https://user:pass@www.dba.dk/recommerce/forsale/item/1'), /Refusing to fetch a non-DBA address/);
  await assert.rejects(() => dba.getText('https://www.dba.dk/recommerce/forsale/item/1'), /Refusing to fetch a non-DBA address/);
});

async function callSingleTool(
  register: (server: McpServer) => void,
  name: string,
  args: Record<string, unknown> = {},
): Promise<string> {
  const server = new McpServer({ name: 'test-dk', version: '0.0.0' });
  register(server);
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await server.connect(serverTransport);
  const client = new Client({ name: 'test-client', version: '0.0.0' });
  await client.connect(clientTransport);
  try {
    const res = await client.callTool({ name, arguments: args });
    const content = (res.content ?? []) as { type: string; text?: string }[];
    return content.map((c) => c.text ?? '').join('\n');
  } finally {
    await client.close();
    await server.close();
  }
}

test('FolketingetClient searches bills and politicians with OData quote escaping', async () => {
  const urls: string[] = [];
  const mockFetch = (async (input: string | URL) => {
    const url = String(input);
    urls.push(url);
    if (url.includes('/Sag?')) {
      return new Response(
        JSON.stringify({ value: [{ id: 1, nummer: 'L 42', titel: 'Forslag til klimalov', opdateringsdato: '2026-10-01' }] }),
        { status: 200 },
      );
    }
    if (url.includes('/Akt%C3%B8r?')) {
      return new Response(JSON.stringify({ value: [{ id: 7, navn: 'Mette Frederiksen' }] }), { status: 200 });
    }
    return new Response('err', { status: 500 });
  }) as unknown as typeof fetch;

  const ft = new FolketingetClient(mockFetch);
  const cases = await ft.searchCases("borger's klima", 5);
  assert.equal(cases.length, 1);
  assert.equal(cases[0]?.nummer, 'L 42');
  assert.match(urls[0]!, /borger''s%20klima/);

  const actors = await ft.searchPoliticians('Mette', 3);
  assert.equal(actors.length, 1);
  assert.equal(actors[0]?.navn, 'Mette Frederiksen');
});

test('GulogGratisClient parses JSON-LD listings, filters price, caches, and blocks non-GG hosts', async () => {
  const searchHtml = `<html><head><script type="application/ld+json">${JSON.stringify({
    '@type': 'ItemList',
    itemListElement: [
      {
        item: {
          name: ' Christiania ladcykel ',
          url: 'https://www.guloggratis.dk/annonce/123',
          itemCondition: 'https://schema.org/UsedCondition',
          offers: { price: '8500', priceCurrency: 'DKK' },
        },
      },
      {
        item: {
          name: 'Billig cykel',
          url: 'https://www.guloggratis.dk/annonce/456',
          itemCondition: 'https://schema.org/NewCondition',
          offers: { price: 1200, priceCurrency: 'DKK' },
        },
      },
    ],
  })}</script></head></html>`;

  const detailHtml = `<html><head><script type="application/ld+json">${JSON.stringify({
    '@type': 'Product',
    name: 'Christiania ladcykel',
    url: 'https://www.guloggratis.dk/annonce/123',
    description: 'Velholdt med elmotor',
    itemCondition: 'https://schema.org/UsedCondition',
    offers: {
      price: 8500,
      priceCurrency: 'DKK',
      availableAtOrFrom: { address: { postalCode: '2100', addressLocality: 'København Ø' } },
    },
  })}</script></head></html>`;

  const parsed = parseGgSearchHtml(searchHtml);
  assert.equal(parsed.length, 2);
  assert.equal(parsed[0]?.condition, 'Brugt');
  assert.equal(parsed[1]?.condition, 'Ny');

  const detail = parseGgListingHtml(detailHtml, 'https://www.guloggratis.dk/annonce/123');
  assert.equal(detail.location, '2100 København Ø');
  assert.equal(detail.description, 'Velholdt med elmotor');

  let fetchCalls = 0;
  const mockFetch = (async (input: string | URL) => {
    fetchCalls++;
    const u = String(input);
    if (u.includes('/kategori/q-')) return new Response(searchHtml, { status: 200 });
    return new Response(detailHtml, { status: 200 });
  }) as unknown as typeof fetch;

  const gg = new GulogGratisClient(mockFetch);
  const filtered = await gg.search('ladcykel', { minPrice: 2000, maxPrice: 10000 });
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0]?.price, 8500);
  await gg.search('ladcykel'); // served from cache
  assert.equal(fetchCalls, 1);

  await assert.rejects(() => gg.getListing('https://evil.example.com/annonce/1'), /Refusing to fetch non-GulogGratis host/);
});

test('KalenderClient and dk_holidays compute ISO weeks and cache Danish holidays', async () => {
  assert.deepEqual(isoWeekNumber(new Date(Date.UTC(2026, 0, 1))), { year: 2026, week: 1 });
  assert.deepEqual(isoWeekNumber(new Date(Date.UTC(2026, 11, 24))), { year: 2026, week: 52 });

  let calls = 0;
  const mockFetch = (async () => {
    calls++;
    return new Response(
      JSON.stringify([
        { date: '2026-01-01', localName: 'Nytårsdag', name: "New Year's Day" },
        { date: '2026-12-25', localName: 'Juledag', name: 'Christmas Day' },
      ]),
      { status: 200 },
    );
  }) as unknown as typeof fetch;

  const client = new KalenderClient(mockFetch);
  const text = await callSingleTool((s) => registerKalenderTools(s, client), 'dk_holidays', { year: 2026 });
  assert.match(text, /Danish public holidays 2026/);
  assert.match(text, /Juledag/);
  await client.holidays(2026);
  assert.equal(calls, 1, 'holidays should be cached per year');
});

test('ValutaClient and dk_currency_convert convert currencies and cache ECB rates', async () => {
  let calls = 0;
  const mockFetch = (async () => {
    calls++;
    return new Response(JSON.stringify({ date: '2026-12-11', base: 'EUR', rates: { DKK: 7.458 } }), { status: 200 });
  }) as unknown as typeof fetch;

  const client = new ValutaClient(mockFetch);
  const converted = await callSingleTool((s) => registerValutaTools(s, client), 'dk_currency_convert', {
    amount: 100,
    from: 'eur',
    to: 'dkk',
  });
  assert.match(converted, /745,80 DKK/);
  assert.match(converted, /1 EUR = 7\.4580 DKK/);

  const same = await callSingleTool((s) => registerValutaTools(s, client), 'dk_currency_convert', {
    amount: 50,
    from: 'DKK',
    to: 'DKK',
  });
  assert.equal(same, '50 DKK = 50 DKK');

  await client.rates('EUR', ['DKK']);
  assert.equal(calls, 1, 'rates should be cached for 30 minutes');
});

test('hav module reports sea temperature for known Danish spots and handles inland fallback', async () => {
  const mockVejr = {
    resolvePlace: async () => ({ name: 'Silkeborg', lat: 56.17, lon: 9.55 }),
  } as unknown as VejrClient;

  const coastalFetch = (async () =>
    new Response(
      JSON.stringify({
        current: { time: '2026-12-12T09:00', sea_surface_temperature: 5.4, wave_height: 0.3, wave_period: 3.1 },
      }),
      { status: 200 },
    )) as unknown as typeof fetch;

  const coastal = await callSingleTool((s) => registerHavTools(s, mockVejr, coastalFetch), 'dk_sea_temp', {
    spot: 'Amager Strand',
  });
  assert.match(coastal, /Amager Strandpark/);
  assert.match(coastal, /5\.4°C/);
  assert.match(coastal, /0\.3 m/);

  const inlandFetch = (async () =>
    new Response(JSON.stringify({ current: { sea_surface_temperature: null, wave_height: null } }), {
      status: 200,
    })) as unknown as typeof fetch;
  const inland = await callSingleTool((s) => registerHavTools(s, mockVejr, inlandFetch), 'dk_sea_temp', {
    spot: 'Silkeborg',
  });
  assert.match(inland, /No marine data right at Silkeborg/);
});

test('luft module reports pollen, EAQI rating, and Danish daylight duration', async () => {
  const mockVejr = {
    resolvePlace: async () => ({ name: 'Aarhus', lat: 56.16, lon: 10.2 }),
  } as unknown as VejrClient;

  const mockFetch = (async (input: string | URL) => {
    const u = String(input);
    if (u.includes('air-quality')) {
      return new Response(
        JSON.stringify({
          current: {
            time: '2026-12-12T09:00',
            european_aqi: 18,
            pm2_5: 4.2,
            birch_pollen: 0,
            grass_pollen: 2,
            alder_pollen: 0,
            mugwort_pollen: 0,
          },
        }),
        { status: 200 },
      );
    }
    return new Response(
      JSON.stringify({
        daily: {
          time: ['2026-12-12'],
          sunrise: ['2026-12-12T08:36'],
          sunset: ['2026-12-12T15:43'],
          daylight_duration: [25620],
          uv_index_max: [0.4],
        },
      }),
      { status: 200 },
    );
  }) as unknown as typeof fetch;

  const text = await callSingleTool((s) => registerLuftTools(s, mockVejr, mockFetch), 'dk_pollen_aqi', {
    place: 'Aarhus',
  });
  assert.match(text, /Aarhus/);
  assert.match(text, /18 \(God\)/);
  assert.match(text, /Græs 2/);
  assert.match(text, /Solopgang 08:36 · Solnedgang 15:43 \(7t 7m\)/);
});

test('aula module registers read-only tools by default and gates write tools behind AULA_ENABLE_WRITE', async () => {
  async function listToolNames(env: NodeJS.ProcessEnv): Promise<string[]> {
    const server = createServer({ services: new Set(['aula']), env });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await server.connect(serverTransport);
    const client = new Client({ name: 'test-client', version: '0.0.0' });
    await client.connect(clientTransport);
    try {
      const { tools } = await client.listTools();
      return tools.map((t) => t.name);
    } finally {
      await client.close();
      await server.close();
    }
  }

  const readOnlyTools = await listToolNames({});
  assert.ok(readOnlyTools.includes('aula_today'), 'expected aula_today in read-only mode');
  assert.ok(readOnlyTools.includes('aula_invitations'), 'expected aula_invitations in read-only mode');
  assert.ok(!readOnlyTools.includes('aula_report_sick'), 'write tool must not register when write is off');
  assert.ok(!readOnlyTools.includes('aula_answer_invitation'), 'write tool must not register when write is off');

  const writeTools = await listToolNames({ AULA_ENABLE_WRITE: '1' });
  assert.ok(writeTools.includes('aula_report_sick'), 'expected aula_report_sick when AULA_ENABLE_WRITE=1');
  assert.ok(writeTools.includes('aula_answer_invitation'), 'expected aula_answer_invitation when AULA_ENABLE_WRITE=1');

  const selectiveTools = await listToolNames({ AULA_ENABLE_WRITE: 'aula_answer_invitation' });
  assert.ok(selectiveTools.includes('aula_answer_invitation'));
  assert.ok(!selectiveTools.includes('aula_report_sick'));
});

test('runPublicHttp binds dual-stack by default so both IPv4 127.0.0.1 and IPv6 [::1] healthchecks pass', async () => {
  const server = await runPublicHttp({
    port: 0,
    statsFile: null,
    pulse: false,
    enableStatusProbe: false,
    log: () => undefined,
  });
  try {
    const addr = server.address() as AddressInfo;
    const v4 = await fetch(`http://127.0.0.1:${addr.port}/health`);
    assert.equal(v4.status, 200);
    if (addr.family === 'IPv6') {
      const v6 = await fetch(`http://[::1]:${addr.port}/health`);
      assert.equal(v6.status, 200);
    }
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('facebook marketplace config is opt-in, write-gated, and never exposed on public server', async () => {
  const defaults = parseEnabledServices(undefined);
  assert.equal(defaults.has('facebook'), false);

  const viaList = parseEnabledServices('all,facebook');
  assert.equal(viaList.has('facebook'), true);
  assert.equal(viaList.has('dba'), true);

  const viaEnv = parseEnabledServices(undefined, { DK_ENABLE_FACEBOOK: '1' });
  assert.equal(viaEnv.has('facebook'), true);

  assert.equal(isWriteEnabled('facebook', {}), false);
  assert.equal(isWriteEnabled('facebook', { FACEBOOK_ENABLE_WRITE: '1' }), true);
  assert.equal(isWriteEnabled('facebook', { DK_ENABLE_WRITE: '1' }), true);

  // Public server must never register any fb_marketplace_* tool
  const publicTools = await listPublicToolNames();
  assert.ok(publicTools.every((t) => !t.startsWith('fb_marketplace_')));

  async function listFbTools(env: NodeJS.ProcessEnv): Promise<string[]> {
    const server = createServer({ env });
    const [c, s] = InMemoryTransport.createLinkedPair();
    await server.connect(s);
    const client = new Client({ name: 'test-fb-tools', version: '0.0.0' });
    await client.connect(c);
    try {
      const { tools } = await client.listTools();
      return tools
        .filter((t) => t.name.startsWith('fb_marketplace_'))
        .map((t) => t.name)
        .sort();
    } finally {
      await client.close();
      await server.close();
    }
  }

  // Local server without opt-in must not register fb_marketplace_* tools
  assert.deepEqual(await listFbTools({}), []);

  // Local server with DK_ENABLE_FACEBOOK=1 (read-only) registers the 6 read tools only
  assert.deepEqual(await listFbTools({ DK_ENABLE_FACEBOOK: '1' }), [
    'fb_marketplace_get_listing',
    'fb_marketplace_messages',
    'fb_marketplace_my_ads',
    'fb_marketplace_search',
    'fb_marketplace_status',
    'fb_marketplace_thread',
  ]);

  // Enabling FACEBOOK_ENABLE_WRITE=1 adds the 3 preview+confirm write tools
  assert.deepEqual(await listFbTools({ DK_ENABLE_FACEBOOK: '1', FACEBOOK_ENABLE_WRITE: '1' }), [
    'fb_marketplace_draft_ad',
    'fb_marketplace_get_listing',
    'fb_marketplace_mark_sold',
    'fb_marketplace_messages',
    'fb_marketplace_my_ads',
    'fb_marketplace_reply',
    'fb_marketplace_search',
    'fb_marketplace_status',
    'fb_marketplace_thread',
  ]);
});

test('facebook marketplace parser resolves Danish cities, guards URLs, and extracts listings from GraphQL & HTML JSON', () => {
  assert.equal(resolveDkCitySlug('København'), 'copenhagen');
  assert.equal(resolveDkCitySlug('Århus'), 'aarhus');
  assert.equal(resolveDkCitySlug('Helsingør'), 'helsingor');
  assert.equal(resolveDkCitySlug('Næstved'), 'naestved');
  assert.throws(() => resolveDkCitySlug('!'), /Invalid city name/i);

  const searchUrl = buildMarketplaceSearchUrl({
    query: 'ladcykel',
    city: 'København',
    minPrice: 2000,
    maxPrice: 15000,
    sort: 'price_asc',
    daysSinceListed: 7,
  });
  assert.equal(
    searchUrl,
    'https://www.facebook.com/marketplace/copenhagen/search/?query=ladcykel&minPrice=2000&maxPrice=15000&daysSinceListed=7&sortBy=price_ascend&exact=false',
  );

  assert.deepEqual(normalizeMarketplaceItemUrl('123456789012345'), {
    id: '123456789012345',
    url: 'https://www.facebook.com/marketplace/item/123456789012345/',
  });
  assert.deepEqual(
    normalizeMarketplaceItemUrl('https://www.facebook.com/marketplace/item/987654321098765/?ref=search&tracking=xyz'),
    {
      id: '987654321098765',
      url: 'https://www.facebook.com/marketplace/item/987654321098765/',
    },
  );
  assert.throws(() => normalizeMarketplaceItemUrl('https://evil.example/marketplace/item/1234567890/'), /non-Facebook/i);
  assert.throws(() => normalizeMarketplaceItemUrl('http://www.facebook.com/marketplace/item/1234567890/'), /non-HTTPS/i);
  assert.throws(() => normalizeMarketplaceItemUrl('https://www.facebook.com/groups/1234567890/'), /Expected a Facebook Marketplace listing URL/i);

  assert.equal(parsePriceAmount(undefined, 'kr. 12.500'), 12500);
  assert.equal(parsePriceAmount(undefined, '1.250 kr.'), 1250);
  assert.equal(parsePriceAmount(undefined, 'Gratis'), 0);
  assert.equal(formatFbCondition('used_good'), 'Brugt – god stand');
  assert.equal(formatFbCondition('used_like_new'), 'Brugt – som ny');
  assert.equal(formatFbCondition('new'), 'Ny');

  const gqlNdjson =
    'for (;;);{"data":{"marketplace_search":{"feed_units":{"edges":[{"node":{"listing":{"__typename":"GroupCommerceProductItem","id":"111111111111111","marketplace_listing_title":"Christiania ladcykel med el","listing_price":{"amount":"11500","formatted_amount":"kr. 11.500","currency":"DKK"},"location":{"reverse_geocode":{"city_page":{"display_name":"København N"}}},"is_sold":false,"is_pending":false,"delivery_types":["IN_PERSON"],"primary_listing_photo":{"image":{"uri":"https://scontent.example/bike.jpg"}}}}}]}}}}\n' +
    '{"data":{"extra":{"listing":{"id":"222222222222222","marketplace_listing_title":"Solgt cykel","listing_price":{"amount":"3000","formatted_amount":"kr. 3.000","currency":"DKK"},"is_sold":true,"listing_click_count":42}}}}';
  const html = `<html><body><script type="application/json">${JSON.stringify({
    require: [
      {
        listing: {
          id: '111111111111111',
          marketplace_listing_title: 'Christiania ladcykel med el',
          marketplace_listing_seller: { name: 'Anders' },
          redacted_description: { text: 'Velholdt el-ladcykel med kaleche og ekstra batteri.' },
          condition: 'used_like_new',
          strikethrough_price: { formatted_amount: 'kr. 13.000' },
          creation_time: 1765000000,
          listing_photos: [{ image: { uri: 'https://scontent.example/bike2.jpg' } }],
        },
      },
    ],
  })}</script></body></html>`;

  const payloads = [...parseGraphqlBody(gqlNdjson), ...extractJsonScripts(html)];
  const active = extractMarketplaceListings(payloads, { minPrice: 5000, maxPrice: 15000 });
  assert.equal(active.length, 1);
  assert.equal(active[0]!.id, '111111111111111');
  assert.equal(active[0]!.price, 11500);
  assert.equal(active[0]!.location, 'København N');
  assert.equal(active[0]!.sellerName, 'Anders');

  const withSold = extractMarketplaceListings(payloads, { includeSold: true });
  assert.equal(withSold.length, 2);

  const detail = extractMarketplaceListingDetail(payloads, '111111111111111');
  assert.ok(detail);
  assert.equal(detail.condition, 'Brugt – som ny');
  assert.equal(detail.previousPrice, 'kr. 13.000');
  assert.match(detail.description ?? '', /Velholdt el-ladcykel/);
  assert.equal(detail.photos.length, 2);

  const myAll = extractMySellingListings(payloads, { status: 'all' });
  assert.equal(myAll.length, 2);
  const mySold = extractMySellingListings(payloads, { status: 'sold' });
  assert.equal(mySold.length, 1);
  assert.equal(mySold[0]!.id, '222222222222222');
  assert.equal(mySold[0]!.clicks, 42);

  assert.equal(detectAccessBlock('https://www.facebook.com/login/?next=...', ''), 'login_wall');
  assert.equal(detectAccessBlock('https://www.facebook.com/checkpoint/123/', ''), 'checkpoint');
  assert.equal(detectAccessBlock('https://www.facebook.com/marketplace/', '<div>Log ind for at fortsætte</div>'), 'login_wall');
  assert.equal(detectAccessBlock('https://www.facebook.com/marketplace/copenhagen/search/', '<div>Listings</div>'), null);
});

test('FacebookMarketplaceClient handles Lookup mode, Full mode my_ads, and preview+confirm draft/mark_sold', async () => {
  const tmpDir = mkdtempSync(join(tmpdir(), 'dk-mcp-fb-test-'));
  const photoPath = join(tmpDir, 'bike.jpg');
  writeFileSync(photoPath, 'fake-jpeg-bytes');
  let fetchCalls = 0;
  let draftCalls = 0;
  let markSoldCalls = 0;
  try {
    // Photo validation guards
    assert.deepEqual(validateLocalPhotoPaths([photoPath], statSync, resolve, extname), [resolve(photoPath)]);
    assert.throws(() => validateLocalPhotoPaths([join(tmpDir, 'missing.jpg')], statSync, resolve, extname), /not found/i);
    assert.throws(() => validateLocalPhotoPaths([join(tmpDir, 'script.sh')], statSync, resolve, extname), /Unsupported photo format/i);
    assert.throws(
      () => validateLocalPhotoPaths(Array.from({ length: 11 }, () => photoPath), statSync, resolve, extname),
      /at most 10 photos/i,
    );

    const env = { DK_FB_PROFILE_DIR: tmpDir };
    const client = new FacebookMarketplaceClient(env, {
      fetchPage: async (url, { mode }) => {
        fetchCalls++;
        if (url.includes('query=blocked')) {
          return {
            finalUrl: 'https://www.facebook.com/login/?next=marketplace',
            html: '<div>Log ind for at fortsætte</div>',
            graphqlPayloads: [],
            domFallbackListings: [],
            usedMode: mode,
          };
        }
        if (url.includes('/marketplace/you/selling')) {
          return {
            finalUrl: url,
            html: `<script type="application/json">${JSON.stringify({
              listing: {
                id: '777777777777777',
                marketplace_listing_title: 'Min brugte kaffemaskine',
                listing_price: { amount: '800', formatted_amount: '800 kr', currency: 'DKK' },
                is_sold: false,
                listing_click_count: 19,
              },
            })}</script>`,
            graphqlPayloads: [],
            domFallbackListings: [],
            usedMode: mode,
          };
        }
        return {
          finalUrl: url,
          html: `<script type="application/json">${JSON.stringify({
            listing: {
              id: '555555555555555',
              marketplace_listing_title: 'Nihola Family ladcykel',
              listing_price: { amount: '9500', formatted_amount: 'kr. 9.500', currency: 'DKK' },
              location: { reverse_geocode: { city: 'Aarhus' } },
              redacted_description: { text: 'Kører perfekt, ny kæde.' },
            },
          })}</script>`,
          graphqlPayloads: [],
          domFallbackListings: [],
          usedMode: mode,
        };
      },
      draftAd: async (input, validPhotos) => {
        draftCalls++;
        return {
          url: 'https://www.facebook.com/marketplace/create/item',
          filled: ['photos (1)', 'title', 'price', input.condition ? `condition (${input.condition})` : ''].filter(Boolean),
          needsManual: ['category (pick in browser)'],
          photoCount: validPhotos.length,
          windowOpen: true,
        };
      },
      markSold: async (id, url, action) => {
        markSoldCalls++;
        return { id, url, action, buttonClicked: 'Markér som solgt' };
      },
    });

    // Lookup mode works without any login profile
    const first = await callSingleTool(
      (s) => registerFacebookTools(s, client, { writeEnabled: true, env }),
      'fb_marketplace_search',
      { query: 'nihola', city: 'Aarhus' },
    );
    assert.match(first, /Nihola Family ladcykel/);
    assert.match(first, /kr\. 9\.500/);
    assert.match(first, /logged-out/);
    assert.equal(fetchCalls, 1);

    // Second identical search hits 5-minute cache
    const second = await callSingleTool(
      (s) => registerFacebookTools(s, client, { writeEnabled: true, env }),
      'fb_marketplace_search',
      { query: 'nihola', city: 'Aarhus' },
    );
    assert.match(second, /cached/);
    assert.equal(fetchCalls, 1);

    const detailOut = await callSingleTool(
      (s) => registerFacebookTools(s, client, { writeEnabled: true, env }),
      'fb_marketplace_get_listing',
      { urlOrId: '555555555555555' },
    );
    assert.match(detailOut, /Kører perfekt, ny kæde/);

    const blocked = await callSingleTool(
      (s) => registerFacebookTools(s, client, { writeEnabled: true, env }),
      'fb_marketplace_search',
      { query: 'blocked', city: 'København' },
    );
    assert.match(blocked, /login wall/i);
    assert.match(blocked, /dk-mcp login facebook/);

    // Full mode my_ads before login returns clear login hint
    const noProfile = await callSingleTool(
      (s) => registerFacebookTools(s, client, { writeEnabled: true, env }),
      'fb_marketplace_my_ads',
      {},
    );
    assert.match(noProfile, /dk-mcp login facebook/);

    // Simulate saved local profile marker (Full mode)
    writeFileSync(join(tmpDir, 'dk-mcp-profile.json'), JSON.stringify({ v: 1, savedAt: '2026-12-14T12:00:00Z' }));

    const myAds = await callSingleTool(
      (s) => registerFacebookTools(s, client, { writeEnabled: true, env }),
      'fb_marketplace_my_ads',
      { status: 'active' },
    );
    assert.match(myAds, /Min brugte kaffemaskine/);
    assert.match(myAds, /19 clicks/);

    // Draft ad previews without opening browser until confirm=true
    const draftPreview = await callSingleTool(
      (s) => registerFacebookTools(s, client, { writeEnabled: true, env }),
      'fb_marketplace_draft_ad',
      { title: 'Espressomaskine', price: 1200, condition: 'good', photos: [photoPath] },
    );
    assert.match(draftPreview, /PREVIEW, browser NOT opened/);
    assert.equal(draftCalls, 0);

    const draftConfirmed = await callSingleTool(
      (s) => registerFacebookTools(s, client, { writeEnabled: true, env }),
      'fb_marketplace_draft_ad',
      { title: 'Espressomaskine', price: 1200, condition: 'good', photos: [photoPath], confirm: true },
    );
    assert.match(draftConfirmed, /NOT published/);
    assert.match(draftConfirmed, /photos \(1\)/);
    assert.equal(draftCalls, 1);

    // Mark sold previews without clicking until confirm=true
    const soldPreview = await callSingleTool(
      (s) => registerFacebookTools(s, client, { writeEnabled: true, env }),
      'fb_marketplace_mark_sold',
      { urlOrId: '777777777777777', action: 'mark_sold' },
    );
    assert.match(soldPreview, /PREVIEW, nothing changed/);
    assert.equal(markSoldCalls, 0);

    const soldConfirmed = await callSingleTool(
      (s) => registerFacebookTools(s, client, { writeEnabled: true, env }),
      'fb_marketplace_mark_sold',
      { urlOrId: '777777777777777', action: 'mark_sold', confirm: true },
    );
    assert.match(soldConfirmed, /Markér som solgt/);
    assert.equal(markSoldCalls, 1);
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('Facebook Marketplace inbox parses threads/messages, detects E2EE PIN prompt, and gates reply behind confirm', async () => {
  assert.deepEqual(normalizeMessengerThreadUrl('888888888888888'), {
    threadId: '888888888888888',
    url: 'https://www.facebook.com/messages/t/888888888888888/',
  });
  assert.deepEqual(
    normalizeMessengerThreadUrl('https://www.facebook.com/messages/e2ee/t/999999999999999/?ref=marketplace'),
    {
      threadId: '999999999999999',
      url: 'https://www.facebook.com/messages/t/999999999999999/',
    },
  );
  assert.throws(() => normalizeMessengerThreadUrl('https://evil.example/messages/t/888888888888888/'), /non-Facebook/i);
  assert.equal(detectMessengerPinPrompt('<div>Indtast din pinkode for at gendan chathistorik</div>'), true);
  assert.equal(detectMessengerPinPrompt('<div>Marketplace Inbox</div>'), false);

  const inboxPayload = [
    {
      thread_key: { thread_fbid: '888888888888888' },
      name: 'Mads · Lakering',
      unread_count: 1,
      updated_time_precise: '1765700000000',
      marketplace_thread_data: { listing: { marketplace_listing_title: 'Lakering' } },
      last_message: { nodes: [{ snippet: 'Er den stadig tilgængelig?' }] },
    },
    {
      thread_key: { thread_fbid: '888888888888889' },
      name: 'Sofie · Stol',
      folder: 'MARKETPLACE',
      unread_count: 0,
      last_message: { nodes: [{ snippet: 'Tak for handlen!' }] },
    },
    {
      // Personal family/friends chat — MUST be ignored by extractMarketplaceThreads
      thread_key: { thread_fbid: '1131234403659374' },
      name: 'Advent den 28 dec',
      folder: 'INBOX',
      unread_count: 3,
      last_message: { nodes: [{ snippet: 'Husk æbleskiver!' }] },
    },
  ];
  const allThreads = extractMarketplaceThreads(inboxPayload);
  assert.equal(allThreads.length, 2);
  assert.ok(!allThreads.some((t) => t.threadId === '1131234403659374'), 'personal chats must never leak into Marketplace inbox');
  const unreadThreads = extractMarketplaceThreads(inboxPayload, { unreadOnly: true });
  assert.equal(unreadThreads.length, 1);
  assert.equal(unreadThreads[0]!.threadId, '888888888888888');
  assert.equal(unreadThreads[0]!.listingTitle, 'Lakering');

  const msgPayload = [
    {
      message_id: 'm1',
      timestamp_precise: '1765700001000',
      message_sender: { name: 'Mads' },
      message: { text: 'Hej, er den stadig tilgængelig?' },
    },
    {
      message_id: 'm2',
      timestamp_precise: '1765700060000',
      message_sender: { name: 'Bram' },
      message: { text: 'Ja, den kan hentes i morgen!' },
    },
  ];
  const msgs = extractThreadMessages(msgPayload);
  assert.equal(msgs.length, 2);
  assert.equal(msgs[0]!.sender, 'Mads');
  assert.match(msgs[1]!.text, /hentes i morgen/);

  const tmpDir = mkdtempSync(join(tmpdir(), 'dk-mcp-fb-inbox-'));
  let replyCalls = 0;
  try {
    writeFileSync(join(tmpDir, 'dk-mcp-profile.json'), JSON.stringify({ v: 1, savedAt: '2026-12-14T12:00:00Z' }));
    const env = { DK_FB_PROFILE_DIR: tmpDir };
    const client = new FacebookMarketplaceClient(env, {
      fetchPage: async (url, { mode }) => {
        if (url.includes('/messages/marketplace')) {
          return {
            finalUrl: url,
            html: `<script type="application/json">${JSON.stringify(inboxPayload)}</script>`,
            graphqlPayloads: [],
            domFallbackListings: [],
            usedMode: mode,
          };
        }
        return {
          finalUrl: url,
          html: `<script type="application/json">${JSON.stringify(msgPayload)}</script>`,
          graphqlPayloads: [],
          domFallbackListings: [],
          usedMode: mode,
        };
      },
      replyToThread: async (threadId, url) => {
        replyCalls++;
        return { threadId, url, sent: true };
      },
    });

    const inboxOut = await callSingleTool(
      (s) => registerFacebookTools(s, client, { writeEnabled: true, env }),
      'fb_marketplace_messages',
      { unreadOnly: true },
    );
    assert.match(inboxOut, /Mads · Lakering/);
    assert.match(inboxOut, /UNREAD/);
    assert.match(inboxOut, /Er den stadig tilgængelig/);

    const threadOut = await callSingleTool(
      (s) => registerFacebookTools(s, client, { writeEnabled: true, env }),
      'fb_marketplace_thread',
      { threadIdOrUrl: '888888888888888' },
    );
    assert.match(threadOut, /Hej, er den stadig tilgængelig/);
    assert.match(threadOut, /hentes i morgen/);

    const replyPreview = await callSingleTool(
      (s) => registerFacebookTools(s, client, { writeEnabled: true, env }),
      'fb_marketplace_reply',
      { threadIdOrUrl: '888888888888888', message: 'Den er stadig ledig!' },
    );
    assert.match(replyPreview, /PREVIEW, nothing sent/);
    assert.equal(replyCalls, 0);

    const replyConfirmed = await callSingleTool(
      (s) => registerFacebookTools(s, client, { writeEnabled: true, env }),
      'fb_marketplace_reply',
      { threadIdOrUrl: '888888888888888', message: 'Den er stadig ledig!', confirm: true },
    );
    assert.match(replyConfirmed, /reply sent/i);
    assert.equal(replyCalls, 1);
  } finally {
    rmSync(tmpDir, { recursive: true, force: true });
  }
});




