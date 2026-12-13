/**
 * Danish Food Safety Smiley registry (Fødevarestyrelsen / FindSmiley.dk).
 * Streams the official daily open XML dataset (`https://pub.fvst.dk/publikationer/Smileydata.xml`)
 * into a compact in-memory index (single-flight loaded, 12-hour TTL) so peak memory stays small.
 *
 * Official open-data terms (Fødevarestyrelsen / Digitaliseringsstyrelsen):
 *   - Source MUST be attributed to Fødevarestyrelsen.
 *   - Fødevarestyrelsen's logo must NOT be used.
 *   - Individual establishment smiley ratings include the date of the latest inspection & official report link.
 */

import { withTimeoutInit } from '../../core/http-guard.js';

const SMILEY_XML_URL = 'https://pub.fvst.dk/publikationer/Smileydata.xml';
const UA = 'dk-mcp/0.2 (+https://dkmcp.dk)';
const CACHE_TTL_MS = 12 * 60 * 60_000;
const FETCH_TIMEOUT_MS = 35_000;

export interface SmileyRecord {
  id: string;
  cvr?: string;
  name: string;
  address?: string;
  postcode?: string;
  city?: string;
  industry?: string;
  latestSmiley?: number; // 1 = glad, 2 = mellem/indskærpelse, 3 = sur/påbud, 4 = meget sur/bøde
  latestDate?: string;
  history: { smiley: number; date?: string }[];
  elite?: boolean;
  url: string;
  searchKey: string;
}

export const SMILEY_LABELS: Record<number, string> = {
  1: 'Glad smiley (ingen anmærkninger)',
  2: 'Mellem smiley (indskærpelse / anmærkning)',
  3: 'Sur smiley (påbud / forbud / bøde)',
  4: 'Meget sur smiley (alvorlig sanktion / politianmeldelse)',
};

