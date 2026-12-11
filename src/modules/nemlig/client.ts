/**
 * Native TypeScript client for nemlig.com (ported from thrugz/nemlig).
 * Uses your own customer login (NEMLIG_USERNAME / NEMLIG_PASSWORD).
 * Never places an order: checkout stays with the user on nemlig.com.
 */

import { randomUUID } from 'node:crypto';
import { CookieJar } from 'tough-cookie';

const BASE = 'https://www.nemlig.com';
const SEARCH = 'https://webapi.prod.knl.nemlig.it/searchgateway/api/search';
const HEADERS: Record<string, string> = {
  'Device-Size': 'desktop',
  Platform: 'web',
  Version: '11.201.0',
  Accept: 'application/json',
};

const TOKEN_TTL_MS = 280_000;
const PARAMS_TTL_MS = 1_800_000;

export class NemligError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NemligError';
  }
}

export interface NemligProduct {
  id: number;
  name: string;
  price: number | null;
  unitPrice: string;
  labels: string[];
  organic: boolean;
}

export interface NemligBasketLine {
  productId: number;
  name: string;
  quantity: number;
  price?: number;
  totalPrice?: number;
}

export interface NemligBasket {
  total?: number;
  lines: NemligBasketLine[];
  raw: Record<string, unknown>;
}

export class NemligClient {
  private bearer = '';
  private xsrf = '';
  private authAt = 0;
  private searchParams: Record<string, string> | undefined;
  private paramsAt = 0;
  private cookies = new CookieJar();

  constructor(
    private readonly username: string,
    private readonly password: string,
    private readonly fetchImpl: typeof fetch = fetch,
  ) {
    if (!username.trim() || !password) {
      throw new NemligError('Missing Nemlig credentials. Set NEMLIG_USERNAME and NEMLIG_PASSWORD.');
    }
  }

  static fromEnv(env: NodeJS.ProcessEnv = process.env): NemligClient {
    const user = (env.NEMLIG_USERNAME || env.NEMLIG_USER || '').trim();
    const pass = env.NEMLIG_PASSWORD || '';
    return new NemligClient(user, pass);
  }

  private async req(
    urlOrPath: string,
    init: { method?: string; headers?: Record<string, string>; json?: unknown } = {},
  ): Promise<{ status: number; json: unknown; headers: Headers }> {
    const url = urlOrPath.startsWith('http') ? urlOrPath : `${BASE}${urlOrPath}`;
    const cookie = await this.cookies.getCookieString(url);
    const headers: Record<string, string> = { ...HEADERS, ...init.headers };
    if (cookie) headers.cookie = cookie;
    let body: string | undefined;
    if (init.json !== undefined) {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify(init.json);
    }
    const res = await this.fetchImpl(url, { method: init.method ?? 'GET', headers, body });
    const sc = typeof res.headers.getSetCookie === 'function' ? res.headers.getSetCookie() : [];
    for (const line of sc) {
      await this.cookies.setCookie(line, url).catch(() => undefined);
    }
    const text = await res.text();
    let parsed: unknown = null;
    if (text) {
      try {
        parsed = JSON.parse(text);
      } catch {
        if (res.status < 400) throw new NemligError(`${urlOrPath}: response was not JSON`);
      }
    }
    return { status: res.status, json: parsed, headers: res.headers };
  }

  private async login(): Promise<void> {
    const af = await this.req('/webapi/AntiForgery');
    if (af.status >= 400) throw new NemligError(`anti-forgery token: HTTP ${af.status}`);
    let xsrf = '';
    if (af.json && typeof af.json === 'object') {
      const obj = af.json as Record<string, unknown>;
      xsrf = String(obj.Value || obj.antiForgeryToken || '');
    } else if (typeof af.json === 'string') {
      xsrf = af.json;
    }
    if (!xsrf) {
      const list = await this.cookies.getCookies(BASE);
      xsrf = list.find((c) => c.key === 'XSRF-COOKIE-TOKEN')?.value || af.headers.get('x-xsrf-token') || '';
    }
    if (!xsrf) throw new NemligError('login: no anti-forgery token');

    const tok = await this.req('/webapi/Token', { headers: { 'X-XSRF-TOKEN': xsrf } });
    if (tok.status >= 400) throw new NemligError(`bearer token: HTTP ${tok.status}`);
    let bearer = '';
    if (typeof tok.json === 'string') bearer = tok.json;
    else if (tok.json && typeof tok.json === 'object') {
      const obj = tok.json as Record<string, unknown>;
      bearer = String(obj.access_token || obj.token || '');
    }
    if (!bearer) throw new NemligError('login: no bearer token');

    const loginRes = await this.req('/webapi/login', {
      method: 'POST',
      headers: { 'X-XSRF-TOKEN': xsrf, Authorization: `Bearer ${bearer}` },
      json: { Username: this.username, Password: this.password },
    });
    if (loginRes.status >= 400) throw new NemligError(`login: HTTP ${loginRes.status}`);
    if (loginRes.json && typeof loginRes.json === 'object') {
      const obj = loginRes.json as Record<string, unknown>;
      if (obj.IsLoggedIn === false) {
        throw new NemligError(`login refused: ${String(obj.ErrorMessage || 'unknown reason')}`);
      }
    }
    this.bearer = bearer;
    this.xsrf = xsrf;
    this.authAt = Date.now();
  }

