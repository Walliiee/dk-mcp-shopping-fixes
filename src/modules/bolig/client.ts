/**
 * Danish real estate, building plots (byggegrunde), BBR property register, and rentals:
 *  - Homes & building plots for sale + BBR/sold history: Boligsiden public API (api.boligsiden.dk)
 *  - Address resolution to DAR UUID: Klimadatastyrelsen Adressevælger (adressevaelger.dk)
 *  - Danish rental apartments, houses & rooms: Lejebolig.dk SSR Schema.org JSON-LD
 * Free, zero API key, zero cookies.
 */

import { AdresserClient } from '../adresser/client.js';

const BASE = 'https://api.boligsiden.dk';
const LEJEBOLIG_BASE = 'https://www.lejebolig.dk';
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
  allotment: 'allotment',
  'allotment house': 'allotment',
  kolonihave: 'allotment',
  farm: 'farm',
  landejendom: 'farm',
  'hobby farm': 'hobby farm',
  hobbylandbrug: 'hobby farm',
  'villa apartment': 'villa apartment',
  villalejlighed: 'villa apartment',
  'full year plot': 'full year plot',
  helårsgrund: 'full year plot',
  helaarsgrund: 'full year plot',
  'holiday plot': 'holiday plot',
  fritidsgrund: 'holiday plot',
  sommerhusgrund: 'holiday plot',
  byggegrund: 'full year plot,holiday plot',
  byggegrunde: 'full year plot,holiday plot',
  grund: 'full year plot,holiday plot',
  plot: 'full year plot,holiday plot',
  plots: 'full year plot,holiday plot',
  forest: 'forest',
  skov: 'forest',
  houseboat: 'houseboat',
  husbåd: 'houseboat',
};

