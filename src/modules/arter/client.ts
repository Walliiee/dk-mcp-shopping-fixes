/**
 * Danish biodiversity & mushroom sightings via official Arter.dk and
 * Danmarks Svampeatlas (Danish Mycological Society) open datasets on GBIF.
 * Zero API key, zero login, zero PII.
 */

import { setBoundedCache, withTimeoutInit } from '../../core/http-guard.js';
import { VejrClient } from '../vejr/client.js';

const GBIF_API = 'https://api.gbif.org/v1';
const UA = 'dk-mcp/0.2 (+https://dkmcp.dk)';
const CACHE_TTL_MS = 15 * 60_000;

export const ARTER_DATASET_KEY = '963a6b96-4d22-4428-86e4-afee52cf4a8e';
export const SVAMPEATLAS_DATASET_KEY = '84d26682-f762-11e1-a439-00145eb45e9a';

/** Helpful Danish -> scientific name shortcuts for popular foraging & wildlife queries. */
const DANISH_SPECIES_MAP: Record<string, string> = {
  kantarel: 'Cantharellus cibarius',
  kantareller: 'Cantharellus cibarius',
  'almindelig kantarel': 'Cantharellus cibarius',
  tragtkantarel: 'Craterellus tubaeformis',
  karljohan: 'Boletus edulis',
  'karl johan': 'Boletus edulis',
  'spiselig rørhat': 'Boletus edulis',
  champignon: 'Agaricus',
  østershat: 'Pleurotus ostreatus',
  'almindelig østershat': 'Pleurotus ostreatus',
  havørn: 'Haliaeetus albicilla',
  kongeørn: 'Aquila chrysaetos',
  ulv: 'Canis lupus',
  odder: 'Lutra lutra',
  bæver: 'Castor fiber',
  kronhjort: 'Cervus elaphus',
  rådyr: 'Capreolus capreolus',
  ræv: 'Vulpes vulpes',
  egern: 'Sciurus vulgaris',
  pindsvin: 'Erinaceus europaeus',
  hugorm: 'Vipera berus',
  snog: 'Natrix natrix',
  marsvin: 'Phocoena phocoena',
  spættet: 'Phoca vitulina',
  sæl: 'Phoca vitulina',
  isfugl: 'Alcedo atthis',
  stork: 'Ciconia ciconia',
  trane: 'Grus grus',
  ugle: 'Strix aluco',
  ramsløg: 'Allium ursinum',
  havtorn: 'Hippophae rhamnoides',
  hyld: 'Sambucus nigra',
  brombær: 'Rubus fruticosus',
};

export interface SpeciesObservation {
  key: number;
  species: string;
  vernacularName?: string;
  kingdom?: string;
  eventDate?: string;
  locality?: string;
  municipality?: string;
  lat?: number;
  lon?: number;
  dataset: 'Arter.dk' | 'Danmarks Svampeatlas' | 'GBIF Danmark';
  observer?: string;
  url: string;
}

export interface SpeciesSummary {
  usageKey: number;
  scientificName: string;
  canonicalName?: string;
  vernacularName?: string;
  kingdom?: string;
  family?: string;
  rank?: string;
  dkObservations?: number;
  url: string;
}

interface GbifOccRaw {
  key?: number;
  species?: string;
  scientificName?: string;
  vernacularName?: string;
  kingdom?: string;
  eventDate?: string;
  locality?: string;
  municipality?: string;
  stateProvince?: string;
  decimalLatitude?: number;
  decimalLongitude?: number;
  datasetKey?: string;
  recordedBy?: string;
}

export function resolveDanishSpeciesName(raw?: string): string | undefined {
  if (!raw?.trim()) return undefined;
  const k = raw.trim().toLowerCase();
  return DANISH_SPECIES_MAP[k] ?? raw.trim();
}

export class ArterClient {
  private cache = new Map<string, { at: number; value: unknown }>();

  constructor(
    private readonly fetchImpl: typeof fetch = fetch,
    private readonly vejr: VejrClient = new VejrClient(fetchImpl),
  ) {}

  private async fetchJson<T>(url: string): Promise<T> {
    const hit = this.cache.get(url);
    if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.value as T;

    const res = await this.fetchImpl(
      url,
      withTimeoutInit({ headers: { 'user-agent': UA, accept: 'application/json' } }),
    );
    if (!res.ok) throw new Error(`GBIF / Arter API answered HTTP ${res.status}`);
    const data = (await res.json()) as T;
    setBoundedCache(this.cache, url, { at: Date.now(), value: data }, 128);
    return data;
  }

  async resolveTaxonKey(query: string): Promise<{ usageKey?: number; scientificName?: string }> {
    const mapped = resolveDanishSpeciesName(query) ?? query;
    const matchUrl = `${GBIF_API}/species/match?name=${encodeURIComponent(mapped)}`;
    const matched = await this.fetchJson<{ usageKey?: number; scientificName?: string; matchType?: string }>(matchUrl);
    if (matched.usageKey && matched.matchType && matched.matchType !== 'NONE') {
      return { usageKey: matched.usageKey, scientificName: matched.scientificName };
    }
    const searchUrl = `${GBIF_API}/species/search?q=${encodeURIComponent(mapped)}&limit=3`;
    const searched = await this.fetchJson<{ results?: { key?: number; nubKey?: number; scientificName?: string }[] }>(
      searchUrl,
    );
    const first = searched.results?.[0];
    return first ? { usageKey: first.nubKey ?? first.key, scientificName: first.scientificName } : {};
  }

