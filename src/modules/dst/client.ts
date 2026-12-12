/**
 * Official Statistics Denmark (Danmarks Statistik) StatBank API (api.statbank.dk/v1).
 * Free, open, zero API key.
 */

const BASE = 'https://api.statbank.dk/v1';

export interface DstTable {
  id: string;
  text: string;
  unit?: string;
  updated?: string;
  firstPeriod?: string;
  latestPeriod?: string;
  variables?: string[];
}

export interface DstTableInfo {
  id: string;
  text: string;
  description?: string;
  unit?: string;
  updated?: string;
  variables?: { id: string; text: string; values?: { id: string; text: string }[] }[];
}

const DST_SYNONYMS: Record<string, string[]> = {
  boligpriser: ['ejendomssalg', 'prisindeks', 'ejendom', 'bolig', 'ej5', 'ej55', 'ej56'],
  boligpris: ['ejendomssalg', 'prisindeks', 'ejendom', 'bolig', 'ej5', 'ej55', 'ej56'],
  ejendomspriser: ['ejendomssalg', 'prisindeks', 'ejendom', 'ej5', 'ej55', 'ej56'],
  ejerlejlighed: ['ejendomssalg', 'ejerlejligheder', 'prisindeks', 'bolig', 'ej5', 'ej56'],
  ejerlejligheder: ['ejendomssalg', 'ejerlejlighed', 'prisindeks', 'bolig', 'ej5', 'ej56'],
  lejlighed: ['ejendomssalg', 'ejerlejligheder', 'bolig', 'ej5', 'ej56'],
  lejligheder: ['ejendomssalg', 'ejerlejligheder', 'bolig', 'ej5', 'ej56'],
  parcelhus: ['enfamiliehuse', 'ejendomssalg', 'prisindeks', 'ej5'],
  huspriser: ['ejendomssalg', 'prisindeks', 'enfamiliehuse', 'ej5', 'ej55'],
  'house': ['ejendomssalg', 'prisindeks', 'bolig', 'enfamiliehuse', 'ej5'],
  'housing': ['ejendomssalg', 'prisindeks', 'bolig', 'ej5', 'ej55', 'ej56'],
  'property': ['ejendomssalg', 'prisindeks', 'ejendom', 'ej5', 'ej55'],
  'real': ['ejendomssalg', 'ejendom'],
  'prices': ['prisindeks', 'priser', 'pris'],
  'price': ['prisindeks', 'priser', 'pris'],
  'prices.': ['prisindeks', 'priser'],
  inflation: ['forbrugerprisindeks', 'prisindeks', 'pris111', 'pris113', 'pris114'],
  cpi: ['forbrugerprisindeks', 'pris111'],
  forbrugerpriser: ['forbrugerprisindeks', 'pris111'],
  husleje: ['husleje', 'huslejeindeks', 'bolig', 'pris111', 'bol'],
  rent: ['husleje', 'lejebolig', 'bolig'],
  befolkning: ['folketal', 'befolkning', 'folk1a', 'indbyggere'],
  population: ['folketal', 'befolkning', 'folk1a'],
  indbyggertal: ['folketal', 'befolkning', 'folk1a'],
  arbejdsløshed: ['ledighed', 'arbejdsløshed', 'arbejdsløse', 'aku', 'aus07'],
  ledighed: ['arbejdsløshed', 'ledige', 'aus07', 'aku'],
  unemployment: ['ledighed', 'arbejdsløshed', 'aus07', 'aku'],
  løn: ['lønindeks', 'fortjeneste', 'lønninger', 'indkomst', 'ilon'],
  wages: ['lønindeks', 'fortjeneste', 'løn', 'indkomst'],
  salary: ['lønindeks', 'fortjeneste', 'løn', 'indkomst'],
  indkomst: ['indkomst', 'disponibel', 'løn', 'indkp'],
  income: ['indkomst', 'løn', 'indkp'],
  bnp: ['bruttonationalprodukt', 'nationalregnskab', 'nkn1', 'nan1'],
  gdp: ['bruttonationalprodukt', 'nationalregnskab', 'nkn1', 'nan1'],
  rente: ['rente', 'renter', 'obligationsrente', 'realkredit', 'dnrnuri', 'dnruuri'],
  renter: ['rente', 'obligationsrente', 'realkredit', 'dnrnuri', 'dnruuri'],
  mortgage: ['realkredit', 'realkreditinstitutter', 'ejendom', 'dnrnuri'],
  realkredit: ['realkreditinstitutter', 'realkreditobligationer', 'dnrnuri', 'dnruuri'],
  kriminalitet: ['anmeldte', 'forbrydelser', 'straf', 'straf11'],
  crime: ['anmeldte', 'forbrydelser', 'straf11'],
  biler: ['bilbestand', 'personbiler', 'køretøjer', 'bil5', 'bil54'],
  elbil: ['personbiler', 'drivmiddel', 'bil54', 'bil5'],
  elbiler: ['personbiler', 'drivmiddel', 'bil54', 'bil5'],
  energi: ['energiforbrug', 'elektricitet', 'ene2ha'],
  klima: ['drivhusgasser', 'co2', 'emission', 'mru1'],
};