  private async authHeaders(): Promise<Record<string, string>> {
    if (!this.bearer || Date.now() - this.authAt > TOKEN_TTL_MS) {
      await this.login();
    }
    return {
      Authorization: `Bearer ${this.bearer}`,
      'X-XSRF-TOKEN': this.xsrf,
      'X-Correlation-Id': randomUUID(),
    };
  }

  private async getSearchParams(): Promise<Record<string, string>> {
    if (this.searchParams && Date.now() - this.paramsAt < PARAMS_TTL_MS) return this.searchParams;
    const h = await this.authHeaders();
    const appRes = await this.req('/webapi/v2/AppSettings/Website', { headers: h });
    if (appRes.status >= 400) throw new NemligError(`app settings: HTTP ${appRes.status}`);
    const timestamp = String(((appRes.json as Record<string, unknown> | null) ?? {}).CombinedProductsAndSitecoreTimestamp ?? '');

    const pageRes = await this.req('/?GetAsJson=1', { headers: h });
    if (pageRes.status >= 400) throw new NemligError(`page settings: HTTP ${pageRes.status}`);
    const page = (pageRes.json as Record<string, unknown> | null) ?? {};
    const settings = (page.Settings as Record<string, unknown> | undefined) ?? page;
    const params = {
      timestamp,
      timeslotUtc: String(settings.TimeslotUtc ?? ''),
      deliveryZoneId: String(settings.DeliveryZoneId ?? ''),
    };
    if (!params.timestamp || !params.timeslotUtc || !params.deliveryZoneId) {
      throw new NemligError('search parameters missing from page settings');
    }
    this.searchParams = params;
    this.paramsAt = Date.now();
    return params;
  }

  async search(query: string, limit = 10): Promise<NemligProduct[]> {
    const sp = await this.getSearchParams();
    const qs = new URLSearchParams({ query, take: String(limit), ...sp });
    const res = await this.req(`${SEARCH}?${qs}`, { headers: await this.authHeaders() });
    if (res.status >= 400) throw new NemligError(`search "${query}": HTTP ${res.status}`);
    const data = (res.json as Record<string, unknown> | null) ?? {};
    const raw = data.Products ?? data.products ?? [];
    const items: Record<string, unknown>[] = Array.isArray(raw)
      ? (raw as Record<string, unknown>[])
      : Array.isArray((raw as Record<string, unknown>)?.Products)
        ? ((raw as Record<string, unknown>).Products as Record<string, unknown>[])
        : [];
    return items
      .filter((p) => p.Id || p.ProductId)
      .map((p) => {
        const labels = Array.isArray(p.Labels)
          ? p.Labels.map((l) => (typeof l === 'object' && l ? String((l as Record<string, unknown>).Name ?? '') : String(l))).filter(Boolean)
          : [];
        const name = String(p.Name ?? '');
        const price = typeof p.Price === 'number' ? p.Price : null;
        return {
          id: Number(p.Id ?? p.ProductId),
          name,
          price,
          unitPrice: String(p.UnitPrice ?? ''),
          labels,
          organic: labels.some((l) => l.toLowerCase().includes('kologisk')) || name.toLowerCase().includes('øko'),
        };
      });
  }

  async basket(): Promise<NemligBasket> {
    const res = await this.req('/webapi/basket/GetBasket', { headers: await this.authHeaders() });
    if (res.status >= 400) throw new NemligError(`basket: HTTP ${res.status}`);
    const raw = (res.json as Record<string, unknown> | null) ?? {};
    const rawLines = (raw.Lines ?? raw.lines ?? []) as Record<string, unknown>[];
    const lines: NemligBasketLine[] = rawLines.map((l) => ({
      productId: Number(l.ProductId ?? l.productId ?? l.Id ?? 0),
      name: String(l.ProductName ?? l.Name ?? l.name ?? `(product ${l.ProductId ?? l.Id ?? '?'})`),
      quantity: Number(l.Quantity ?? l.quantity ?? 0),
      price: typeof l.Price === 'number' ? l.Price : undefined,
      totalPrice: typeof l.TotalPrice === 'number' ? l.TotalPrice : undefined,
    }));
    return {
      total: typeof raw.Total === 'number' ? raw.Total : typeof raw.TotalProductPrice === 'number' ? raw.TotalProductPrice : undefined,
      lines,
      raw,
    };
  }

  async setQuantity(productId: number, quantity: number): Promise<void> {
    const res = await this.req('/webapi/basket/AddToBasket', {
      method: 'POST',
      headers: await this.authHeaders(),
      json: { ProductId: Math.trunc(productId), Quantity: Math.trunc(quantity) },
    });
    if (res.status >= 400) throw new NemligError(`set quantity of ${productId}: HTTP ${res.status}`);
  }

  async add(productId: number, quantity = 1): Promise<number> {
    const b = await this.basket();
    const existing = b.lines.find((l) => l.productId === Math.trunc(productId))?.quantity ?? 0;
    const next = existing + Math.trunc(quantity);
    await this.setQuantity(productId, next);
    return next;
  }

  async remove(productId: number): Promise<void> {
    await this.setQuantity(productId, 0);
  }

  async clear(): Promise<number> {
    const b = await this.basket();
    for (const line of b.lines) {
      await this.remove(line.productId);
    }
    return b.lines.length;
  }
}
