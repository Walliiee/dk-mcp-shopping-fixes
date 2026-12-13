/**
 * Danish public sector tenders via EU TED (Tenders Electronic Daily) v3 Search API,
 * scoped strictly to Danish contracting authorities (`buyer-country IN (DNK)`).
 * Pairs with udbud.dk for Danish freelancers, agencies, and B2B suppliers.
 * Zero API key, zero login, zero PII.
 */

import { setBoundedCache, withTimeoutInit } from '../../core/http-guard.js';

const TED_API = 'https://api.ted.europa.eu/v3/notices/search';
const UA = 'dk-mcp/0.2 (+https://dkmcp.dk)';
const CACHE_TTL_MS = 15 * 60_000;

export interface DanishTender {
  publicationNumber: string;
  title: string;
  buyer: string;
  publicationDate?: string;
  deadline?: string;
  cpvCodes: string[];
  city?: string;
  tedUrl: string;
  udbudUrl: string;
}

interface RawTedNotice {
  'publication-number'?: string;
  'notice-title'?: Record<string, string | string[]>;
  'buyer-name'?: Record<string, string | string[]>;
  'publication-date'?: string;
  'deadline-receipt-tender-date-lot'?: string | string[];
  'classification-cpv'?: string | string[];
  'place-of-performance-city-lot'?: string | string[];
}

function pickLocalized(obj?: Record<string, string | string[]>): string | undefined {
  if (!obj) return undefined;
  for (const lang of ['dan', 'eng', 'mul']) {
    const v = obj[lang];
    if (typeof v === 'string' && v.trim()) return v.trim();
    if (Array.isArray(v) && v[0]?.trim()) return v[0].trim();
  }
  for (const v of Object.values(obj)) {
    if (typeof v === 'string' && v.trim()) return v.trim();
    if (Array.isArray(v) && v[0]?.trim()) return v[0].trim();
  }
  return undefined;
}

function firstStr(v?: string | string[]): string | undefined {
  if (typeof v === 'string') return v.trim() || undefined;
  if (Array.isArray(v)) return v.find((x) => typeof x === 'string' && x.trim())?.trim();
  return undefined;
}

function sanitizeTedToken(s: string): string {
  return s.replace(/["\\()]/g, ' ').replace(/\s+/g, ' ').trim();
}

export class UdbudClient {
  private cache = new Map<string, { at: number; value: { total: number; items: DanishTender[] } }>();

  constructor(private readonly fetchImpl: typeof fetch = fetch) {}

  async search(opts: {
    query?: string;
    buyer?: string;
    activeOnly?: boolean;
    limit?: number;
  }): Promise<{ total: number; items: DanishTender[] }> {
    const limit = Math.min(Math.max(opts.limit ?? 10, 1), 25);
    const clauses: string[] = ['buyer-country IN (DNK)'];

    if (opts.query?.trim()) {
      const q = sanitizeTedToken(opts.query);
      if (q) clauses.push(`FT ~ "${q}"`);
    }
    if (opts.buyer?.trim()) {
      const b = sanitizeTedToken(opts.buyer);
      if (b) clauses.push(`buyer-name ~ "${b}"`);
    }

    const queryStr = clauses.join(' AND ');
    const key = `${queryStr}:${opts.activeOnly !== false}:${limit}`;
    const hit = this.cache.get(key);
    if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.value;

    const payload: Record<string, unknown> = {
      query: queryStr,
      fields: [
        'publication-number',
        'notice-title',
        'buyer-name',
        'publication-date',
        'deadline-receipt-tender-date-lot',
        'classification-cpv',
        'place-of-performance-city-lot',
      ],
      limit,
      page: 1,
      scope: opts.activeOnly === false ? 'ALL' : 'ACTIVE',
      onlyLatestVersions: true,
    };

    const res = await this.fetchImpl(
      TED_API,
      withTimeoutInit({
        method: 'POST',
        headers: { 'user-agent': UA, 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify(payload),
      }),
    );
    if (!res.ok) throw new Error(`EU TED API answered HTTP ${res.status}`);
    const body = (await res.json()) as { totalNoticeCount?: number; notices?: RawTedNotice[] };
    const items: DanishTender[] = (body.notices ?? []).map((n) => {
      const pubNo = n['publication-number'] ?? '';
      const rawCpv = n['classification-cpv'];
      const cpvCodes = Array.isArray(rawCpv) ? rawCpv.slice(0, 4) : rawCpv ? [rawCpv] : [];
      const title = pickLocalized(n['notice-title']) ?? `Offentligt udbud ${pubNo}`;
      return {
        publicationNumber: pubNo,
        title,
        buyer: pickLocalized(n['buyer-name']) ?? 'Dansk ordregiver',
        publicationDate: n['publication-date']?.slice(0, 10),
        deadline: firstStr(n['deadline-receipt-tender-date-lot'])?.slice(0, 10),
        cpvCodes,
        city: firstStr(n['place-of-performance-city-lot']),
        tedUrl: `https://ted.europa.eu/da/notice/-/detail/${encodeURIComponent(pubNo)}`,
        udbudUrl: `https://udbud.dk/da/soeg-udbud?q=${encodeURIComponent(pubNo || title.slice(0, 40))}`,
      };
    });

    const out = { total: body.totalNoticeCount ?? items.length, items };
    setBoundedCache(this.cache, key, { at: Date.now(), value: out }, 128);
    return out;
  }
}
