/**
 * Danish housing market & BBR property register via Boligsiden public API
 * (api.boligsiden.dk) + Klimadatastyrelsen Adressevælger (adressevaelger.dk).
 * Free, zero API key, zero cookies.
 */

import { AdresserClient } from '../adresser/client.js';

const BASE = 'https://api.boligsiden.dk';
const UA = 'dk-mcp/0.1 (+https://mcp.skarnlabs.dk)';

const TYPE_ALIASES: Record<string, string> = {
  villa: 'villa',
  hus: 'villa',
  parcelhus: 'villa',
  condo: 'condo',
  ejerlejlighed: 'condo',
  lejlighed: 'condo',
  'terraced house': 'terraced house',
  raekkehus: 'terraced house',
  rækkehus: 'terraced house',
  'holiday house': 'holiday house',
  sommerhus: 'holiday house',
  fritidshus: 'holiday house',
  cooperative: 'cooperative',
  andelsbolig: 'cooperative',
  andel: 'cooperative',
  'allotment house': 'allotment house',
  kolonihave: 'allotment house',
  farm: 'farm',
  landejendom: 'farm',
  'hobby farm': 'hobby farm',
  'villa apartment': 'villa apartment',
  villalejlighed: 'villa apartment',
  'full year plot': 'full year plot',
  helårsgrund: 'full year plot',
};

export interface BoligSearchParams {
  zipCodes?: string;
  municipalities?: string;
  cities?: string;
  addressTypes?: string;
  priceMin?: number;
  priceMax?: number;
  areaMin?: number;
  areaMax?: number;
  roomsMin?: number;
  sortBy?:
    | 'price'
    | 'perAreaPrice'
    | 'livingArea'
    | 'timeOnMarket'
    | 'daysListed'
    | 'lastPriceDropAt';
  sortAscending?: boolean;
  limit?: number;
}

export interface BoligCase {
  caseID: string;
  slug?: string;
  addressType?: string;
  priceCash?: number;
  perAreaPrice?: number;
  monthlyExpense?: number;
  housingArea?: number;
  lotArea?: number;
  numberOfRooms?: number;
  yearBuilt?: number;
  energyLabel?: string;
  daysOnMarket?: number;
  priceChangePercentage?: number;
  realtor?: { name?: string };
  address?: {
    addressID?: string;
    roadName?: string;
    houseNumber?: string;
    floor?: string;
    door?: string;
    zipCode?: number;
    cityName?: string;
    livingArea?: number;
    slug?: string;
  };
}

export interface BbrBuilding {
  buildingName?: string;
  buildingNumber?: string;
  yearBuilt?: number;
  housingArea?: number;
  totalArea?: number;
  basementArea?: number;
  numberOfRooms?: number;
  numberOfBathrooms?: number;
  numberOfToilets?: number;
  numberOfFloors?: number;
  externalWallMaterial?: string;
  roofingMaterial?: string;
  heatingInstallation?: string;
  supplementaryHeating?: string;
}

export interface BoligRegistration {
  date?: string;
  amount?: number;
  perAreaPrice?: number;
  livingArea?: number;
  area?: number;
  type?: string;
}

export interface BoligAddress {
  addressID: string;
  addressType?: string;
  roadName?: string;
  houseNumber?: string;
  floor?: string;
  door?: string;
  zipCode?: number;
  cityName?: string;
  slug?: string;
  livingArea?: number;
  weightedArea?: number;
  lotArea?: number;
  energyLabel?: string;
  latestValuation?: number;
  isOnMarket?: boolean;
  casePrice?: number;
  bfeNumbers?: number[];
  buildings?: BbrBuilding[];
  registrations?: BoligRegistration[];
  municipality?: {
    name?: string;
    municipalityCode?: number;
    councilTaxPercentage?: number;
    churchTaxPercentage?: number;
    landValueTaxLevelPerThousand?: number;
    population?: number;
    numberOfSchools?: number;
  };
  cases?: BoligCase[];
}

export function normalizeAddressTypes(raw?: string): string | undefined {
  if (!raw?.trim()) return undefined;
  const mapped = raw
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .map((s) => TYPE_ALIASES[s] ?? s)
    .filter(Boolean);
  return mapped.length ? mapped.join(',') : undefined;
}