function tokenizeQuery(query: string): string[] {
  return query
    .trim()
    .toLowerCase()
    .split(/[\s,;/]+/)
    .map((t) => t.replace(/^[^\p{L}\p{N}_-]+|[^\p{L}\p{N}_-]+$/gu, ''))
    .filter((t) => t.length >= 2);
}

export function expandDstQueryGroups(query: string): { raw: string; groups: string[][] } {
  const raw = query.trim().toLowerCase();
  const tokens = tokenizeQuery(raw);
  const groups: string[][] = [];
  for (const tok of tokens) {
    const terms = new Set<string>([tok]);
    const direct = DST_SYNONYMS[tok];
    if (direct) {
      for (const s of direct) terms.add(s);
    }
    // Simple Danish plural/definite suffix stemmer for common endings
    if (tok.length >= 5) {
      const stem = tok.replace(/(erne|ene|er|et|en|s)$/, '');
      if (stem.length >= 4 && stem !== tok) {
        terms.add(stem);
        const stemSyns = DST_SYNONYMS[stem];
        if (stemSyns) {
          for (const s of stemSyns) terms.add(s);
        }
      }
    }
    groups.push(Array.from(terms));
  }
  return { raw, groups };
}

export function scoreDstTable(table: DstTable, query: string): number {
  const { raw, groups } = expandDstQueryGroups(query);
  if (!raw) return 0;
  const idLow = table.id.toLowerCase();
  const textLow = table.text.toLowerCase();
  const varsLow = (table.variables ?? []).join(' ').toLowerCase();
  const hay = `${idLow} ${textLow} ${varsLow}`;

  if (idLow === raw) return 1000;
  let score = 0;
  if (idLow.startsWith(raw)) score += 120;
  if (textLow.includes(raw)) score += 90;
  else if (hay.includes(raw)) score += 45;

  let matchedGroups = 0;
  for (const alts of groups) {
    let bestGroupScore = 0;
    for (let i = 0; i < alts.length; i++) {
      const term = alts[i]!;
      const isOriginal = i === 0;
      const boost = isOriginal ? 1 : 0.7;
      if (idLow === term) {
        bestGroupScore = Math.max(bestGroupScore, 110 * boost);
      } else if (textLow.includes(term)) {
        bestGroupScore = Math.max(bestGroupScore, 40 * boost);
      } else if (varsLow.includes(term)) {
        bestGroupScore = Math.max(bestGroupScore, 18 * boost);
      } else if (idLow.includes(term)) {
        bestGroupScore = Math.max(bestGroupScore, 24 * boost);
      }
    }
    if (bestGroupScore > 0) {
      matchedGroups++;
      score += bestGroupScore;
    }
  }

  if (groups.length > 0 && matchedGroups === 0 && score === 0) return 0;
  // Strong preference for matching all query concepts
  if (groups.length > 1 && matchedGroups === groups.length) score += 35;
  // Slightly prefer actively updated tables (with recent latestPeriod)
  const latestYear = Number((table.latestPeriod ?? '').slice(0, 4));
  if (Number.isFinite(latestYear) && latestYear >= 2024) score += 6;
  return score;
}

const RELATIVE_LAST_N_RE = /^\(?-(\d+)\)?\*?$/;

export class DstClient {
  private tablesCache?: { at: number; tables: DstTable[] };
  private tableInfoCache = new Map<string, { at: number; info: DstTableInfo }>();

  constructor(private readonly fetchImpl: typeof fetch = fetch) {}

  async listTables(): Promise<DstTable[]> {
    if (this.tablesCache && Date.now() - this.tablesCache.at < 30 * 60_000) return this.tablesCache.tables;
    const res = await this.fetchImpl(`${BASE}/tables?lang=da&format=JSON`, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) throw new Error(`StatBank answered HTTP ${res.status}`);
    const tables = (await res.json()) as DstTable[];
    this.tablesCache = { at: Date.now(), tables };
    return tables;
  }

