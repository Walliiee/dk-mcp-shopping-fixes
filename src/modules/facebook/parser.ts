/**
 * Pure URL builders, Danish city slug resolution, and embedded JSON / GraphQL
 * parsers for Facebook Marketplace (local browser module — never hosted).
 *
 * Parses Facebook's structured JSON blobs (`<script type="application/json">`
 * and intercepted `/api/graphql/` responses) by stable field shapes / `__typename`
 * rather than rotating CSS class names.
 */

import { assertHttpsAllowedHost } from '../../core/http-guard.js';

export const FB_BASE = 'https://www.facebook.com';
export const FB_HOST_RE = /(^|\.)facebook\.com$/;

export type FbSort = 'best_match' | 'newest' | 'price_asc' | 'price_desc';

export interface FbListing {
  id: string;
  title: string;
  url: string;
  price?: number;
  formattedPrice?: string;
  currency: string;
  location?: string;
  sellerName?: string;
  isSold: boolean;
  isPending: boolean;
  deliveryTypes: string[];
  image?: string;
}

export interface FbListingDetail extends FbListing {
  description?: string;
  condition?: string;
  category?: string;
  previousPrice?: string;
  listedAt?: string;
  photos: string[];
}

export interface FbSearchUrlOptions {
  query: string;
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: FbSort;
  daysSinceListed?: number;
}

const DK_CITY_SLUGS: Record<string, string> = {
  kobenhavn: 'copenhagen',
  koebenhavn: 'copenhagen',
  kbh: 'copenhagen',
  cph: 'copenhagen',
  copenhagen: 'copenhagen',
  frederiksberg: 'copenhagen',
  aarhus: 'aarhus',
  arhus: 'aarhus',
  odense: 'odense',
  aalborg: 'aalborg',
  alborg: 'aalborg',
  esbjerg: 'esbjerg',
  randers: 'randers',
  kolding: 'kolding',
  horsens: 'horsens',
  vejle: 'vejle',
  roskilde: 'roskilde',
  herning: 'herning',
  helsingor: 'helsingor',
  helsingoer: 'helsingor',
  silkeborg: 'silkeborg',
  naestved: 'naestved',
  nastved: 'naestved',
  fredericia: 'fredericia',
  viborg: 'viborg',
  koge: 'koge',
  koege: 'koge',
  holstebro: 'holstebro',
  slagelse: 'slagelse',
  hillerod: 'hillerod',
  hilleroed: 'hillerod',
  sonderborg: 'sonderborg',
  soenderborg: 'sonderborg',
  svendborg: 'svendborg',
  hjorring: 'hjorring',
  hjoerring: 'hjorring',
  frederikshavn: 'frederikshavn',
  nyborg: 'nyborg',
  ringsted: 'ringsted',
  holbaek: 'holbaek',
  kalundborg: 'kalundborg',
  korsor: 'korsor',
  bornholm: 'ronne',
  ronne: 'ronne',
  roenne: 'ronne',
};

const SORT_PARAM: Record<FbSort, string | undefined> = {
  best_match: undefined,
  newest: 'creation_time_descend',
  price_asc: 'price_ascend',
  price_desc: 'price_descend',
};

/** Normalize a Danish city name to a safe Facebook Marketplace city slug. */
export function resolveDkCitySlug(city?: string): string {
  const raw = (city ?? 'copenhagen').trim().toLowerCase();
  if (!raw) return 'copenhagen';
  const ascii = raw
    .replace(/æ/g, 'ae')
    .replace(/ø/g, 'o')
    .replace(/å/g, 'aa')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-');

  const compact = ascii.replace(/-/g, '');
  if (DK_CITY_SLUGS[compact]) return DK_CITY_SLUGS[compact]!;
  if (DK_CITY_SLUGS[ascii]) return DK_CITY_SLUGS[ascii]!;
  if (!/^[a-z0-9][a-z0-9-]{1,47}$/.test(ascii)) {
    throw new Error(`Invalid city name for Facebook Marketplace: "${city}".`);
  }
  return ascii;
}