  async searchObservations(opts: {
    species?: string;
    source?: 'all' | 'arter' | 'svampe';
    kingdom?: 'Fungi' | 'Animalia' | 'Plantae';
    place?: string;
    radiusKm?: number;
    year?: number;
    limit?: number;
  }): Promise<{ total: number; resolvedSpecies?: string; placeLabel?: string; items: SpeciesObservation[] }> {
    const params = new URLSearchParams();
    params.set('country', 'DK');
    params.set('limit', String(Math.min(Math.max(opts.limit ?? 10, 1), 25)));

    if (opts.source === 'arter') {
      params.set('datasetKey', ARTER_DATASET_KEY);
    } else if (opts.source === 'svampe') {
      params.set('datasetKey', SVAMPEATLAS_DATASET_KEY);
    } else if (opts.kingdom === 'Fungi') {
      params.append('datasetKey', SVAMPEATLAS_DATASET_KEY);
      params.append('datasetKey', ARTER_DATASET_KEY);
    } else {
      params.append('datasetKey', ARTER_DATASET_KEY);
      params.append('datasetKey', SVAMPEATLAS_DATASET_KEY);
    }

    if (opts.kingdom) {
      const kMap = { Fungi: '5', Animalia: '1', Plantae: '6' };
      params.set('kingdomKey', kMap[opts.kingdom]);
    }

    let resolvedSpecies: string | undefined;
    if (opts.species?.trim()) {
      const tax = await this.resolveTaxonKey(opts.species.trim());
      if (tax.usageKey) {
        params.set('taxonKey', String(tax.usageKey));
        resolvedSpecies = tax.scientificName;
      } else {
        params.set('q', opts.species.trim());
      }
    }

    let placeLabel: string | undefined;
    if (opts.place?.trim()) {
      try {
        const resolved = await this.vejr.resolvePlace(opts.place.trim());
        const km = Math.min(Math.max(opts.radiusKm ?? 25, 2), 100);
        const dLat = km / 111;
        const dLon = km / (111 * Math.cos((resolved.lat * Math.PI) / 180));
        params.set('decimalLatitude', `${(resolved.lat - dLat).toFixed(4)},${(resolved.lat + dLat).toFixed(4)}`);
        params.set('decimalLongitude', `${(resolved.lon - dLon).toFixed(4)},${(resolved.lon + dLon).toFixed(4)}`);
        placeLabel = `${resolved.name} (±${km} km)`;
      } catch {
        params.set('q', [params.get('q'), opts.place.trim()].filter(Boolean).join(' '));
        placeLabel = opts.place.trim();
      }
    }

    if (opts.year) {
      params.set('year', String(opts.year));
    }

    const url = `${GBIF_API}/occurrence/search?${params.toString()}`;
    const body = await this.fetchJson<{ count?: number; results?: GbifOccRaw[] }>(url);
    const items: SpeciesObservation[] = (body.results ?? []).map((r) => ({
      key: r.key ?? 0,
      species: r.species ?? r.scientificName ?? 'Ukendt art',
      vernacularName: r.vernacularName,
      kingdom: r.kingdom,
      eventDate: r.eventDate ? r.eventDate.slice(0, 10) : undefined,
      locality: r.locality || r.municipality || r.stateProvince,
      municipality: r.municipality,
      lat: r.decimalLatitude,
      lon: r.decimalLongitude,
      dataset:
        r.datasetKey === SVAMPEATLAS_DATASET_KEY
          ? 'Danmarks Svampeatlas'
          : r.datasetKey === ARTER_DATASET_KEY
            ? 'Arter.dk'
            : 'GBIF Danmark',
      observer: r.recordedBy,
      url: `https://www.gbif.org/occurrence/${r.key ?? ''}`,
    }));

    return { total: body.count ?? items.length, resolvedSpecies, placeLabel, items };
  }

  async lookupSpecies(query: string): Promise<SpeciesSummary[]> {
    const mapped = resolveDanishSpeciesName(query) ?? query;
    const url = `${GBIF_API}/species/search?q=${encodeURIComponent(mapped)}&limit=6`;
    const body = await this.fetchJson<{
      results?: {
        key?: number;
        nubKey?: number;
        scientificName?: string;
        canonicalName?: string;
        vernacularNames?: { vernacularName?: string; language?: string }[];
        kingdom?: string;
        family?: string;
        rank?: string;
      }[];
    }>(url);

    const unique = new Map<number, SpeciesSummary>();
    for (const r of body.results ?? []) {
      const usageKey = r.nubKey ?? r.key;
      if (!usageKey || unique.has(usageKey)) continue;
      const daName =
        r.vernacularNames?.find((v) => v.language === 'dan')?.vernacularName ??
        r.vernacularNames?.find((v) => v.language === 'eng')?.vernacularName;
      unique.set(usageKey, {
        usageKey,
        scientificName: r.scientificName ?? mapped,
        canonicalName: r.canonicalName,
        vernacularName: daName,
        kingdom: r.kingdom,
        family: r.family,
        rank: r.rank,
        url: `https://www.gbif.org/species/${usageKey}`,
      });
    }

    const list = Array.from(unique.values()).slice(0, 5);
    if (list[0]) {
      const countUrl = `${GBIF_API}/occurrence/search?country=DK&taxonKey=${list[0].usageKey}&limit=0`;
      const countBody = await this.fetchJson<{ count?: number }>(countUrl).catch(() => ({ count: undefined }));
      list[0].dkObservations = countBody.count;
    }
    return list;
  }
}
