/**
 * Public read-only client for GulogGratis.dk (Danish classifieds marketplace).
 * Reads standard Schema.org JSON-LD (ItemList / Product) from public pages with
 * a polite 1.5 s minimum gap and 5-minute cache. Personal, low-volume use only.
 */

import { assertHttpsAllowedHost, fetchWithRedirectGuard, setBoundedCache } from '../../core/http-guard.js';

const BASE = 'https://www.guloggratis.dk';
const GG_HOST_RE = /(^|\.)guloggratis\.dk$/;
const UA =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

export interface GgListing {
  name: string;
  url: string;
  price?: number;
  currency: string;
  condition?: string;
  image?: string;
}

export interface GgListingDetail extends GgListing {
  description?: string;
  location?: string;
}

function extractJsonLd(html: string): unknown[] {
  const out: unknown[] = [];
  for (const m of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)) {
    try {
      const parsed = JSON.parse(m[1]!);
      if (Array.isArray(parsed)) out.push(...parsed);
      else out.push(parsed);
    } catch {
      // ignore malformed ld+json block
    }
  }
  return out;
}

function friendlyCondition(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  if (/NewCondition/i.test(raw)) return 'Ny';
  if (/UsedCondition/i.test(raw)) return 'Brugt';
  if (/RefurbishedCondition/i.test(raw)) return 'Istandsat';
  return raw;
}

export function parseGgSearchHtml(html: string): GgListing[] {
  const blocks = extractJsonLd(html);
  const itemList = blocks.find(
    (b): b is { '@type'?: string; itemListElement?: { item?: Record<string, unknown> }[] } =>
      Boolean(b && typeof b === 'object' && (b as Record<string, unknown>)['@type'] === 'ItemList'),
  );
  if (!itemList?.itemListElement) return [];
  const out: GgListing[] = [];
  for (const entry of itemList.itemListElement) {
    const item = entry.item;
    if (!item || typeof item.name !== 'string' || typeof item.url !== 'string') continue;
    const offers = item.offers as { price?: string | number | null; priceCurrency?: string } | undefined;
    const rawPrice = offers?.price;
    const numPrice =
      rawPrice !== undefined && rawPrice !== null && String(rawPrice).trim() !== '' ? Number(rawPrice) : undefined;
    out.push({
      name: item.name.trim(),
      url: item.url,
      price: numPrice !== undefined && Number.isFinite(numPrice) ? numPrice : undefined,
      currency: offers?.priceCurrency || 'DKK',
      condition: friendlyCondition(typeof item.itemCondition === 'string' ? item.itemCondition : undefined),
      image: typeof item.image === 'string' ? item.image : undefined,
    });
  }
  return out;
}

export function parseGgListingHtml(html: string, fallbackUrl: string): GgListingDetail {
  const blocks = extractJsonLd(html);
  const prod = blocks.find(
    (b): b is Record<string, unknown> =>
      Boolean(b && typeof b === 'object' && (b as Record<string, unknown>)['@type'] === 'Product'),
  );
  if (!prod) throw new Error('Could not find listing details on that GulogGratis page.');
  const offers = prod.offers as { price?: string | number | null; priceCurrency?: string; availableAtOrFrom?: { name?: string; address?: { addressLocality?: string; postalCode?: string } } } | undefined;
  const rawPrice = offers?.price;
  const numPrice =
    rawPrice !== undefined && rawPrice !== null && String(rawPrice).trim() !== '' ? Number(rawPrice) : undefined;
  const addr = offers?.availableAtOrFrom?.address;
  const location = [addr?.postalCode, addr?.addressLocality].filter(Boolean).join(' ') || offers?.availableAtOrFrom?.name;
  return {
    name: String(prod.name ?? '(no title)').trim(),
    url: String(prod.url ?? fallbackUrl),
    price: numPrice !== undefined && Number.isFinite(numPrice) ? numPrice : undefined,
    currency: offers?.priceCurrency || 'DKK',
    condition: friendlyCondition(typeof prod.itemCondition === 'string' ? prod.itemCondition : undefined),
    image: typeof prod.image === 'string' ? prod.image : Array.isArray(prod.image) ? String(prod.image[0] ?? '') : undefined,
    description: typeof prod.description === 'string' ? prod.description.trim() : undefined,
    location,
  };
}

export class GulogGratisClient {
  private nextSlotAt = 0;
  private cache = new Map<string, { at: number; html: string }>();

  constructor(private readonly fetchImpl: typeof fetch = fetch) {}

  private async getHtml(url: string): Promise<string> {
    const u = assertHttpsAllowedHost(url, GG_HOST_RE, 'GulogGratis', BASE);
    const href = u.href;
    const hit = this.cache.get(href);
    if (hit && Date.now() - hit.at < 5 * 60_000) return hit.html;

    const now = Date.now();
    const scheduled = Math.max(now, this.nextSlotAt);
    this.nextSlotAt = scheduled + 1500;
    const wait = scheduled - now;
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    const { res } = await fetchWithRedirectGuard(
      this.fetchImpl,
      href,
      {
        headers: { 'user-agent': UA, accept: 'text/html,application/xhtml+xml', 'accept-language': 'da-DK,da;q=0.9' },
      },
      { allowedHostPattern: GG_HOST_RE, label: 'GulogGratis', base: BASE },
    );
    if (res.status === 404) throw new Error('Listing or search not found on GulogGratis.dk.');
    if (!res.ok) throw new Error(`GulogGratis.dk answered HTTP ${res.status}`);
    const html = await res.text();
    setBoundedCache(this.cache, href, { at: Date.now(), html }, 100);
    return html;
  }

  async search(query: string, opts: { minPrice?: number; maxPrice?: number; limit?: number } = {}): Promise<GgListing[]> {
    const slug = encodeURIComponent(query.trim().toLowerCase().replace(/[/\\]+/g, ' ').replace(/\s+/g, '-'));
    if (!slug) throw new Error('Search query must not be empty.');
    const html = await this.getHtml(`${BASE}/kategori/q-${slug}`);
    let items = parseGgSearchHtml(html);
    if (opts.minPrice !== undefined) items = items.filter((i) => i.price !== undefined && i.price >= opts.minPrice!);
    if (opts.maxPrice !== undefined) items = items.filter((i) => i.price !== undefined && i.price <= opts.maxPrice!);
    return items.slice(0, opts.limit ?? 20);
  }

  async getListing(url: string): Promise<GgListingDetail> {
    const html = await this.getHtml(url);
    return parseGgListingHtml(html, url);
  }
}