export function formatDkk(amount?: number): string {
  if (typeof amount !== 'number' || !Number.isFinite(amount)) return '?';
  return `${Math.round(amount).toLocaleString('da-DK')} kr.`;
}

export function formatAddressLine(a?: {
  roadName?: string;
  houseNumber?: string;
  floor?: string;
  door?: string;
  zipCode?: number;
  cityName?: string;
}): string {
  if (!a) return 'Ukendt adresse';
  const street = [a.roadName, a.houseNumber].filter(Boolean).join(' ');
  const unit = [a.floor ? `${a.floor}.` : undefined, a.door].filter(Boolean).join(' ');
  const post = [a.zipCode, a.cityName].filter(Boolean).join(' ');
  return [[street, unit].filter(Boolean).join(', '), post].filter(Boolean).join(', ');
}

export class BoligClient {
  private readonly adresser: AdresserClient;

  constructor(
    private readonly fetchImpl: typeof fetch = fetch,
    adresser?: AdresserClient,
  ) {
    this.adresser = adresser ?? new AdresserClient(fetchImpl);
  }

  private async get<T>(path: string): Promise<T> {
    const res = await this.fetchImpl(`${BASE}${path}`, {
      headers: { 'user-agent': UA, accept: 'application/json' },
    });
    if (!res.ok) throw new Error(`Boligsiden answered HTTP ${res.status}`);
    return (await res.json()) as T;
  }

  async searchCases(params: BoligSearchParams): Promise<{ totalHits: number; cases: BoligCase[] }> {
    const qs = new URLSearchParams();
    if (params.zipCodes) qs.set('zipCodes', params.zipCodes.replace(/\s+/g, ''));
    if (params.municipalities) qs.set('municipalities', params.municipalities.trim());
    if (params.cities) qs.set('cities', params.cities.trim());
    const types = normalizeAddressTypes(params.addressTypes);
    if (types) qs.set('addressTypes', types);
    if (params.priceMin !== undefined) qs.set('priceMin', String(params.priceMin));
    if (params.priceMax !== undefined) qs.set('priceMax', String(params.priceMax));
    if (params.areaMin !== undefined) qs.set('areaMin', String(params.areaMin));
    if (params.areaMax !== undefined) qs.set('areaMax', String(params.areaMax));
    if (params.roomsMin !== undefined) qs.set('numberOfRoomsMin', String(params.roomsMin));
    if (params.sortBy) qs.set('sortBy', params.sortBy);
    if (params.sortAscending !== undefined) qs.set('sortAscending', String(params.sortAscending));
    qs.set('per_page', String(Math.min(Math.max(params.limit ?? 10, 1), 25)));

    const data = await this.get<{ totalHits?: number; cases?: BoligCase[] | null }>(`/search/cases?${qs}`);
    return {
      totalHits: data.totalHits ?? 0,
      cases: data.cases ?? [],
    };
  }

  async lookupBbr(addressOrId: string): Promise<BoligAddress> {
    const trimmed = addressOrId.trim();
    const isUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(trimmed);
    const candidateIds: string[] = [];

    if (isUuid) {
      candidateIds.push(trimmed);
    } else {
      const hits = await this.adresser.search(trimmed, 5);
      for (const h of hits) {
        if (h.id && !candidateIds.includes(h.id)) candidateIds.push(h.id);
        if (h.husnummerId && !candidateIds.includes(h.husnummerId)) candidateIds.push(h.husnummerId);
      }
      if (!candidateIds.length) {
        throw new Error(`No Danish address matched "${trimmed}". Try including road name, house number, and postcode.`);
      }
    }

    for (const id of candidateIds) {
      const res = await this.fetchImpl(`${BASE}/addresses/${encodeURIComponent(id)}`, {
        headers: { 'user-agent': UA, accept: 'application/json' },
      });
      if (res.ok) return (await res.json()) as BoligAddress;
    }
    throw new Error(
      `No residential BBR/Boligsiden record found for "${trimmed}" (commercial/municipal buildings are not indexed on Boligsiden).`,
    );
  }
}
