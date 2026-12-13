/**
 * Official Danish Legislation via Retsinformation.dk (zero API key, zero login).
 * Search: https://www.retsinformation.dk/api/documentsearch
 * Full statutory XML: https://www.retsinformation.dk{retsinfoLink}/xml
 */

import { fetchWithRedirectGuard } from '../../core/http-guard.js';

const BASE = 'https://www.retsinformation.dk';
const RETSINFO_HOST_RE = /^www\.retsinformation\.dk$/;
const UA = 'dk-mcp/0.1 (+https://dkmcp.dk)';

export interface LoveHit {
  id: number;
  shortName: string;
  title: string;
  popularTitle?: string;
  ressortName?: string;
  documentType?: string;
  isHistoryFlag?: boolean;
  retsinfoLink: string;
  offentliggoerelsesDato?: string;
}

export interface ParsedParagraf {
  number: string;
  label: string;
  text: string;
}

function safeCodePoint(cp: number, fallback: string): string {
  return Number.isInteger(cp) && cp >= 0 && cp <= 0x10ffff ? String.fromCodePoint(cp) : fallback;
}

function decodeXmlEntities(s: string): string {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (m, n) => safeCodePoint(Number(n), m))
    .replace(/&#x([0-9a-fA-F]+);/g, (m, h) => safeCodePoint(parseInt(h, 16), m))
    .replace(/&amp;/g, '&');
}

function stripXmlTags(s: string): string {
  return decodeXmlEntities(
    s
      .replace(/\r/g, '')
      .replace(/<\/(Linea|Stk|Exitus|Indentatio)>/g, '\n')
      .replace(/<[^>]+>/g, '')
      .split('\n')
      .map((line) => line.replace(/[ \t]+/g, ' ').trim())
      .filter(Boolean)
      .join('\n'),
  );
}

export function parseParagraffer(xml: string): ParsedParagraf[] {
  const out: ParsedParagraf[] = [];
  const re = /<Paragraf\b[^>]*>([\s\S]*?)<\/Paragraf>/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(xml)) !== null) {
    const block = m[1]!;
    const expMatch = block.match(/<Explicatus>([\s\S]*?)<\/Explicatus>/);
    const label = expMatch ? stripXmlTags(expMatch[1]!).replace(/\s+/g, ' ') : '';
    const numMatch = label.match(/§\s*([0-9]+(?:\s*[a-zæøå]{1,2})?)/i);
    const number = numMatch ? numMatch[1]!.replace(/\s+/g, '').toLowerCase() : label;
    const text = stripXmlTags(block);
    if (text) out.push({ number, label: label || `§ ${number}`, text });
  }
  return out;
}

/**
 * Retsinformation's `t=` parameter treats plain spaces as OR, so multi-word queries
 * like "asbest bygninger" match thousands of unrelated building regulations.
 * Joining terms with `AND` (when the caller did not specify boolean operators or quotes)
 * keeps all results relevant to every term.
 */
export function buildRetsinfoQuery(query: string): string {
  const trimmed = query.trim();
  if (!trimmed) return trimmed;
  if (/[+"']|\b(AND|OR|NOT)\b/.test(trimmed)) return trimmed;
  const words = trimmed.split(/\s+/).filter(Boolean);
  return words.length >= 2 ? words.join(' AND ') : trimmed;
}

export class LoveClient {
  constructor(private readonly fetchImpl: typeof fetch = fetch) {}

  private async runSearch(tParam: string, includeHistory: boolean, limit: number): Promise<{ total: number; documents: LoveHit[] }> {
    const qs = new URLSearchParams({
      t: tParam,
      ps: String(Math.min(Math.max(limit * 2, 10), 40)),
    });
    if (!includeHistory) qs.set('h', 'false');
    const res = await this.fetchImpl(`${BASE}/api/documentsearch?${qs}`, {
      headers: { 'user-agent': UA, accept: 'application/json' },
      signal: AbortSignal.timeout(12_000),
    });
    if (!res.ok) throw new Error(`Retsinformation search answered HTTP ${res.status}`);
    const data = (await res.json()) as { resultCount?: number; documents?: LoveHit[] };
    let docs = data.documents ?? [];
    if (!includeHistory) docs = docs.filter((d) => !d.isHistoryFlag);
    return { total: data.resultCount ?? docs.length, documents: docs.slice(0, limit) };
  }

  async search(query: string, includeHistory = false, limit = 8): Promise<{ total: number; documents: LoveHit[] }> {
    const raw = query.trim();
    const narrowed = buildRetsinfoQuery(raw);
    const primary = await this.runSearch(narrowed, includeHistory, limit);
    if (primary.documents.length > 0 || narrowed === raw) {
      return primary;
    }
    return this.runSearch(raw, includeHistory, limit);
  }

  async fetchXml(eliLink: string): Promise<{ url: string; title: string; paragraffer: ParsedParagraf[] }> {
    const cleanPath = eliLink
      .trim()
      .replace(/^https?:\/\/www\.retsinformation\.dk/i, '')
      .replace(/\/xml\/?$/i, '')
      .replace(/\/+$/, '');
    if (!/^\/eli\/[a-z0-9/_-]+$/i.test(cleanPath) || cleanPath.includes('..') || cleanPath.includes('//')) {
      throw new Error(`Expected an ELI link starting with "/eli/" (from love_search), got "${eliLink}".`);
    }
    const { res } = await fetchWithRedirectGuard(
      this.fetchImpl,
      `${BASE}${cleanPath}/xml`,
      { headers: { 'user-agent': UA, accept: 'application/xml, text/xml' } },
      { allowedHostPattern: RETSINFO_HOST_RE, label: 'Retsinformation', timeoutMs: 12_000 },
    );
    if (!res.ok) throw new Error(`Retsinformation XML (${cleanPath}) answered HTTP ${res.status}`);
    const xml = await res.text();
    const titleMatch =
      xml.match(/<DocumentTitle>([\s\S]*?)<\/DocumentTitle>/) ??
      xml.match(/<TitelGruppe>[\s\S]*?<Titel>([\s\S]*?)<\/Titel>/) ??
      xml.match(/<ShortTitle>([\s\S]*?)<\/ShortTitle>/) ??
      xml.match(/<Title>([\s\S]*?)<\/Title>/);
    const title = titleMatch ? stripXmlTags(titleMatch[1]!).replace(/\n+/g, ' ') : cleanPath;
    return {
      url: `${BASE}${cleanPath}`,
      title,
      paragraffer: parseParagraffer(xml),
    };
  }
}
