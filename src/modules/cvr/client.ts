/**
 * Public Danish CVR (Central Business Register) client via apicvr.dk (MIT, no API key).
 * Respects CVR-loven §19/§22 by always surfacing `protected` (reklamebeskyttelse).
 */

const BASE = 'https://apicvr.dk/api/v1';
const UA = 'dk-mcp/0.1.0 (https://github.com/thrugz/dk-mcp)';

export interface CvrPerson {
  name?: string;
  role?: string;
  ownership_range?: string;
  voting_range?: string;
  [k: string]: unknown;
}

export interface CvrCompany {
  vat: number;
  name: string;
  address?: string | null;
  zipcode?: number | string | null;
  city?: string | null;
  phone?: string | null;
  email?: string | null;
  startdate?: string | null;
  enddate?: string | null;
  employees?: number | null;
  industrycode?: number | null;
  industrydesc?: string | null;
  companydesc?: string | null;
  companytypeshort?: string | null;
  status?: string | null;
  bankrupt?: boolean;
  protected?: boolean;
  direktion?: CvrPerson[];
  ejere?: CvrPerson[];
  p_units?: { name?: string; address?: string; city?: string; employees?: number | null }[];
  [k: string]: unknown;
}

export interface CvrFuzzyHit {
  name: string;
  cvr_number: number;
  industrycode?: number;
  industrytext?: string;
  konkurskarantaene?: unknown[];
}

export class CvrClient {
  constructor(private readonly fetchImpl: typeof fetch = fetch) {}

  private async get<T>(path: string): Promise<T> {
    const res = await this.fetchImpl(`${BASE}${path}`, {
      headers: { accept: 'application/json', 'user-agent': UA },
      signal: AbortSignal.timeout(12_000),
    });
    if (res.status === 404) throw new Error('CVR record not found.');
    if (!res.ok) throw new Error(`CVR API answered HTTP ${res.status}`);
    return (await res.json()) as T;
  }

  async lookup(cvr: string): Promise<CvrCompany> {
    const clean = cvr.replace(/\D/g, '');
    if (!/^\d{8}$/.test(clean)) throw new Error(`"${cvr}" is not a valid 8-digit Danish CVR number.`);
    return this.get<CvrCompany>(`/${clean}`);
  }

  async searchByName(name: string): Promise<CvrFuzzyHit[]> {
    const q = name.trim();
    if (!q) throw new Error('Company name must not be empty.');
    return this.get<CvrFuzzyHit[]>(`/search/fuzzy/${encodeURIComponent(q)}`);
  }

  async searchByAddress(address: string): Promise<CvrCompany[]> {
    const q = address.trim();
    if (!q) throw new Error('Address must not be empty.');
    return this.get<CvrCompany[]>(`/search/address?address=${encodeURIComponent(q)}`);
  }
}

export function renderCompany(c: CvrCompany): string {
  const addr = [c.address, [c.zipcode, c.city].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  const lines: (string | undefined)[] = [
    `# ${c.name} (CVR ${c.vat})`,
    `Status: ${c.status ?? '?'}${c.bankrupt ? ' [BANKRUPT]' : ''} | Type: ${c.companydesc ?? c.companytypeshort ?? '?'}`,
    addr ? `Address: ${addr}` : undefined,
    c.industrydesc ? `Industry: ${c.industrydesc} (${c.industrycode ?? ''})` : undefined,
    c.startdate ? `Founded: ${c.startdate}${c.enddate ? ` | Ended: ${c.enddate}` : ''}` : undefined,
    c.employees !== null && c.employees !== undefined ? `Employees: ${c.employees}` : undefined,
    c.phone || c.email ? `Contact: ${[c.phone ? `tel ${c.phone}` : undefined, c.email].filter(Boolean).join(' | ')}` : undefined,
    `Marketing protection (Reklamebeskyttelse): ${c.protected ? 'YES (do not use for direct marketing)' : 'No'}`,
  ];
  if (c.direktion?.length) {
    lines.push(`Management: ${c.direktion.map((d) => d.name ?? JSON.stringify(d)).join(', ')}`);
  }
  if (c.ejere?.length) {
    lines.push(
      `Owners: ${c.ejere.map((e) => `${e.name ?? '?'}${e.ownership_range ? ` (${e.ownership_range})` : ''}`).join(', ')}`,
    );
  }
  if (c.p_units?.length) {
    lines.push(`Production units (P-enheder): ${c.p_units.length}`);
  }
  return lines.filter(Boolean).join('\n');
}
