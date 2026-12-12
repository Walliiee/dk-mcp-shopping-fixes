/** MCP tools for Danish real estate, building plots (byggegrunde), BBR, and rentals (zero-PII). */

import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { z } from 'zod';
import { fail, ok } from '../../core/result.js';
import { BoligClient, formatAddressLine, formatDkk } from './client.js';

export function registerBoligTools(server: McpServer, client: BoligClient = new BoligClient()): void {
  server.registerTool(
    'bolig_search',
    {
      title: 'Search Danish real estate & building plots (Boligsiden)',
      description:
        'Search Danish homes and building plots for sale via Boligsiden.dk — supports byggegrunde (helårsgrund / fritidsgrund), villa, ejerlejlighed, rækkehus, sommerhus, andelsbolig, kolonihave, landejendom, skov & husbåd. Filter by postcode, municipality, city, price, living area, lot size (grund m²), rooms, and open house.',
      inputSchema: {
        zipCodes: z.string().optional().describe('Danish postcode(s), comma-separated, e.g. "2100" or "2100,2200"'),
        municipalities: z.string().optional().describe('Municipality name, e.g. "Aarhus", "København", "Odense", "Roskilde"'),
        cities: z.string().optional().describe('City/postal district name, e.g. "København Ø", "Frederiksberg"'),
        addressTypes: z
          .string()
          .optional()
          .describe(
            'Comma-separated types: byggegrund (both plot types), helårsgrund, fritidsgrund, villa/hus, ejerlejlighed/condo, rækkehus, sommerhus, andelsbolig, kolonihave, landejendom, skov, husbåd',
          ),
        priceMin: z.number().int().min(0).optional().describe('Minimum cash price in DKK'),
        priceMax: z.number().int().min(0).optional().describe('Maximum cash price in DKK'),
        areaMin: z.number().int().min(0).optional().describe('Minimum living area in m²'),
        areaMax: z.number().int().min(0).optional().describe('Maximum living area in m²'),
        lotAreaMin: z.number().int().min(0).optional().describe('Minimum plot/lot area (grundareal) in m² — ideal for building plots'),
        lotAreaMax: z.number().int().min(0).optional().describe('Maximum plot/lot area (grundareal) in m²'),
        roomsMin: z.number().int().min(1).optional().describe('Minimum number of rooms'),
        openHouse: z.boolean().optional().describe('Only show properties with upcoming Åbent Hus'),
        sortBy: z
          .enum(['price', 'perAreaPrice', 'livingArea', 'lotArea', 'timeOnMarket', 'daysListed', 'lastPriceDropAt'])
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
          return ok('No Danish properties or building plots matched those filters on Boligsiden.dk.');
        }
        const lines = res.cases.map((c) => {
          const addr = formatAddressLine(c.address);
          const util =
            c.utilitiesConnectionFee?.includedInPrice === true
              ? 'tilslutning inkl.'
              : c.utilitiesConnectionFee?.includedInPrice === false
                ? 'tilslutning ekskl.'
                : undefined;
          const meta = [
            c.addressType,
            c.housingArea ? `bolig ${c.housingArea} m²` : undefined,
            c.lotArea ? `grund ${c.lotArea.toLocaleString('da-DK')} m²` : undefined,
            c.numberOfRooms ? `${c.numberOfRooms} vær.` : undefined,
            c.yearBuilt ? `bygget ${c.yearBuilt}` : undefined,
            c.energyLabel ? `energi ${c.energyLabel.toUpperCase()}` : undefined,
            util,
            c.daysOnMarket !== undefined ? `${c.daysOnMarket} dage` : undefined,
          ]
            .filter(Boolean)
            .join(' · ');
          const priceParts = [
            formatDkk(c.priceCash),
            c.perAreaPrice ? `${Math.round(c.perAreaPrice).toLocaleString('da-DK')} kr./m²` : undefined,
            c.monthlyExpense ? `ejerudg. ${formatDkk(c.monthlyExpense)}/md` : undefined,
            typeof c.priceChangePercentage === 'number' && c.priceChangePercentage !== 0
              ? `prisændring ${c.priceChangePercentage > 0 ? '+' : ''}${c.priceChangePercentage}%`
              : undefined,
          ]
            .filter(Boolean)
            .join(' | ');
          const url = c.slug ? `https://www.boligsiden.dk/adresse/${c.slug}` : undefined;
          return [
            `- ${addr} — ${priceParts}`,
            c.descriptionTitle ? `  "${c.descriptionTitle}"` : undefined,
            `  ${meta}${c.realtor?.name ? ` | ${c.realtor.name}` : ''}`,
            c.address?.addressID ? `  BBR addressID: ${c.address.addressID}${url ? ` | ${url}` : ''}` : url ? `  ${url}` : undefined,
          ]
            .filter(Boolean)
            .join('\n');
        });
        return ok(`Boligsiden.dk: ${res.totalHits.toLocaleString('da-DK')} matching listings (showing ${res.cases.length}):\n\n${lines.join('\n\n')}`);
      } catch (e) {
        return fail(e);
      }
    },
  );

  server.registerTool(
    'bolig_bbr',
    {
      title: 'Danish BBR building, plot & sales history lookup',
      description:
        'Look up official Danish BBR building facts (year built, area, rooms, roof/wall materials, heating, energy label), previous sold prices (tinglyste handler), public valuation, municipal tax rates, and active listing description for ANY residential address or building plot.',
      inputSchema: {
        address: z
          .string()
          .min(4)
          .describe('Danish address (e.g. "Strandvejen 100, 2900") OR DAR addressID UUID from bolig_search / dk_address_search'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ address }) => {
      try {
        const b = await client.lookupBbr(address);
        const activeCase = b.cases?.[0];
        const lotArea = b.lotArea ?? activeCase?.lotArea;
        const lines: string[] = [
          `# ${formatAddressLine(b)}`,
          `Address ID: ${b.addressID}${b.bfeNumbers?.length ? ` | BFE: ${b.bfeNumbers.join(', ')}` : ''}`,
          [
            b.addressType ? `Type: ${b.addressType}` : undefined,
            b.livingArea ? `Boligareal: ${b.livingArea} m²` : undefined,
            b.weightedArea ? `Vægtet areal: ${b.weightedArea} m²` : undefined,
            lotArea ? `Grund: ${lotArea.toLocaleString('da-DK')} m²` : undefined,
            b.energyLabel ? `Energimærke: ${b.energyLabel.toUpperCase()}` : undefined,
          ]
            .filter(Boolean)
            .join(' | '),
          b.latestValuation ? `Offentlig vurdering: ${formatDkk(b.latestValuation)}` : undefined,
          b.isOnMarket
            ? `Til salg nu: JA (${formatDkk(b.casePrice ?? activeCase?.priceCash)}${activeCase?.realtor?.name ? ` · ${activeCase.realtor.name}` : ''})`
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

        if (activeCase?.descriptionBody) {
          lines.push('', 'Salgsopstilling (aktiv annonce):');
          if (activeCase.descriptionTitle) lines.push(`**${activeCase.descriptionTitle}**`);
          lines.push(activeCase.descriptionBody.replace(/\s+/g, ' ').trim().slice(0, 900));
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

  server.registerTool(
    'bolig_rentals',
    {
      title: 'Search Danish rentals (Lejebolig.dk)',
      description:
        'Search Danish rental apartments, houses, terraced houses, and rooms (lejeboliger) by Danish city via Lejebolig.dk, including current market rent medians and active listings.',
      inputSchema: {
        city: z.string().min(2).describe('Danish city name, e.g. "København", "Aarhus", "Odense", "Aalborg", "Frederiksberg", "Roskilde"'),
        type: z
          .enum(['alle', 'lejlighed', 'hus', 'rækkehus', 'værelse'])
          .default('alle')
          .describe('Rental type filter'),
        limit: z.number().int().min(1).max(25).default(10),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ city, type, limit }) => {
      try {
        const res = await client.searchRentals({ city, type, limit });
        const lines: string[] = [
          `# Lejebolig.dk — ${res.city} (${type})`,
          res.headline,
          res.marketNote ? `Markedstal: ${res.marketNote}` : undefined,
          '',
          ...res.items.map((it) => `- ${it.name}\n  ${it.url}`),
          '',
          `Se alle: ${res.url}`,
        ].filter((x): x is string => x !== undefined);
        return ok(lines.join('\n'));
      } catch (e) {
        return fail(e);
      }
    },
  );

  server.registerTool(
    'bolig_rental_details',
    {
      title: 'Get Danish rental listing details (Lejebolig.dk)',
      description: 'Read structured details (monthly rent in DKK, m², rooms, address, date posted) from any Lejebolig.dk listing URL.',
      inputSchema: {
        url: z.string().url().describe('Lejebolig.dk listing URL from bolig_rentals'),
      },
      annotations: { readOnlyHint: true, openWorldHint: true },
    },
    async ({ url }) => {
      try {
        const d = await client.getRentalDetail(url);
        const lines = [
          `# ${d.name}`,
          [
            d.priceDkk !== undefined ? `Husleje: ${formatDkk(d.priceDkk)}/md.` : undefined,
            d.sqm !== undefined ? `${d.sqm} m²` : undefined,
            d.rooms !== undefined ? `${d.rooms} vær.` : undefined,
            d.type ? `Type: ${d.type}` : undefined,
          ]
            .filter(Boolean)
            .join(' | '),
          d.address ? `Adresse: ${d.address}` : undefined,
          d.datePosted ? `Oprettet: ${d.datePosted}` : undefined,
          `URL: ${d.url}`,
        ].filter((x): x is string => Boolean(x));
        return ok(lines.join('\n'));
      } catch (e) {
        return fail(e);
      }
    },
  );
}