export function normalizeSmileyQuery(s: string): string {
  return s
    .toLowerCase()
    .replace(/æ/g, 'ae')
    .replace(/ø/g, 'oe')
    .replace(/å/g, 'aa')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function xmlTag(block: string, tag: string): string | undefined {
  const open = `<${tag}>`;
  const i = block.indexOf(open);
  if (i < 0) return undefined;
  const start = i + open.length;
  const end = block.indexOf(`</${tag}>`, start);
  if (end < 0) return undefined;
  const val = block
    .slice(start, end)
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
  return val || undefined;
}

function parseSmileyCode(raw?: string): number | undefined {
  if (!raw) return undefined;
  const n = Number.parseInt(raw, 10);
  return n >= 1 && n <= 4 ? n : undefined;
}

function cleanDate(raw?: string): string | undefined {
  if (!raw) return undefined;
  // Format in FVST XML is typically "DD-MM-YYYY 00:00:00" or "YYYY-MM-DD"
  return raw.split(' ')[0];
}

export function parseSmileyRow(rowXml: string): SmileyRecord | undefined {
  const id = xmlTag(rowXml, 'ID_nummer') ?? xmlTag(rowXml, 'Navneloebenummer');
  const name = xmlTag(rowXml, 'Virksomhed') ?? xmlTag(rowXml, 'Navn');
  if (!id || !name) return undefined;

  const cvr = xmlTag(rowXml, 'CVR_nummer') ?? xmlTag(rowXml, 'Cvrnr');
  const address = xmlTag(rowXml, 'Adresse') ?? xmlTag(rowXml, 'Adresse1');
  const postcode = xmlTag(rowXml, 'Postnummer') ?? xmlTag(rowXml, 'Postnr');
  const city = xmlTag(rowXml, 'By');
  const industry = xmlTag(rowXml, 'Smileybranche') ?? xmlTag(rowXml, 'FVST_branche') ?? xmlTag(rowXml, 'Branche');
  const eliteRaw = xmlTag(rowXml, 'Elite_Smiley');

  const history: { smiley: number; date?: string }[] = [];
  const slots: [string, string][] = [
    ['Seneste_kontrol', 'Seneste_kontrol_dato'],
    ['Naestseneste_kontrol', 'Naestseneste_kontrol_dato'],
    ['Tredjeseneste_kontrol', 'Tredjeseneste_kontrol_dato'],
    ['Fjerdeseneste_kontrol', 'Fjerdeseneste_kontrol_dato'],
  ];
  for (const [codeTag, dateTag] of slots) {
    const code = parseSmileyCode(xmlTag(rowXml, codeTag));
    if (code !== undefined) {
      history.push({ smiley: code, date: cleanDate(xmlTag(rowXml, dateTag)) });
    }
  }

  const latest = history[0];
  const url = xmlTag(rowXml, 'URL') ?? `https://www.findsmiley.dk/${id}`;
  const searchKey = normalizeSmileyQuery([name, address, postcode, city, cvr, industry].filter(Boolean).join(' '));

  return {
    id,
    cvr,
    name,
    address,
    postcode,
    city,
    industry,
    latestSmiley: latest?.smiley,
    latestDate: latest?.date,
    history,
    elite: eliteRaw === '1' || /^true$/i.test(eliteRaw ?? ''),
    url,
    searchKey,
  };
}

/** Stream-parse `<Row>...</Row>` blocks without holding the full 60 MB XML string in memory. */
export async function parseSmileyXmlStream(body: ReadableStream<Uint8Array>): Promise<SmileyRecord[]> {
  const records: SmileyRecord[] = [];
  const decoder = new TextDecoder('utf-8');
  let buf = '';
  const reader = body.getReader();

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (value) buf += decoder.decode(value, { stream: !done });
      else if (done) buf += decoder.decode();

      let searchFrom = 0;
      while (true) {
        const start = buf.indexOf('<Row>', searchFrom);
        if (start < 0) break;
        const end = buf.indexOf('</Row>', start + 5);
        if (end < 0) {
          buf = buf.slice(start);
          searchFrom = -1;
          break;
        }
        const rec = parseSmileyRow(buf.slice(start + 5, end));
        if (rec) records.push(rec);
        searchFrom = end + 6;
      }

      if (searchFrom >= 0) {
        // Keep only tail in case "<Row>" split across chunks
        buf = buf.slice(Math.max(searchFrom, buf.length - 16));
      }
      if (done) break;
    }
  } finally {
    reader.releaseLock();
  }
  return records;
}

export function parseSmileyXmlText(xml: string): SmileyRecord[] {
  const records: SmileyRecord[] = [];
  let pos = 0;
  while (true) {
    const start = xml.indexOf('<Row>', pos);
    if (start < 0) break;
    const end = xml.indexOf('</Row>', start + 5);
    if (end < 0) break;
    const rec = parseSmileyRow(xml.slice(start + 5, end));
    if (rec) records.push(rec);
    pos = end + 6;
  }
  return records;
}

export class FindSmileyClient {
  private cache?: { at: number; updatedHeader?: string; records: SmileyRecord[] };
  private inflight?: Promise<{ updatedHeader?: string; records: SmileyRecord[] }>;

  constructor(private readonly fetchImpl: typeof fetch = fetch) {}

  async loadIndex(): Promise<{ updatedHeader?: string; records: SmileyRecord[] }> {
    if (this.cache && Date.now() - this.cache.at < CACHE_TTL_MS) {
      return { updatedHeader: this.cache.updatedHeader, records: this.cache.records };
    }
    if (this.inflight) return this.inflight;

    this.inflight = (async () => {
      const res = await this.fetchImpl(
        SMILEY_XML_URL,
        withTimeoutInit({ headers: { 'user-agent': UA, accept: 'application/xml,text/xml' } }, FETCH_TIMEOUT_MS),
      );
      if (!res.ok) throw new Error(`Fødevarestyrelsen Smileydata answered HTTP ${res.status}`);
      const updatedHeader = res.headers.get('last-modified') ?? undefined;
      const records = res.body ? await parseSmileyXmlStream(res.body) : parseSmileyXmlText(await res.text());
      this.cache = { at: Date.now(), updatedHeader, records };
      return { updatedHeader, records };
    })().finally(() => {
      this.inflight = undefined;
    });

    return this.inflight;
  }

