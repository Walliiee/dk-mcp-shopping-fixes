/**
 * Statstidende (Civilstyrelsen / Ministry of Justice) official Danish gazette client.
 * Fetches the live latest publication overview (bankruptcies/konkursboer, compulsory
 * auctions/tvangsauktioner, probate proklama, company notices) and official sections
 * directly from `https://www.statstidende.dk/api/...`.
 * Zero API key, zero login, zero PII.
 */

import { setBoundedCache, withTimeoutInit } from '../../core/http-guard.js';

const STATSTIDENDE_BASE = 'https://www.statstidende.dk';
const UA = 'dk-mcp/0.2 (+https://dkmcp.dk)';
const CACHE_TTL_MS = 15 * 60_000;

export interface StatstidendeMessageType {
  id: number;
  name: string;
  publicKey?: string;
}

export interface StatstidendeSection {
  id: number;
  name: string;
  messageTypes: StatstidendeMessageType[];
}

export interface StatstidendeEdition {
  date: string;
  number: number;
  fileId?: string;
  totalNotices: number;
  sections: { sectionId: number; sectionName: string; count: number; searchUrl: string }[];
  topMessageTypes: { name: string; count: number; sectionName?: string }[];
  editionUrl: string;
}

interface RawSection {
  id?: number;
  name?: string;
  messageTypes?: { id?: number; name?: string; publicKey?: string; isDisabled?: boolean }[];
}

interface RawLatestPublication {
  date?: string;
  number?: number;
  fileId?: string;
  sectionCounts?: Record<string, number | string>;
  topMessageTypeCounts?: { name?: string; count?: number; sectionId?: number }[];
}

export class StatstidendeClient {
  private cache = new Map<string, { at: number; value: unknown }>();

  constructor(private readonly fetchImpl: typeof fetch = fetch) {}

  private async fetchJson<T>(path: string): Promise<T> {
    const hit = this.cache.get(path);
    if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.value as T;

    const res = await this.fetchImpl(
      `${STATSTIDENDE_BASE}${path}`,
      withTimeoutInit({ headers: { 'user-agent': UA, accept: 'application/json' } }),
    );
    if (!res.ok) throw new Error(`Statstidende answered HTTP ${res.status}`);
    const data = (await res.json()) as T;
    setBoundedCache(this.cache, path, { at: Date.now(), value: data }, 32);
    return data;
  }

  async getSections(): Promise<StatstidendeSection[]> {
    const raw = await this.fetchJson<RawSection[]>('/api/section');
    return (Array.isArray(raw) ? raw : [])
      .filter((s) => typeof s.id === 'number' && typeof s.name === 'string')
      .map((s) => ({
        id: s.id!,
        name: s.name!,
        messageTypes: (s.messageTypes ?? [])
          .filter((m) => !m.isDisabled && typeof m.id === 'number' && typeof m.name === 'string')
          .map((m) => ({ id: m.id!, name: m.name!, publicKey: m.publicKey })),
      }));
  }

  async getLatestEdition(): Promise<StatstidendeEdition> {
    const [pub, sections] = await Promise.all([
      this.fetchJson<RawLatestPublication>('/api/Publication/GetLatestPublication'),
      this.getSections(),
    ]);

    const nameById = new Map(sections.map((s) => [s.id, s.name]));
    const date = (pub.date ?? '').slice(0, 10) || 'ukendt dato';
    const sectionRows: StatstidendeEdition['sections'] = [];
    let totalNotices = 0;

    for (const [k, v] of Object.entries(pub.sectionCounts ?? {})) {
      if (k === '$id') continue;
      const sectionId = Number(k);
      const count = typeof v === 'number' ? v : Number(v);
      if (!Number.isFinite(sectionId) || !Number.isFinite(count)) continue;
      totalNotices += count;
      sectionRows.push({
        sectionId,
        sectionName: nameById.get(sectionId) ?? `Sektion ${sectionId}`,
        count,
        searchUrl: `${STATSTIDENDE_BASE}/messages?s=${sectionId}`,
      });
    }
    sectionRows.sort((a, b) => b.count - a.count);

    const topMessageTypes = (pub.topMessageTypeCounts ?? [])
      .filter((m) => m.name && typeof m.count === 'number')
      .slice(0, 10)
      .map((m) => ({
        name: m.name!,
        count: m.count!,
        sectionName: m.sectionId !== undefined ? nameById.get(m.sectionId) : undefined,
      }));

    return {
      date,
      number: pub.number ?? 0,
      fileId: pub.fileId,
      totalNotices,
      sections: sectionRows,
      topMessageTypes,
      editionUrl: `${STATSTIDENDE_BASE}/messages`,
    };
  }
}