/** Build a validated Facebook Marketplace search URL. */
export function buildMarketplaceSearchUrl(opts: FbSearchUrlOptions): string {
  const query = opts.query.trim();
  if (!query) throw new Error('Search query must not be empty.');
  const slug = resolveDkCitySlug(opts.city);
  const url = new URL(`/marketplace/${slug}/search/`, FB_BASE);
  url.searchParams.set('query', query);
  if (opts.minPrice !== undefined) url.searchParams.set('minPrice', String(Math.max(0, Math.round(opts.minPrice))));
  if (opts.maxPrice !== undefined) url.searchParams.set('maxPrice', String(Math.max(0, Math.round(opts.maxPrice))));
  if (opts.daysSinceListed !== undefined && opts.daysSinceListed > 0) {
    url.searchParams.set('daysSinceListed', String(Math.round(opts.daysSinceListed)));
  }
  const sortVal = opts.sort ? SORT_PARAM[opts.sort] : undefined;
  if (sortVal) url.searchParams.set('sortBy', sortVal);
  url.searchParams.set('exact', 'false');
  return url.href;
}

/**
 * Validate a Facebook Marketplace item URL or numeric item ID and return the
 * canonical HTTPS item URL (`https://www.facebook.com/marketplace/item/<id>/`).
 */
export function normalizeMarketplaceItemUrl(urlOrId: string): { id: string; url: string } {
  const raw = urlOrId.trim();
  if (/^\d{5,25}$/.test(raw)) {
    return { id: raw, url: `${FB_BASE}/marketplace/item/${raw}/` };
  }
  const u = assertHttpsAllowedHost(raw, FB_HOST_RE, 'Facebook Marketplace');
  const m = u.pathname.match(/\/marketplace\/item\/(\d{5,25})(?:\/|$)/);
  if (!m?.[1]) {
    throw new Error('Expected a Facebook Marketplace listing URL (https://www.facebook.com/marketplace/item/<id>/) or numeric item ID.');
  }
  return { id: m[1], url: `${FB_BASE}/marketplace/item/${m[1]}/` };
}