  async search(opts: {
    query?: string;
    cityOrPostcode?: string;
    cvr?: string;
    smiley?: number;
    limit?: number;
  }): Promise<{ totalMatched: number; updatedHeader?: string; items: SmileyRecord[] }> {
    const { updatedHeader, records } = await this.loadIndex();
    const limit = Math.min(Math.max(opts.limit ?? 10, 1), 25);
    const cvrClean = opts.cvr?.replace(/\D/g, '');
    const qTokens = opts.query ? normalizeSmileyQuery(opts.query).split(' ').filter(Boolean) : [];
    const locTokens = opts.cityOrPostcode ? normalizeSmileyQuery(opts.cityOrPostcode).split(' ').filter(Boolean) : [];

    const matched: SmileyRecord[] = [];
    for (const r of records) {
      if (cvrClean && r.cvr !== cvrClean) continue;
      if (opts.smiley !== undefined && r.latestSmiley !== opts.smiley) continue;
      if (locTokens.length) {
        const locHay = normalizeSmileyQuery([r.postcode, r.city, r.address].filter(Boolean).join(' '));
        if (!locTokens.every((t) => locHay.includes(t))) continue;
      }
      if (qTokens.length && !qTokens.every((t) => r.searchKey.includes(t))) continue;
      matched.push(r);
    }

    // Prefer establishments with an actual smiley rating & name match
    const qNorm = opts.query ? normalizeSmileyQuery(opts.query) : '';
    matched.sort((a, b) => {
      const aExact = qNorm && normalizeSmileyQuery(a.name) === qNorm ? 1 : 0;
      const bExact = qNorm && normalizeSmileyQuery(b.name) === qNorm ? 1 : 0;
      if (aExact !== bExact) return bExact - aExact;
      const aHas = a.latestSmiley !== undefined ? 1 : 0;
      const bHas = b.latestSmiley !== undefined ? 1 : 0;
      if (aHas !== bHas) return bHas - aHas;
      return a.name.localeCompare(b.name, 'da');
    });

    return { totalMatched: matched.length, updatedHeader, items: matched.slice(0, limit) };
  }

  async lookup(idOrCvr: string): Promise<{ updatedHeader?: string; items: SmileyRecord[] }> {
    const { updatedHeader, records } = await this.loadIndex();
    const clean = idOrCvr.replace(/\D/g, '');
    if (!clean) return { updatedHeader, items: [] };
    const items = records.filter((r) => r.id === clean || r.cvr === clean).slice(0, 15);
    return { updatedHeader, items };
  }
}

export function renderSmileySummary(r: SmileyRecord): string {
  const loc = [r.address, [r.postcode, r.city].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  const rating =
    r.latestSmiley !== undefined
      ? `Smiley ${r.latestSmiley}/4 — ${SMILEY_LABELS[r.latestSmiley] ?? `Kode ${r.latestSmiley}`}${r.latestDate ? ` (${r.latestDate})` : ''}`
      : 'Ingen offentlig smiley-vurdering (f.eks. engros/nyregistreret)';
  const hist =
    r.history.length > 1
      ? `Historik (nyeste først): ${r.history.map((h) => `${h.smiley}${h.date ? ` (${h.date})` : ''}`).join(' → ')}`
      : undefined;
  return [
    `- **${r.name}** (ID \`${r.id}\`${r.cvr ? ` · CVR ${r.cvr}` : ''})${r.elite ? ' · Elite-smiley' : ''}`,
    loc ? `  Adresse: ${loc}` : undefined,
    r.industry ? `  Branche: ${r.industry}` : undefined,
    `  Status: ${rating}`,
    hist ? `  ${hist}` : undefined,
    `  Kontrolrapport: ${r.url}`,
  ]
    .filter(Boolean)
    .join('\n');
}