  async searchTables(query: string, limit = 12): Promise<DstTable[]> {
    const all = await this.listTables();
    const ranked: { table: DstTable; score: number }[] = [];
    for (const table of all) {
      const score = scoreDstTable(table, query);
      if (score > 0) ranked.push({ table, score });
    }
    ranked.sort((a, b) => b.score - a.score || (b.table.latestPeriod ?? '').localeCompare(a.table.latestPeriod ?? ''));
    return ranked.slice(0, limit).map((r) => r.table);
  }

  async tableInfo(tableId: string): Promise<DstTableInfo> {
    const id = tableId.trim().toUpperCase();
    if (!/^[A-Z0-9_]+$/.test(id)) throw new Error(`Invalid StatBank table id "${tableId}".`);
    const cached = this.tableInfoCache.get(id);
    if (cached && Date.now() - cached.at < 30 * 60_000) return cached.info;
    const res = await this.fetchImpl(`${BASE}/tableinfo/${encodeURIComponent(id)}?lang=da&format=JSON`, {
      headers: { accept: 'application/json' },
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) throw new Error(`StatBank tableinfo(${id}) answered HTTP ${res.status}`);
    const info = (await res.json()) as DstTableInfo;
    this.tableInfoCache.set(id, { at: Date.now(), info });
    if (this.tableInfoCache.size > 100) {
      const firstKey = this.tableInfoCache.keys().next().value;
      if (firstKey) this.tableInfoCache.delete(firstKey);
    }
    return info;
  }

  /**
   * Resolve client-side convenience selectors (such as "(-4)" or "-4" for the last 4 periods)
   * into concrete StatBank value IDs using tableInfo, since StatBank's POST /v1/data rejects
   * "(-N)" with HTTP 400 EXTRACT-EMPTY.
   */
  async resolveVariables(
    tableId: string,
    variables: { code: string; values: string[] }[],
  ): Promise<{ code: string; values: string[] }[]> {
    const needsInfo = variables.some((v) => v.values.some((val) => RELATIVE_LAST_N_RE.test(val.trim())));
    if (!needsInfo) return variables;

    const info = await this.tableInfo(tableId);
    const varsByLower = new Map((info.variables ?? []).map((v) => [v.id.toLowerCase(), v]));

    return variables.map((v) => {
      const meta = varsByLower.get(v.code.trim().toLowerCase());
      const resolvedValues: string[] = [];
      for (const rawVal of v.values) {
        const trimmed = rawVal.trim();
        const m = RELATIVE_LAST_N_RE.exec(trimmed);
        if (m && meta?.values?.length) {
          const n = Math.min(Math.max(Number(m[1]), 1), meta.values.length);
          for (const item of meta.values.slice(-n)) {
            if (!resolvedValues.includes(item.id)) resolvedValues.push(item.id);
          }
        } else {
          resolvedValues.push(trimmed);
        }
      }
      return {
        code: meta?.id ?? v.code,
        values: resolvedValues,
      };
    });
  }

  async queryData(
    tableId: string,
    variables: { code: string; values: string[] }[],
    maxRows = 40,
  ): Promise<{ header: string[]; rows: string[][]; totalRows: number }> {
    const id = tableId.trim().toUpperCase();
    if (!/^[A-Z0-9_]+$/.test(id)) throw new Error(`Invalid StatBank table id "${tableId}".`);
    const resolvedVariables = await this.resolveVariables(id, variables);
    const res = await this.fetchImpl(`${BASE}/data`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'text/csv, text/plain' },
      signal: AbortSignal.timeout(15_000),
      body: JSON.stringify({
        table: id,
        format: 'CSV',
        lang: 'da',
        variables: resolvedVariables,
      }),
    });
    const text = await res.text();
    if (!res.ok) {
      let detail = text.trim().slice(0, 300);
      try {
        const parsed = JSON.parse(text) as { message?: string; errorTypeCode?: string };
        if (parsed.message) detail = parsed.message;
      } catch {
        // plain text error
      }
      throw new Error(`StatBank data(${id}) HTTP ${res.status}: ${detail}`);
    }
    const lines = text
      .replace(/^\uFEFF/, '')
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (!lines.length) return { header: [], rows: [], totalRows: 0 };
    const header = lines[0]!.split(';');
    const allRows = lines.slice(1).map((l) => l.split(';'));
    return {
      header,
      rows: allRows.slice(0, Math.min(Math.max(maxRows, 1), 150)),
      totalRows: allRows.length,
    };
  }
}
