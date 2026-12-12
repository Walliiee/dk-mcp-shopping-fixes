import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createVerify, generateKeyPairSync } from 'node:crypto';
import type { AddressInfo } from 'node:net';
import { parseEnabledServices, isWriteEnabled } from '../src/core/config.js';
import { createPublicHttpApp, RateLimiter } from '../src/http-server.js';
import { utm32nToWgs84 } from '../src/modules/adresser/client.js';
import { summarizeSpending } from '../src/modules/bank/analytics.js';
import { maskIban, signEnableBankingJwt } from '../src/modules/bank/client.js';
import { normalizePlate } from '../src/modules/bil/client.js';
import { normalizeAddressTypes } from '../src/modules/bolig/client.js';
import { renderCompany } from '../src/modules/cvr/client.js';
import { aggregateHourly, findCheapestWindow } from '../src/modules/elpriser/client.js';
import { matchByNameOrId, normalizeText } from '../src/modules/holdsport/client.js';
import { parseParagraffer } from '../src/modules/love/client.js';
import { NemligClient } from '../src/modules/nemlig/client.js';
import { decodeNuxtData, parseSvoemKbhHours } from '../src/modules/svoemmehal/client.js';
import { buildServerEntry, mergeDesktopConfig } from '../src/setup.js';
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
  assert.equal(normalizeAddressTypes('ejerlejlighed, rækkehus, hus'), 'condo,terraced house,villa');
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
    assert.match(enText, /#EAFF00/);
    assert.match(enText, /Schibsted Grotesk/);
    assert.match(enText, /class="mark__logo"/);
    const localScript = enText.match(/<script>([\s\S]*?)<\/script>/)?.[1];
    assert.ok(localScript, 'missing inline script in local setup UI');
    new Function(localScript);

    const daHtml = await fetch(`http://127.0.0.1:${port}/`, { headers: { 'accept-language': 'da-DK,da;q=0.9,en;q=0.8' } });
    assert.equal(daHtml.status, 200);
    assert.match(await daHtml.text(), /Styr dine danske AI-værktøjer\./);

    const st = await fetch(`http://127.0.0.1:${port}/api/status`);
    assert.equal(st.status, 200);
    const data = (await st.json()) as { services: { name: string }[] };
    assert.equal(data.services.length, 9);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});

test('public HTTP server exposes all 32 zero-PII Danish tools and blocks personal tools', async () => {
  const rl = new RateLimiter(1, 1000);
  assert.equal(rl.allow('1.1.1.1', 100), true);
  assert.equal(rl.allow('1.1.1.1', 200), false);

  const server = createPublicHttpApp({ rateLimitPerMin: 30 });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', () => resolve()));
  const { port } = server.address() as AddressInfo;
  const base = `http://127.0.0.1:${port}`;
  try {
    const health = await fetch(`${base}/health`);
    assert.equal(health.status, 200);

    const html = await fetch(`${base}/`, { headers: { accept: 'text/html' } });
    assert.equal(html.status, 200);
    assert.equal(html.headers.get('vary'), 'Accept-Language');
    const htmlText = await html.text();
    assert.match(htmlText, /Everyday Denmark, quietly connected\./);
    assert.match(htmlText, /Boligsiden &amp; BBR|Boligsiden & BBR/);
    assert.match(htmlText, /mcp\.skarnlabs\.dk\/mcp/);
    assert.match(htmlText, /#EAFF00/);
    assert.match(htmlText, /Schibsted Grotesk/);
    assert.match(htmlText, /class="mark__logo"/);
    const landingScript = htmlText.match(/<script>([\s\S]*?)<\/script>/)?.[1];
    assert.ok(landingScript, 'missing inline script in landing page');
    new Function(landingScript);

    const daHtml = await fetch(`${base}/`, {
      headers: { accept: 'text/html', 'accept-language': 'da,en;q=0.8' },
    });
    assert.equal(daHtml.status, 200);
    const daText = await daHtml.text();
    assert.match(daText, /Hverdagens Danmark, stille forbundet\./);
    assert.match(daText, /Nummerplade \(Motorregister\)/);
    assert.match(daText, /Danske Love \(Retsinformation\)/);
    assert.match(daText, /Svømmehaller/);

    const installRes = await fetch(`${base}/install.sh`);
    assert.equal(installRes.status, 200);
    assert.match(await installRes.text(), /thrugz\/dk-mcp\.git/);

    const listRes = await fetch(`${base}/mcp`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} }),
    });
    assert.equal(listRes.status, 200);
    const body = await listRes.text();
    for (const expected of [
      'dba_search',
      'dba_get_listing',
      'dba_filters',
      'dba_price_check',
      'elpriser_today',
      'elpriser_cheapest',
      'elpriser_greenest',
      'cvr_lookup',
      'cvr_search',
      'dk_address_search',
      'dk_address_details',
      'dk_weather',
      'dk_news',
      'ft_search_cases',
      'ft_search_politicians',
      'dst_search_tables',
      'dst_table_info',
      'dst_query_data',
      'dk_currency_convert',
      'dk_holidays',
      'rema_search',
      'gg_search',
      'gg_get_listing',
      'dk_sea_temp',
      'dk_pollen_aqi',
      'bolig_search',
      'bolig_bbr',
      'bil_lookup',
      'tilbud_search',
      'tilbud_catalogs',
      'love_search',
      'love_read',
      'svoemmehal_search',
      'svoemmehal_info',
    ]) {
      assert.match(body, new RegExp(expected), `missing public tool ${expected}`);
    }
    assert.doesNotMatch(body, /bank_|aula_|holdsport_|nemlig_|dba_my_ads|dba_messages|dba_publish_ad|dba_login/);
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }
});
