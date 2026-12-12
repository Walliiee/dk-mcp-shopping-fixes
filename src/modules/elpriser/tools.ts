/** MCP tools for Danish electricity spot prices (public, zero-PII). */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { copenhagenYmd } from '../../core/format.js';
import { fail, ok } from '../../core/result.js';
import { ElpriserClient, PriceArea, findCheapestWindow, formatHourShort, renderPrices } from './client.js';

function currentCopenhagenHourDk(now: Date = new Date()): string {
  const ymd = copenhagenYmd(now);
  const hour = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Copenhagen',
    hour: '2-digit',
    hour12: false,
  }).format(now);
  return `${ymd}T${hour}:00:00`;
}

export function registerElpriserTools(server: McpServer, client: ElpriserClient = new ElpriserClient()): void {
  server.registerTool(
    'elpriser_today',
    {
      title: 'Danish electricity spot prices (today & tomorrow)',
      description:
        'Hourly Danish electricity spot prices in DKK/kWh from Energinet Energi Data Service (excl. grid tariffs and VAT). ' +
        'DK1 = West of Great Belt (Jylland & Fyn), DK2 = East of Great Belt (Sjælland & Bornholm). Tomorrow is usually published after 13:00 Copenhagen time.',
      inputSchema: {
        area: z.enum(['DK1', 'DK2']).default('DK2').describe('DK1 (West / Jylland & Fyn) or DK2 (East / Sjælland & Bornholm)'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ area }) => {
      try {
        const prices = await client.todayAndTomorrow(area as PriceArea);
        return ok(renderPrices(area as PriceArea, prices));
      } catch (e) {
        return fail(e);
      }
    },
  );

  server.registerTool(
    'elpriser_cheapest',
    {
      title: 'Cheapest upcoming electricity window',
      description:
        'Find the cheapest contiguous N-hour window for running appliances or charging an EV in Denmark (DK1 or DK2), starting from the current hour.',
      inputSchema: {
        area: z.enum(['DK1', 'DK2']).default('DK2'),
        hours: z.number().int().min(1).max(12).default(2).describe('Number of consecutive hours needed (default 2)'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ area, hours }) => {
      try {
        const prices = await client.todayAndTomorrow(area as PriceArea);
        const nowKey = currentCopenhagenHourDk();
        const best = findCheapestWindow(prices, hours, nowKey);
        if (!best) return ok(`Not enough upcoming hourly prices available for a ${hours}-hour window in ${area}.`);
        const fmt = (n: number) => `${n.toFixed(2).replace('.', ',')} kr/kWh`;
        return ok(
          [
            `Cheapest ${hours}-hour window in ${area} (pure spot price excl. tariffs/VAT):`,
            `${formatHourShort(best.startHourDk)} → ${formatHourShort(best.endHourDk)} (avg ${fmt(best.avgDkkPerKwh)})`,
            '',
            ...best.slots.map((s) => `- ${formatHourShort(s.hourDk)}: ${fmt(s.dkkPerKwh)}`),
          ].join('\n'),
        );
      } catch (e) {
        return fail(e);
      }
    },
  );

  server.registerTool(
    'elpriser_greenest',
    {
      title: 'Danish electricity CO2 intensity (greenest hours)',
      description:
        'Live & upcoming CO2 emission prognosis (g CO2/kWh) for Denmark (DK1 or DK2) from Energinet CO2EmisProg, showing the greenest hours right now.',
      inputSchema: {
        area: z.enum(['DK1', 'DK2']).default('DK2'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ area }) => {
      try {
        const filter = encodeURIComponent(JSON.stringify({ PriceArea: [area] }));
        const url = `https://api.energidataservice.dk/dataset/CO2EmisProg?filter=${filter}&sort=Minutes5DK%20DESC&limit=144`;
        const res = await fetch(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(12_000) });
        if (!res.ok) throw new Error(`Energinet CO2EmisProg answered HTTP ${res.status}`);
        const data = (await res.json()) as { records?: { Minutes5DK?: string; CO2Emission?: number }[] };
        const buckets = new Map<string, { sum: number; count: number }>();
        for (const r of data.records ?? []) {
          if (!r.Minutes5DK || typeof r.CO2Emission !== 'number') continue;
          const h = `${r.Minutes5DK.slice(0, 13)}:00:00`;
          const b = buckets.get(h) ?? { sum: 0, count: 0 };
          b.sum += r.CO2Emission;
          b.count += 1;
          buckets.set(h, b);
        }
        const hourly = Array.from(buckets.entries())
          .map(([hourDk, b]) => ({ hourDk, gCo2: Math.round(b.sum / b.count) }))
          .sort((a, b) => a.hourDk.localeCompare(b.hourDk));
        if (!hourly.length) return ok(`No CO2 prognosis returned for ${area}.`);
        const greenest = [...hourly].sort((a, b) => a.gCo2 - b.gCo2)[0]!;
        return ok(
          [
            `Energinet CO2 prognosis for ${area} (${hourly.length} hours):`,
            `Greenest hour: ${formatHourShort(greenest.hourDk)} (${greenest.gCo2} g CO2/kWh)`,
            '',
            ...hourly.map((x) => `- ${formatHourShort(x.hourDk)}: ${x.gCo2} g CO2/kWh`),
          ].join('\n'),
        );
      } catch (e) {
        return fail(e);
      }
    },
  );
}
