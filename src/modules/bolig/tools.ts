/** MCP tools for Danish housing market (Boligsiden) & BBR property register (zero-PII). */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { fail, ok } from '../../core/result.js';
import { BoligClient, formatAddressLine, formatDkk } from './client.js';

export function registerBoligTools(server: McpServer, client: BoligClient = new BoligClient()): void {
  server.registerTool(
    'bolig_search',
    {
      title: 'Search Danish homes for sale (Boligsiden)',
      description:
        'Search houses, apartments, terraced houses, sommerhuse, and andelsboliger for sale in Denmark via Boligsiden.dk. Filter by postcode, municipality, city, type, price, size, and rooms.',
      inputSchema: {
        zipCodes: z.string().optional().describe('Danish postcode(s), comma-separated, e.g. "2100" or "2100,2200"'),
        municipalities: z.string().optional().describe('Municipality name, e.g. "Aarhus", "København", "Odense"'),
        cities: z.string().optional().describe('City/postal district name, e.g. "København Ø", "Frederiksberg"'),
        addressTypes: z
          .string()
          .optional()
          .describe('Comma-separated types: villa/hus, condo/ejerlejlighed, rækkehus, sommerhus, andelsbolig'),
        priceMin: z.number().int().min(0).optional().describe('Minimum cash price in DKK'),
        priceMax: z.number().int().min(0).optional().describe('Maximum cash price in DKK'),
        areaMin: z.number().int().min(0).optional().describe('Minimum living area in m²'),
        areaMax: z.number().int().min(0).optional().describe('Maximum living area in m²'),
        roomsMin: z.number().int().min(1).optional().describe('Minimum number of rooms'),
        sortBy: z
          .enum(['price', 'perAreaPrice', 'livingArea', 'timeOnMarket', 'daysListed', 'lastPriceDropAt'])
          .optional()
          .describe('Sort field'),
        sortAscending: z.boolean().optional().describe('Sort ascending (true) or descending (false)'),
        limit: z.number().int().min(1).max(25).default(10),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async (args) => {
      try {
        const res = await client.searchCases(args);
        if (!res.cases.length) {
          return ok('No Danish properties matched those filters on Boligsiden.dk.');
        }
        const lines = res.cases.map((c) => {
          const addr = formatAddressLine(c.address);
          const meta = [
            c.addressType,
            c.housingArea ? `${c.housingArea} m²` : undefined,
            c.numberOfRooms ? `${c.numberOfRooms} vær.` : undefined,
            c.yearBuilt ? `bygget ${c.yearBuilt}` : undefined,
            c.energyLabel ? `energi ${c.energyLabel.toUpperCase()}` : undefined,
            c.daysOnMarket !== undefined ? `${c.daysOnMarket} dage` : undefined,
          ]
            .filter(Boolean)
            .join(' · ');
          const priceParts = [
            formatDkk(c.priceCash),
            c.perAreaPrice ? `${Math.round(c.perAreaPrice).toLocaleString('da-DK')} kr./m²` : undefined,
            c.monthlyExpense ? `ejerudg. ${formatDkk(c.monthlyExpense)}/md` : undefined,
          ]
            .filter(Boolean)
            .join(' | ');
          const url = c.slug ? `https://www.boligsiden.dk/adresse/${c.slug}` : undefined;
          return [
            `- ${addr} — ${priceParts}`,
            `  ${meta}${c.realtor?.name ? ` | ${c.realtor.name}` : ''}`,
            c.address?.addressID ? `  BBR addressID: ${c.address.addressID}${url ? ` | ${url}` : ''}` : url ? `  ${url}` : undefined,
          ]
            .filter(Boolean)
            .join('\n');
        });
        return ok(`Boligsiden.dk: ${res.totalHits.toLocaleString('da-DK')} matching homes (showing ${res.cases.length}):\n\n${lines.join('\n\n')}`);
      } catch (e) {
        return fail(e);
      }
    },
  );

  server.registerTool(
    'bolig_bbr',
    {
      title: 'Danish BBR building & sales history lookup',
      description:
        'Look up official Danish BBR building facts (year built, area, rooms, roof/wall materials, heating, energy label), previous sold prices (tinglyste handler), public valuation, and municipal tax rates for ANY residential Danish address.',
      inputSchema: {
        address: z
          .string()
          .min(4)
          .describe('Danish residential address (e.g. "Strandvejen 100, 2900") OR DAR addressID UUID from bolig_search / dk_address_search'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ address }) => {
      try {
        const b = await client.lookupBbr(address);
        const lines: string[] = [
          `# ${formatAddressLine(b)}`,
          `Address ID: ${b.addressID}${b.bfeNumbers?.length ? ` | BFE: ${b.bfeNumbers.join(', ')}` : ''}`,
          [
            b.addressType ? `Type: ${b.addressType}` : undefined,
            b.livingArea ? `Boligareal: ${b.livingArea} m²` : undefined,
            b.weightedArea ? `Vægtet areal: ${b.weightedArea} m²` : undefined,
            b.lotArea ? `Grund: ${b.lotArea} m²` : undefined,
            b.energyLabel ? `Energimærke: ${b.energyLabel.toUpperCase()}` : undefined,
          ]
            .filter(Boolean)
            .join(' | '),
          b.latestValuation ? `Offentlig vurdering: ${formatDkk(b.latestValuation)}` : undefined,
          b.isOnMarket
            ? `Til salg nu: JA (${formatDkk(b.casePrice)})`
            : 'Til salg nu: Nej',
        ].filter((x): x is string => Boolean(x));

        if (b.municipality?.name) {
          const m = b.municipality;
          const tax = [
            m.councilTaxPercentage !== undefined ? `Kommuneskat ${m.councilTaxPercentage}%` : undefined,
            m.churchTaxPercentage !== undefined ? `Kirkeskat ${m.churchTaxPercentage}%` : undefined,
            m.landValueTaxLevelPerThousand !== undefined ? `Grundskyld ${m.landValueTaxLevelPerThousand}‰` : undefined,
          ]
            .filter(Boolean)
            .join(' · ');
          lines.push(`Kommune: ${m.name}${tax ? ` (${tax})` : ''}`);
        }

        if (b.buildings?.length) {
          lines.push('', 'BBR bygninger:');
          for (const bld of b.buildings) {
            const parts = [
              bld.yearBuilt ? `opført ${bld.yearBuilt}` : undefined,
              bld.housingArea ? `bolig ${bld.housingArea} m²` : bld.totalArea ? `areal ${bld.totalArea} m²` : undefined,
              bld.basementArea ? `kælder ${bld.basementArea} m²` : undefined,
              bld.numberOfRooms ? `${bld.numberOfRooms} vær.` : undefined,
              bld.numberOfBathrooms ? `${bld.numberOfBathrooms} bad` : undefined,
              bld.numberOfFloors ? `${bld.numberOfFloors} plan` : undefined,
              bld.externalWallMaterial ? `ydervæg: ${bld.externalWallMaterial}` : undefined,
              bld.roofingMaterial ? `tag: ${bld.roofingMaterial}` : undefined,
              bld.heatingInstallation ? `varme: ${bld.heatingInstallation}` : undefined,
            ]
              .filter(Boolean)
              .join(' | ');
            lines.push(`- [${bld.buildingNumber ?? '?'}] ${bld.buildingName ?? 'Bygning'}: ${parts}`);
          }
        }

        if (b.registrations?.length) {
          lines.push('', 'Tidligere handler (tinglyste salg):');
          for (const reg of b.registrations.slice(0, 8)) {
            lines.push(
              `- ${reg.date ?? '?'}: ${formatDkk(reg.amount)}${reg.perAreaPrice ? ` (${Math.round(reg.perAreaPrice).toLocaleString('da-DK')} kr./m²)` : ''}${reg.type ? ` · ${reg.type}` : ''}`,
            );
          }
        }

        if (b.slug) {
          lines.push('', `Boligsiden: https://www.boligsiden.dk/adresse/${b.slug}`);
        }
        return ok(lines.join('\n'));
      } catch (e) {
        return fail(e);
      }
    },
  );
}