const RENTAL_TYPE_PATH: Record<string, string> = {
  alle: 'lejeboliger',
  all: 'lejeboliger',
  lejlighed: 'lejligheder',
  lejligheder: 'lejligheder',
  apartment: 'lejligheder',
  hus: 'huse',
  huse: 'huse',
  house: 'huse',
  rækkehus: 'raekkehuse',
  raekkehus: 'raekkehuse',
  rækkehuse: 'raekkehuse',
  værelse: 'vaerelser',
  vaerelse: 'vaerelser',
  værelser: 'vaerelser',
  room: 'vaerelser',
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
  lotAreaMin?: number;
  lotAreaMax?: number;
  roomsMin?: number;
  openHouse?: boolean;
  sortBy?:
    | 'price'
    | 'perAreaPrice'
    | 'livingArea'
    | 'lotArea'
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
  descriptionTitle?: string;
  descriptionBody?: string;
  utilitiesConnectionFee?: { includedInPrice?: boolean | null; amount?: number | null };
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

export interface RentalHit {
  name: string;
  url: string;
}

export interface RentalSearchResult {
  city: string;
  url: string;
  headline: string;
  totalCount?: number;
  marketNote?: string;
  items: RentalHit[];
}

export interface RentalDetail {
  name: string;
  url: string;
  type?: string;
  priceDkk?: number;
  rooms?: number;
  sqm?: number;
  address?: string;
  datePosted?: string;
}

export function normalizeAddressTypes(raw?: string): string | undefined {
  if (!raw?.trim()) return undefined;
  const out: string[] = [];
  for (const part of raw.split(',')) {
    const k = part.trim().toLowerCase();
    if (!k) continue;
    const mapped = TYPE_ALIASES[k] ?? k;
    for (const piece of mapped.split(',')) {
      if (piece && !out.includes(piece)) out.push(piece);
    }
  }
  return out.length ? out.join(',') : undefined;
}

export function slugifyDkCity(city: string): string {
  return city
    .trim()
    .toLowerCase()
    .replace(/æ/g, 'ae')
    .replace(/ø/g, 'oe')
    .replace(/å/g, 'aa')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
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

function extractJsonLdBlocks(html: string): unknown[] {
  const out: unknown[] = [];
  const re = /<script[^>]+application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html)) !== null) {
    try {
      const parsed = JSON.parse(m[1]!.trim()) as unknown;
      if (Array.isArray(parsed)) out.push(...parsed);
      else out.push(parsed);
    } catch {
      // ignore malformed ld+json block
    }
  }
  return out;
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
    if (params.lotAreaMin !== undefined) qs.set('lotAreaMin', String(params.lotAreaMin));
    if (params.lotAreaMax !== undefined) qs.set('lotAreaMax', String(params.lotAreaMax));
    if (params.roomsMin !== undefined) qs.set('numberOfRoomsMin', String(params.roomsMin));
    if (params.openHouse) qs.set('openHouse', 'true');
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

  async searchRentals(opts: { city: string; type?: string; limit?: number }): Promise<RentalSearchResult> {
    const slug = slugifyDkCity(opts.city);
    if (!slug) throw new Error('Please provide a Danish city name, e.g. "København", "Aarhus", "Odense".');
    const typeSeg = RENTAL_TYPE_PATH[(opts.type ?? 'alle').trim().toLowerCase()] ?? 'lejeboliger';
    const url = `${LEJEBOLIG_BASE}/${typeSeg}/${encodeURIComponent(slug)}`;
    const res = await this.fetchImpl(url, { headers: { 'user-agent': UA, accept: 'text/html' } });
    if (res.status === 404) throw new Error(`No rental listings page found on Lejebolig.dk for "${opts.city}".`);
    if (!res.ok) throw new Error(`Lejebolig.dk answered HTTP ${res.status}`);
    const html = await res.text();
    const blocks = extractJsonLdBlocks(html) as Record<string, unknown>[];

    const col = blocks.find((b) => b['@type'] === 'CollectionPage');
    const faq = blocks.find((b) => b['@type'] === 'FAQPage');
    const mainEntity = col?.mainEntity as { numberOfItems?: number; itemListElement?: { name?: string; url?: string }[] } | undefined;
    const rawItems = mainEntity?.itemListElement ?? [];
    const items: RentalHit[] = rawItems
      .filter((x) => x.name && x.url)
      .slice(0, Math.min(Math.max(opts.limit ?? 10, 1), 25))
      .map((x) => ({ name: String(x.name), url: String(x.url) }));

    let marketNote: string | undefined;
    const faqArr = Array.isArray(faq?.mainEntity) ? (faq.mainEntity as { acceptedAnswer?: { text?: string } }[]) : [];
    const firstAns = faqArr[0]?.acceptedAnswer?.text;
    if (firstAns) {
      marketNote = firstAns.replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
    }

    return {
      city: opts.city.trim(),
      url,
      headline: String(col?.description ?? col?.name ?? `Lejeboliger i ${opts.city}`),
      totalCount: typeof mainEntity?.numberOfItems === 'number' ? mainEntity.numberOfItems : undefined,
      marketNote,
      items,
    };
  }

  async getRentalDetail(listingUrl: string): Promise<RentalDetail> {
    const trimmed = listingUrl.trim();
    if (!/^https:\/\/(www\.)?lejebolig\.dk\/lejebolig\//i.test(trimmed)) {
      throw new Error('Expected a Lejebolig.dk listing URL starting with https://www.lejebolig.dk/lejebolig/...');
    }
    const res = await this.fetchImpl(trimmed, { headers: { 'user-agent': UA, accept: 'text/html' } });
    if (!res.ok) throw new Error(`Lejebolig.dk listing answered HTTP ${res.status}`);
    const html = await res.text();
    const blocks = extractJsonLdBlocks(html) as Record<string, unknown>[];
    const listing = blocks.find((b) => b['@type'] === 'RealEstateListing');
    if (!listing) throw new Error('Could not find structured RealEstateListing metadata on that Lejebolig.dk page.');

    const item = listing.itemOffered as {
      '@type'?: string;
      numberOfRooms?: number;
      floorSize?: { value?: number };
      address?: { streetAddress?: string; postalCode?: string; addressLocality?: string };
    } | undefined;
    const offers = listing.offers as { price?: number } | undefined;
    const addr = item?.address
      ? [item.address.streetAddress, [item.address.postalCode, item.address.addressLocality].filter(Boolean).join(' ')]
          .filter(Boolean)
          .join(', ')
      : undefined;

    return {
      name: String(listing.name ?? listing.headline ?? 'Lejebolig'),
      url: String(listing.url ?? trimmed),
      type: item?.['@type'],
      priceDkk: typeof offers?.price === 'number' ? offers.price : undefined,
      rooms: typeof item?.numberOfRooms === 'number' ? item.numberOfRooms : undefined,
      sqm: typeof item?.floorSize?.value === 'number' ? item.floorSize.value : undefined,
      address: addr,
      datePosted: listing.datePosted ? String(listing.datePosted) : undefined,
    };
  }
}
