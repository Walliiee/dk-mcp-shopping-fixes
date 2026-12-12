/**
 * Public Danish electricity spot prices via Energinet's official Energi Data Service API.
 * Uses the live `DayAheadPrices` dataset (which replaced `Elspotprices` in Oct 2025)
 * and aggregates 15-minute intervals into clean hourly DKK/kWh averages.
 * No API key, no login, zero PII — safe for both local use and hosted read-only mode.
 */

import { copenhagenYmd } from '../../core/format.js';
import { setBoundedCache, withTimeoutInit } from '../../core/http-guard.js';

const ENDPOINT = 'https://api.energidataservice.dk/dataset/DayAheadPrices';
const CACHE_TTL_MS = 15 * 60_000;

export type PriceArea = 'DK1' | 'DK2';

export interface HourlyPrice {
  hourDk: string; // e.g. "2026-12-11T14:00:00"
  hourUtc: string;
  priceArea: PriceArea;
  dkkPerKwh: number;
  eurPerMwh?: number;
}

interface ApiRecord {
  TimeUTC?: string;
  TimeDK?: string;
  PriceArea?: string;
  DayAheadPriceDKK?: number | null;
  DayAheadPriceEUR?: number | null;
}

interface CacheEntry {
  at: number;
  records: HourlyPrice[];
}

/** Aggregate 15-minute DayAheadPrices slots into hourly DKK/kWh averages. */
export function aggregateHourly(area: PriceArea, raw: ApiRecord[]): HourlyPrice[] {
  const buckets = new Map<string, { hourUtc: string; sumDkk: number; sumEur: number; eurCount: number; count: number }>();
  for (const r of raw) {
    if (!r.TimeDK || typeof r.DayAheadPriceDKK !== 'number') continue;
    const hourDk = `${r.TimeDK.slice(0, 13)}:00:00`;
    const hourUtc = r.TimeUTC ? `${r.TimeUTC.slice(0, 13)}:00:00` : '';
    const b = buckets.get(hourDk) ?? { hourUtc, sumDkk: 0, sumEur: 0, eurCount: 0, count: 0 };
    b.sumDkk += r.DayAheadPriceDKK;
    if (typeof r.DayAheadPriceEUR === 'number') {
      b.sumEur += r.DayAheadPriceEUR;
      b.eurCount += 1;
    }
    b.count += 1;
    buckets.set(hourDk, b);
  }
  return Array.from(buckets.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([hourDk, b]) => ({
      hourDk,
      hourUtc: b.hourUtc,
      priceArea: area,
      dkkPerKwh: Math.round((b.sumDkk / b.count / 1000) * 1000) / 1000,
      eurPerMwh: b.eurCount ? Math.round((b.sumEur / b.eurCount) * 100) / 100 : undefined,
    }));
}

export class ElpriserClient {
  private cache = new Map<string, CacheEntry>();

  constructor(private readonly fetchImpl: typeof fetch = fetch) {}

  async fetchPrices(area: PriceArea, startDate: string, endDate: string): Promise<HourlyPrice[]> {
    const key = `${area}:${startDate}:${endDate}`;
    const hit = this.cache.get(key);
    if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.records;

    const filter = JSON.stringify({ PriceArea: [area] });
    // 48 hours * 4 slots/hour = 192 slots max
    const url = `${ENDPOINT}?start=${encodeURIComponent(startDate)}&end=${encodeURIComponent(endDate)}&filter=${encodeURIComponent(filter)}&sort=TimeDK%20ASC&limit=250`;
    const res = await this.fetchImpl(url, withTimeoutInit({ headers: { accept: 'application/json' } }));
    if (!res.ok) throw new Error(`Energi Data Service answered HTTP ${res.status}`);
    const body = (await res.json()) as { records?: ApiRecord[] };
    const records = aggregateHourly(area, body.records ?? []);
    setBoundedCache(this.cache, key, { at: Date.now(), records }, 64);
    return records;
  }

  async todayAndTomorrow(area: PriceArea, now: Date = new Date()): Promise<HourlyPrice[]> {
    const start = copenhagenYmd(now);
    const endDate = new Date(now.getTime() + 48 * 3600_000);
    const end = copenhagenYmd(endDate);
    return this.fetchPrices(area, start, end);
  }
}

export interface CheapestWindow {
  startHourDk: string;
  endHourDk: string;
  hours: number;
  avgDkkPerKwh: number;
  slots: HourlyPrice[];
}

export function findCheapestWindow(prices: HourlyPrice[], hours: number, fromHourDk?: string): CheapestWindow | undefined {
  const filtered = fromHourDk ? prices.filter((p) => p.hourDk >= fromHourDk) : prices;
  if (filtered.length < hours || hours < 1) return undefined;
  let best: CheapestWindow | undefined;
  for (let i = 0; i <= filtered.length - hours; i++) {
    const slots = filtered.slice(i, i + hours);
    const avg = slots.reduce((s, x) => s + x.dkkPerKwh, 0) / hours;
    if (!best || avg < best.avgDkkPerKwh) {
      const last = slots[slots.length - 1]!;
      best = {
        startHourDk: slots[0]!.hourDk,
        endHourDk: nextHourLabel(last.hourDk),
        hours,
        avgDkkPerKwh: Math.round(avg * 1000) / 1000,
        slots,
      };
    }
  }
  return best;
}

function nextHourLabel(hourDk: string): string {
  const m = hourDk.match(/^(\d{4}-\d\d-\d\d)T(\d\d):(\d\d)/);
  if (!m) return hourDk;
  const h = (Number(m[2]) + 1) % 24;
  return `${m[1]}T${String(h).padStart(2, '0')}:${m[3]}:00`;
}

export function formatHourShort(hourDk: string): string {
  const m = hourDk.match(/^(\d{4})-(\d\d)-(\d\d)T(\d\d:\d\d)/);
  return m ? `${m[3]}/${m[2]} ${m[4]}` : hourDk;
}

export function renderPrices(area: PriceArea, prices: HourlyPrice[]): string {
  if (!prices.length) return `No spot prices returned for ${area}.`;
  const vals = prices.map((p) => p.dkkPerKwh);
  const min = Math.min(...vals);
  const max = Math.max(...vals);
  const avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  const fmt = (n: number) => `${n.toFixed(2).replace('.', ',')} kr/kWh`;
  const lines = [
    `Spot prices for ${area} (${prices.length} hours, pure spot price excl. tariffs/VAT):`,
    `Min: ${fmt(min)} | Avg: ${fmt(avg)} | Max: ${fmt(max)}`,
    '',
    ...prices.map((p) => `- ${formatHourShort(p.hourDk)}: ${fmt(p.dkkPerKwh)}`),
  ];
  return lines.join('\n');
}