/** Parse `<script type="application/json">` blobs from rendered HTML. */
export function extractJsonScripts(html: string): unknown[] {
  const out: unknown[] = [];
  for (const m of html.matchAll(/<script[^>]*type=["']application\/json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    const body = m[1]?.trim();
    if (!body || body.length > 5_000_000) continue;
    try {
      out.push(JSON.parse(body));
    } catch {
      // ignore non-JSON or truncated script tags
    }
  }
  return out;
}

/** Parse a JSON or newline-delimited JSON response from Facebook `/api/graphql/`. */
export function parseGraphqlBody(text: string): unknown[] {
  const trimmed = text.trim();
  if (!trimmed) return [];
  // Strip XSSI prefix Facebook occasionally prepends (`for (;;);`)
  const cleaned = trimmed.replace(/^for\s*\(\s*;\s*;\s*\)\s*;\s*/, '');
  try {
    return [JSON.parse(cleaned)];
  } catch {
    // Multi-part / streaming GraphQL responses are newline-delimited JSON objects
    const out: unknown[] = [];
    for (const line of cleaned.split(/\r?\n/)) {
      const s = line.trim();
      if (!s || s[0] !== '{') continue;
      try {
        out.push(JSON.parse(s));
      } catch {
        // skip non-JSON fragments
      }
    }
    return out;
  }
}

function asRecord(v: unknown): Record<string, unknown> | undefined {
  return v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : undefined;
}

function asString(v: unknown): string | undefined {
  return typeof v === 'string' && v.trim() ? v.trim() : undefined;
}

/** Parse a price number from either a structured amount or formatted Danish/English string. */
export function parsePriceAmount(amount: unknown, formatted?: string): number | undefined {
  if (typeof amount === 'number' && Number.isFinite(amount)) return amount;
  if (typeof amount === 'string' && amount.trim()) {
    const n = Number(amount.trim().replace(',', '.'));
    if (Number.isFinite(n)) return n;
  }
  if (!formatted) return undefined;
  if (/^(gratis|free)$/i.test(formatted.trim())) return 0;
  // Extract the numeric token so punctuation in currency labels ("kr.", "kr. 12.500") is ignored
  const digits = formatted.match(/\d(?:[\d.,]*\d)?/)?.[0];
  if (!digits) return undefined;
  let normalized = digits;
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(digits)) {
    normalized = digits.replace(/\./g, '').replace(',', '.');
  } else if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(digits)) {
    normalized = digits.replace(/,/g, '');
  } else if (/^\d+,\d{1,2}$/.test(digits)) {
    normalized = digits.replace(',', '.');
  } else {
    normalized = digits.replace(/[.,](?=\d{3}(?:\D|$))/g, '');
  }
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function extractLocation(obj: Record<string, unknown>): string | undefined {
  const loc = asRecord(obj.location) ?? asRecord(obj.location_text);
  const directText = asString(loc?.text);
  if (directText) return directText;
  const rg = asRecord(loc?.reverse_geocode);
  const cityPage = asRecord(rg?.city_page);
  const displayName = asString(cityPage?.display_name);
  if (displayName) return displayName;
  const parts = [asString(rg?.city), asString(rg?.state)].filter(Boolean);
  if (parts.length) return parts.join(', ');
  const rgDetailed = asRecord(obj.location_vanity_name) ? undefined : asString(obj.location_vanity_name);
  return rgDetailed;
}

function extractImage(obj: Record<string, unknown>): string | undefined {
  const primary = asRecord(obj.primary_listing_photo);
  const img = asRecord(primary?.image);
  return asString(img?.uri) ?? asString(primary?.uri);
}

function extractSellerName(obj: Record<string, unknown>): string | undefined {
  const seller = asRecord(obj.marketplace_listing_seller) ?? asRecord(obj.seller);
  return asString(seller?.name);
}

function extractDeliveryTypes(obj: Record<string, unknown>): string[] {
  const raw = obj.delivery_types;
  if (!Array.isArray(raw)) return [];
  return raw.filter((x): x is string => typeof x === 'string' && x.trim().length > 0);
}

function toListingFromNode(node: Record<string, unknown>): FbListing | undefined {
  const id = asString(node.id);
  if (!id || !/^\d{5,25}$/.test(id)) return undefined;

  const title =
    asString(node.marketplace_listing_title) ??
    asString(node.custom_title) ??
    asString(node.base_marketplace_listing_title);
  if (!title) return undefined;

  const priceObj = asRecord(node.listing_price) ?? asRecord(node.formatted_price);
  const formattedPrice =
    asString(priceObj?.formatted_amount) ??
    asString(priceObj?.formatted_amount_zeros_stripped) ??
    asString(priceObj?.text);
  const price = parsePriceAmount(priceObj?.amount, formattedPrice);
  const currency =
    asString(priceObj?.currency) ??
    (formattedPrice && /kr/i.test(formattedPrice) ? 'DKK' : 'DKK');

  return {
    id,
    title,
    url: `${FB_BASE}/marketplace/item/${id}/`,
    price,
    formattedPrice,
    currency,
    location: extractLocation(node),
    sellerName: extractSellerName(node),
    isSold: Boolean(node.is_sold),
    isPending: Boolean(node.is_pending),
    deliveryTypes: extractDeliveryTypes(node),
    image: extractImage(node),
  };
}

const MAX_WALK_DEPTH = 40;
const MAX_WALK_NODES = 120_000;

function walkObjects(roots: unknown[], visitor: (obj: Record<string, unknown>) => void): void {
  let visited = 0;
  const stack: Array<{ node: unknown; depth: number }> = [];
  for (let i = roots.length - 1; i >= 0; i--) {
    stack.push({ node: roots[i], depth: 0 });
  }
  while (stack.length > 0 && visited < MAX_WALK_NODES) {
    const cur = stack.pop()!;
    const { node, depth } = cur;
    if (!node || typeof node !== 'object' || depth > MAX_WALK_DEPTH) continue;
    visited++;
    if (Array.isArray(node)) {
      for (let i = node.length - 1; i >= 0; i--) {
        if (node[i] && typeof node[i] === 'object') {
          stack.push({ node: node[i], depth: depth + 1 });
        }
      }
      continue;
    }
    const rec = node as Record<string, unknown>;
    visitor(rec);
    const values = Object.values(rec);
    for (let i = values.length - 1; i >= 0; i--) {
      const v = values[i];
      if (v && typeof v === 'object') {
        stack.push({ node: v, depth: depth + 1 });
      }
    }
  }
}

/**
 * Extract deduplicated Marketplace search listings from parsed JSON payloads
 * (GraphQL responses and/or embedded HTML `<script type="application/json">` blobs).
 */
export function extractMarketplaceListings(
  payloads: unknown[],
  opts: { minPrice?: number; maxPrice?: number; includeSold?: boolean; limit?: number } = {},
): FbListing[] {
  const byId = new Map<string, FbListing>();

  walkObjects(payloads, (obj) => {
    const candidate = asRecord(obj.listing) ?? obj;
    const hasTitleKey =
      'marketplace_listing_title' in candidate ||
      'custom_title' in candidate ||
      'base_marketplace_listing_title' in candidate;
    if (!hasTitleKey) return;
    const parsed = toListingFromNode(candidate);
    if (!parsed) return;
    const prev = byId.get(parsed.id);
    if (!prev) {
      byId.set(parsed.id, parsed);
    } else {
      // Merge richer fields if a second occurrence includes location/seller/image
      byId.set(parsed.id, {
        ...prev,
        price: prev.price ?? parsed.price,
        formattedPrice: prev.formattedPrice ?? parsed.formattedPrice,
        location: prev.location ?? parsed.location,
        sellerName: prev.sellerName ?? parsed.sellerName,
        image: prev.image ?? parsed.image,
        isSold: prev.isSold || parsed.isSold,
        isPending: prev.isPending || parsed.isPending,
        deliveryTypes: prev.deliveryTypes.length ? prev.deliveryTypes : parsed.deliveryTypes,
      });
    }
  });

  let items = Array.from(byId.values());
  if (!opts.includeSold) items = items.filter((i) => !i.isSold);
  if (opts.minPrice !== undefined) items = items.filter((i) => i.price === undefined || i.price >= opts.minPrice!);
  if (opts.maxPrice !== undefined) items = items.filter((i) => i.price === undefined || i.price <= opts.maxPrice!);
  return items.slice(0, opts.limit ?? 15);
}

/**
 * Extract full details for a single Marketplace listing by ID from parsed JSON payloads.
 */
export function extractMarketplaceListingDetail(
  payloads: unknown[],
  expectedId: string,
): FbListingDetail | undefined {
  let base: FbListing | undefined;
  let description: string | undefined;
  let condition: string | undefined;
  let category: string | undefined;
  let previousPrice: string | undefined;
  let listedAt: string | undefined;
  const photos = new Set<string>();

  walkObjects(payloads, (obj) => {
    const id = asString(obj.id);
    if (id !== expectedId) return;

    const listing = toListingFromNode(obj);
    if (listing) {
      base = base
        ? {
            ...base,
            price: base.price ?? listing.price,
            formattedPrice: base.formattedPrice ?? listing.formattedPrice,
            location: base.location ?? listing.location,
            sellerName: base.sellerName ?? listing.sellerName,
            image: base.image ?? listing.image,
            isSold: base.isSold || listing.isSold,
            isPending: base.isPending || listing.isPending,
            deliveryTypes: base.deliveryTypes.length ? base.deliveryTypes : listing.deliveryTypes,
          }
        : listing;
    }

    const descObj = asRecord(obj.redacted_description) ?? asRecord(obj.description);
    const descText = asString(descObj?.text) ?? asString(obj.description);
    if (descText && (!description || descText.length > description.length)) {
      description = descText;
    }

    const strike = asRecord(obj.strikethrough_price);
    previousPrice = previousPrice ?? asString(strike?.formatted_amount);

    const catObj = asRecord(obj.marketplace_listing_category);
    category = category ?? asString(catObj?.name) ?? asString(obj.marketplace_listing_category_name);

    const cond = asString(obj.condition) ?? asString(asRecord(obj.attribute_data)?.condition);
    if (cond) condition = condition ?? cond;

    if (Array.isArray(obj.attribute_data)) {
      for (const attr of obj.attribute_data) {
        const rec = asRecord(attr);
        const name = asString(rec?.attribute_name) ?? asString(rec?.label);
        const val = asString(rec?.value);
        if (name && val && /condition|stand/i.test(name)) {
          condition = condition ?? val;
        }
      }
    }

    if (typeof obj.creation_time === 'number' && obj.creation_time > 1_000_000_000) {
      listedAt = listedAt ?? new Date(obj.creation_time * 1000).toISOString();
    }

    if (Array.isArray(obj.listing_photos)) {
      for (const p of obj.listing_photos) {
        const uri = asString(asRecord(asRecord(p)?.image)?.uri) ?? asString(asRecord(p)?.uri);
        if (uri) photos.add(uri);
      }
    }
    const primary = extractImage(obj);
    if (primary) photos.add(primary);
  });

  if (!base) return undefined;
  return {
    ...base,
    description,
    condition,
    category,
    previousPrice,
    listedAt,
    photos: Array.from(photos),
  };
}

export type FbAccessBlock = 'login_wall' | 'checkpoint' | null;

/** Detect whether Facebook redirected to a login wall or security checkpoint. */
export function detectAccessBlock(finalUrl: string, html: string): FbAccessBlock {
  const lowerUrl = finalUrl.toLowerCase();
  if (/\/checkpoint(\/|$|\?)|\/two_step_verification/.test(lowerUrl)) {
    return 'checkpoint';
  }
  if (/\/login(\.php|\/|\?|$)/.test(lowerUrl)) {
    return 'login_wall';
  }
  if (
    /you must log in to continue|log in to facebook|log ind for at fortsætte|du skal logge ind for at fortsætte|opret en konto eller log ind på facebook/i.test(
      html,
    )
  ) {
    return 'login_wall';
  }
  return null;
}
