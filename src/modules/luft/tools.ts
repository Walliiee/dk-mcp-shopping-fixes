/**
 * Niche Danish module: Pollen (birk, græs, el, bynke), European Air Quality (AQI / PM2.5),
 * and Danish sunrise/sunset/daylight & UV index.
 */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { fail, ok } from '../../core/result.js';
import { VejrClient } from '../vejr/client.js';

const AQI_URL = 'https://air-quality-api.open-meteo.com/v1/air-quality';
const SUN_URL = 'https://api.open-meteo.com/v1/forecast';

function aqiLabel(aqi: number | null | undefined): string {
  if (aqi == null) return '?';
  if (aqi <= 20) return `${aqi} (God)`;
  if (aqi <= 40) return `${aqi} (Rimelig)`;
  if (aqi <= 60) return `${aqi} (Moderat)`;
  if (aqi <= 80) return `${aqi} (Dårlig)`;
  return `${aqi} (Meget dårlig)`;
}

export function registerLuftTools(
  server: McpServer,
  vejr: VejrClient = new VejrClient(),
  fetchImpl: typeof fetch = fetch,
): void {
  server.registerTool(
    'dk_pollen_aqi',
    {
      title: 'Danish pollen, air quality & daylight (Solopgang/Solnedgang)',
      description:
        'Live Danish pollen counts (birk/birch, græs/grass, el/alder, bynke/mugwort), European Air Quality Index (PM2.5), plus today\'s exact Danish sunrise, sunset, daylight length, and max UV index.',
      inputSchema: {
        place: z.string().trim().min(1).default('København').describe('Danish city or address, e.g. "København", "Aarhus", "Odense"'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ place }) => {
      try {
        const loc = await vejr.resolvePlace(place);
        const aqiQs = new URLSearchParams({
          latitude: String(loc.lat),
          longitude: String(loc.lon),
          current: 'european_aqi,pm2_5,birch_pollen,grass_pollen,alder_pollen,mugwort_pollen',
          timezone: 'Europe/Copenhagen',
        });
        const sunQs = new URLSearchParams({
          latitude: String(loc.lat),
          longitude: String(loc.lon),
          daily: 'sunrise,sunset,daylight_duration,uv_index_max',
          forecast_days: '2',
          timezone: 'Europe/Copenhagen',
        });
        const [aqiSettled, sunSettled] = await Promise.allSettled([
          fetchImpl(`${AQI_URL}?${aqiQs}`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(12_000) }),
          fetchImpl(`${SUN_URL}?${sunQs}`, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(12_000) }),
        ]);
        if (aqiSettled.status !== 'fulfilled') throw aqiSettled.reason;
        const aqiRes = aqiSettled.value;
        if (!aqiRes.ok) throw new Error(`Air Quality API answered HTTP ${aqiRes.status}`);
        const aqiData = (await aqiRes.json()) as {
          current?: {
            time?: string;
            european_aqi?: number | null;
            pm2_5?: number | null;
            birch_pollen?: number | null;
            grass_pollen?: number | null;
            alder_pollen?: number | null;
            mugwort_pollen?: number | null;
          };
        };
        const sunData =
          sunSettled.status === 'fulfilled' && sunSettled.value.ok
            ? ((await sunSettled.value.json().catch(() => undefined)) as
                | {
                    daily?: { time?: string[]; sunrise?: string[]; sunset?: string[]; daylight_duration?: number[]; uv_index_max?: number[] };
                  }
                | undefined)
            : undefined;

        const c = aqiData.current;
        const d = sunData?.daily;
        const totalMins = d?.daylight_duration?.[0] != null ? Math.round(d.daylight_duration[0] / 60) : undefined;
        const hrs = totalMins !== undefined ? `${Math.floor(totalMins / 60)}t ${totalMins % 60}m` : undefined;
        const fmtPollen = (v: number | null | undefined) => (typeof v === 'number' && Number.isFinite(v) ? String(v) : 'n/a');
        const lines = [
          `Pollen, air quality & daylight — ${loc.name} (${c?.time ?? 'now'}):`,
          `- Air quality (EAQI): ${aqiLabel(c?.european_aqi)}${c?.pm2_5 != null ? ` | PM2.5: ${c.pm2_5} µg/m³` : ''}`,
          `- Pollen (grains/m³): Birk ${fmtPollen(c?.birch_pollen)} | Græs ${fmtPollen(c?.grass_pollen)} | El ${fmtPollen(c?.alder_pollen)} | Bynke ${fmtPollen(c?.mugwort_pollen)}`,
          d?.sunrise?.[0] && d?.sunset?.[0]
            ? `- Daylight (${d.time?.[0]}): Solopgang ${d.sunrise[0].slice(11)} · Solnedgang ${d.sunset[0].slice(11)}${hrs ? ` (${hrs})` : ''}${d.uv_index_max?.[0] != null ? ` · Max UV ${d.uv_index_max[0]}` : ''}`
            : undefined,
        ];
        return ok(lines.filter(Boolean).join('\n'));
      } catch (e) {
        return fail(e);
      }
    },
  );
}
