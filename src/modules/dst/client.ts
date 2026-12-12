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

export class DstClient {
  private tablesCache?: { at: number; tables: DstTable[] };

  constructor(private readonly fetchImpl: typeof fetch = fetch) {}

  async listTables(): Promise<DstTable[]> {
    if (this.tablesCache && Date.now() - this.tablesCache.at < 30 * 60_000) return this.tablesCache.tables;
    const res = await this.fetchImpl(`${BASE}/tables?lang=da&format=JSON`, { headers: { accept: 'application/json' } });
    if (!res.ok) throw new Error(`StatBank answered HTTP ${res.status}`);
    const tables = (await res.json()) as DstTable[];
    this.tablesCache = { at: Date.now(), tables };
    return tables;
  }

  async searchTables(query: string, limit = 12): Promise<DstTable[]> {
    const q = query.trim().toLowerCase();
    const all = await this.listTables();
    return all
      .filter((t) => `${t.id} ${t.text} ${(t.variables ?? []).join(' ')}`.toLowerCase().includes(q))
      .slice(0, limit);
  }

  async tableInfo(tableId: string): Promise<DstTableInfo> {
    const id = tableId.trim().toUpperCase();
    if (!/^[A-Z0-9_]+$/.test(id)) throw new Error(`Invalid StatBank table id "${tableId}".`);
    const res = await this.fetchImpl(`${BASE}/tableinfo/${encodeURIComponent(id)}?lang=da&format=JSON`, {
      headers: { accept: 'application/json' },
    });
    if (!res.ok) throw new Error(`StatBank tableinfo(${id}) answered HTTP ${res.status}`);
    return (await res.json()) as DstTableInfo;
  }

  async queryData(
    tableId: string,
    variables: { code: string; values: string[] }[],
    maxRows = 40,
  ): Promise<{ header: string[]; rows: string[][]; totalRows: number }> {
    const id = tableId.trim().toUpperCase();
    if (!/^[A-Z0-9_]+$/.test(id)) throw new Error(`Invalid StatBank table id "${tableId}".`);
    const res = await this.fetchImpl(`${BASE}/data`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', accept: 'text/csv, text/plain' },
      body: JSON.stringify({
        table: id,
        format: 'CSV',
        lang: 'da',
        variables,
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
