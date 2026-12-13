/**
 * Danish medicine & pharmacy information via Min.Medicin.dk (Dansk Lægemiddel Information A/S).
 * Uses the public JSON search endpoint (`/Webservices/Search/JSONSearchResult.aspx?param=...`)
 * and structured preparation pages (`/Medicin/Praeparater/<id>`) with strict host allowlisting.
 * Zero API key, zero login, zero PII.
 */

import { assertHttpsAllowedHost, setBoundedCache, withTimeoutInit } from '../../core/http-guard.js';

const MEDICIN_ORIGIN = 'https://min.medicin.dk';
const MEDICIN_HOST_RE = /^min\.medicin\.dk$/i;
const UA = 'dk-mcp/0.2 (+https://dkmcp.dk)';
const CACHE_TTL_MS = 30 * 60_000;

export interface MedicinHit {
  id: string;
  title: string;
  kind?: string;
  path: string;
  url: string;
}

export interface MedicinDetail {
  id: string;
  title: string;
  activeSubstance?: string;
  pregnancy?: string;
  breastfeeding?: string;
  alcohol?: string;
  doping?: string;
  bloodDonor?: string;
  usesSummary?: string;
  url: string;
  medicinpriserUrl: string;
}

function decodeMedicinTitle(raw: string): { title: string; kind?: string } {
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    // Some legacy ASP.NET responses use ISO-8859-1 %E6/%F8/%E5 sequences
    decoded = raw
      .replace(/%E6/gi, 'æ')
      .replace(/%F8/gi, 'ø')
      .replace(/%E5/gi, 'å')
      .replace(/%C6/gi, 'Æ')
      .replace(/%D8/gi, 'Ø')
      .replace(/%C5/gi, 'Å')
      .replace(/%20/g, ' ')
      .replace(/%3C/gi, '<')
      .replace(/%3E/gi, '>')
      .replace(/%3D/gi, '=')
      .replace(/%27/g, "'")
      .replace(/%28/g, '(')
      .replace(/%29/g, ')')
      .replace(/%2C/gi, ',');
  }
  const kindMatch = decoded.match(/ui-sugg-added-text[^>]*>\s*\(([^)]+)\)/i);
  const clean = decoded
    .replace(/<span[^>]*ui-sugg-added-text[^>]*>[\s\S]*?<\/span>/gi, '')
    .replace(/<[^>]+>/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  return { title: clean || raw, kind: kindMatch?.[1]?.trim() };
}

function stripTags(html: string): string {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&reg;/gi, '®')
    .replace(/&quot;/gi, '"')
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number.parseInt(d, 10)))
    .replace(/\s+/g, ' ')
    .trim();
}

export function parseMedicinDetailHtml(id: string, html: string): MedicinDetail {
  const clean = stripTags(html);
  const titleMatch = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) ?? html.match(/<title>([^<]+)<\/title>/i);
  const title = titleMatch ? stripTags(titleMatch[1]!).replace(/\?\s*-\s*Find information på Medicin\.dk/i, '').trim() : `Præparat ${id}`;

  const grab = (label: string): string | undefined => {
    const re = new RegExp(`${label}:\\s*([^.]{3,160}\\.?)`, 'i');
    const m = clean.match(re);
    return m?.[1]?.replace(/\s*Se mere\s*$/i, '').trim() || undefined;
  };

  const usesMatch = clean.match(/bruges mod\s+([^]{20,420}?)(?:Virksomme stoffer|Bivirkninger|Dosering|Hvordan virker)/i);
  const activeMatch = clean.match(/Virksomme stoffer?:?\s+([A-ZÆØÅa-zæøå0-9 ,.-]{3,120})/i);

  return {
    id,
    title,
    activeSubstance: activeMatch?.[1]?.trim(),
    pregnancy: grab('Graviditet'),
    breastfeeding: grab('Amning'),
    alcohol: grab('Alkohol'),
    doping: grab('Doping'),
    bloodDonor: grab('Bloddonor'),
    usesSummary: usesMatch?.[1]?.trim().slice(0, 320),
    url: `${MEDICIN_ORIGIN}/Medicin/Praeparater/${id}`,
    medicinpriserUrl: `https://www.medicinpriser.dk/default.aspx?id=10`,
  };
}

export class MedicinClient {
  private cache = new Map<string, { at: number; value: unknown }>();

  constructor(private readonly fetchImpl: typeof fetch = fetch) {}

  async search(query: string, limit = 10): Promise<MedicinHit[]> {
    const clean = query.trim();
    if (!clean) return [];
    const key = `s:${clean.toLowerCase()}:${limit}`;
    const hit = this.cache.get(key);
    if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.value as MedicinHit[];

    const url = `${MEDICIN_ORIGIN}/Webservices/Search/JSONSearchResult.aspx?param=${encodeURIComponent(clean)}`;
    const res = await this.fetchImpl(
      url,
      withTimeoutInit({ headers: { 'user-agent': UA, accept: 'application/json' } }),
    );
    if (!res.ok) throw new Error(`Min.Medicin.dk answered HTTP ${res.status}`);
    const body = (await res.json()) as { results?: { title?: string; url?: string }[] };
    const seen = new Set<string>();
    const out: MedicinHit[] = [];

    for (const r of body.results ?? []) {
      if (!r.title || !r.url) continue;
      const { title, kind } = decodeMedicinTitle(r.title);
      const idMatch = r.url.match(/\/Praeparater\/(\d+)/i);
      const id = idMatch?.[1] ?? r.url;
      const dedupeKey = `${title.toLowerCase()}|${r.url}`;
      if (seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);
      const fullUrl = r.url.startsWith('http') ? r.url : `${MEDICIN_ORIGIN}${r.url.startsWith('/') ? '' : '/'}${r.url}`;
      out.push({ id, title, kind, path: r.url, url: fullUrl });
      if (out.length >= Math.min(Math.max(limit, 1), 20)) break;
    }

    setBoundedCache(this.cache, key, { at: Date.now(), value: out }, 128);
    return out;
  }

  async getPreparation(idOrQuery: string): Promise<MedicinDetail | undefined> {
    let id = /^\d+$/.test(idOrQuery.trim()) ? idOrQuery.trim() : undefined;
    if (!id) {
      const hits = await this.search(idOrQuery, 5);
      const prep = hits.find((h) => /^\d+$/.test(h.id));
      id = prep?.id;
    }
    if (!id) return undefined;

    const key = `d:${id}`;
    const hit = this.cache.get(key);
    if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.value as MedicinDetail;

    const target = assertHttpsAllowedHost(`${MEDICIN_ORIGIN}/Medicin/Praeparater/${id}`, MEDICIN_HOST_RE, 'Min.Medicin.dk');
    const res = await this.fetchImpl(
      target.href,
      withTimeoutInit({ headers: { 'user-agent': UA, accept: 'text/html' } }),
    );
    if (res.status === 404) return undefined;
    if (!res.ok) throw new Error(`Min.Medicin.dk answered HTTP ${res.status}`);
    const detail = parseMedicinDetailHtml(id, await res.text());
    setBoundedCache(this.cache, key, { at: Date.now(), value: detail }, 128);
    return detail;
  }
}
