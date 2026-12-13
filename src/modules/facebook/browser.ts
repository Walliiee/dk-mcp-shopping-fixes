/**
 * Local-only Chromium browser runner for Facebook Marketplace (experimental).
 *
 * Never runs on hosted dkmcp.dk. Uses the user's already-installed local Chromium
 * browser via `playwright-core` (reusing `findBrowser` from `dba/login.ts`).
 *
 * Modes:
 *   - `logged_out`: Fresh ephemeral temp profile (deleted on close). Zero FB login,
 *     zero risk to a personal Facebook account. May hit EU login walls depending on IP.
 *   - `profile`:    Dedicated persistent local Chromium profile (`~/.config/dk-mcp/fb-profile`,
 *     mode 0700) populated once via `dk-mcp login facebook`.
 *   - `auto`:       Uses `profile` if the user explicitly ran `dk-mcp login facebook`,
 *     otherwise tries `logged_out`.
 *
 * Polite personal use only:
 *   - Serialised queue (one navigation at a time)
 *   - Minimum 4 s gap between live loads + 5-minute bounded cache
 *   - Read-only (no messaging, posting, or background polling)
 *   - Idle headless browser automatically closes after 2 minutes
 */

import { existsSync, rmSync } from 'node:fs';
import { chmod, mkdir, mkdtemp, rm } from 'node:fs/promises';
import { homedir, tmpdir } from 'node:os';
import { join } from 'node:path';
import type { BrowserContext, Page, Response as PwResponse } from 'playwright-core';
import { setBoundedCache } from '../../core/http-guard.js';
import { findBrowser } from '../dba/login.js';
import { readIfExists, writeFileAtomic } from '../dba/store/files.js';
import {
  FB_BASE,
  FbListing,
  FbListingDetail,
  FbSort,
  buildMarketplaceSearchUrl,
  detectAccessBlock,
  extractJsonScripts,
  extractMarketplaceListingDetail,
  extractMarketplaceListings,
  normalizeMarketplaceItemUrl,
  parseGraphqlBody,
  parsePriceAmount,
} from './parser.js';

export type FbAuthMode = 'auto' | 'logged_out' | 'profile';

export interface FbSearchOptions {
  query: string;
  city?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: FbSort;
  daysSinceListed?: number;
  includeSold?: boolean;
  limit?: number;
  mode?: FbAuthMode;
  headful?: boolean;
}

export interface FbSearchResult {
  items: FbListing[];
  usedMode: 'logged_out' | 'profile';
  searchUrl: string;
  cached: boolean;
}

export interface FbListingResult {
  detail: FbListingDetail;
  usedMode: 'logged_out' | 'profile';
  cached: boolean;
}

const MIN_GAP_MS = 4_000;
const CACHE_TTL_MS = 5 * 60_000;
const MAX_CACHE_ENTRIES = 50;
const NAV_TIMEOUT_MS = 20_000;
const IDLE_CLOSE_MS = 2 * 60_000;
const LOGIN_TIMEOUT_MS = 10 * 60_000;
const MAX_GQL_RESPONSES = 30;
const MAX_GQL_BYTES = 4_000_000;

export function fbProfileDir(env: NodeJS.ProcessEnv = process.env): string {
  return env.DK_FB_PROFILE_DIR?.trim() || join(homedir(), '.config', 'dk-mcp', 'fb-profile');
}

function profileMarkerPath(env: NodeJS.ProcessEnv = process.env): string {
  return join(fbProfileDir(env), 'dk-mcp-profile.json');
}

export async function getFbProfileInfo(
  env: NodeJS.ProcessEnv = process.env,
): Promise<{ savedAt: string } | undefined> {
  const buf = await readIfExists(profileMarkerPath(env));
  if (!buf) return undefined;
  try {
    const parsed = JSON.parse(buf.toString('utf8')) as { savedAt?: unknown };
    if (typeof parsed.savedAt === 'string') return { savedAt: parsed.savedAt };
  } catch {
    // corrupt marker
  }
  return undefined;
}

export function hasFbProfileSync(env: NodeJS.ProcessEnv = process.env): boolean {
  return existsSync(profileMarkerPath(env));
}

export async function deleteFbProfile(env: NodeJS.ProcessEnv = process.env): Promise<void> {
  await rm(fbProfileDir(env), { recursive: true, force: true });
}

export function resolveFbBrowser(env: NodeJS.ProcessEnv = process.env): string | undefined {
  const override = env.DK_FB_BROWSER?.trim();
  if (override) {
    if (!existsSync(override)) {
      throw new Error(`DK_FB_BROWSER points to ${override}, which does not exist.`);
    }
    return override;
  }
  return findBrowser({ env });
}

async function importPlaywright(): Promise<typeof import('playwright-core')> {
  try {
    return await import('playwright-core');
  } catch {
    throw new Error('playwright-core is not installed. Run `npm install` in the dk-mcp folder.');
  }
}

/**
 * Interactive local login for the optional dedicated Facebook Marketplace browser profile.
 * Opens a real Chromium window using `~/.config/dk-mcp/fb-profile` (0700).
 * Nothing is typed for you and no credentials leave your computer.
 */
export async function loginFacebook(
  log: (s: string) => void = (s) => process.stderr.write(`${s}\n`),
  env: NodeJS.ProcessEnv = process.env,
): Promise<void> {
  const pw = await importPlaywright();
  const executablePath = resolveFbBrowser(env);
  const dir = fbProfileDir(env);
  await mkdir(dir, { recursive: true, mode: 0o700 });
  await chmod(dir, 0o700).catch(() => undefined);

  log('⚠️  Experimental local-only Facebook Marketplace profile');
  log('   Automating a logged-in Facebook session is against Meta ToS and can trigger');
  log('   security checkpoints if overused. Use low-volume personal searches only.');
  log(`   Profile directory (local only, 0700): ${dir}`);

  const ctx = await pw.chromium
    .launchPersistentContext(dir, {
      ...(executablePath ? { executablePath } : {}),
      headless: false,
      viewport: null,
      locale: 'da-DK',
    })
    .catch((e: Error) => {
      throw new Error(
        `Could not open a browser for Facebook login (${e.message.split('\n')[0]}). ` +
          'Set DK_FB_BROWSER to a Chromium-based browser path, or run `npx playwright-core install chromium`.',
      );
    });

  if (executablePath) log(`Using ${executablePath.split(/[\\/]/).pop()}.`);
  try {
    const page = ctx.pages()[0] ?? (await ctx.newPage());
    await page.goto(`${FB_BASE}/marketplace/`, { waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT_MS }).catch(() => undefined);
    log('Log in to Facebook in the browser window that opened (accept cookies/2FA as usual). Waiting up to 10 minutes...');
    const deadline = Date.now() + LOGIN_TIMEOUT_MS;
    let loggedIn = false;
    while (Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 2000));
      if (page.isClosed()) throw new Error('The Facebook login window was closed before login completed.');
      const cookies = await ctx.cookies('https://www.facebook.com').catch(() => []);
      const hasUser = cookies.some((c) => c.name === 'c_user' && /^\d+$/.test(c.value));
      const hasXs = cookies.some((c) => c.name === 'xs' && c.value.length > 0);
      if (hasUser && hasXs && !/\/(login|checkpoint|two_step_verification)/i.test(page.url())) {
        loggedIn = true;
        break;
      }
    }
    if (!loggedIn) throw new Error('Timed out waiting for Facebook login.');
    await writeFileAtomic(
      profileMarkerPath(env),
      JSON.stringify({ v: 1, savedAt: new Date().toISOString(), mode: 'local-profile' }, null, 2),
    );
    log('Facebook Marketplace local profile saved. Searches in dk-mcp will reuse this profile locally.');
  } finally {
    await ctx.close().catch(() => undefined);
  }
}

async function dismissOverlays(page: Page): Promise<void> {
  // Prefer essential-only cookie consent in DA/EN, then dismiss promotional login modal if shown.
  const buttonPatterns = [
    /^Afvis valgfrie cookies$/i,
    /^Kun nødvendige cookies$/i,
    /^Decline optional cookies$/i,
    /^Only allow essential cookies$/i,
    /^Tillad alle cookies$/i,
    /^Allow all cookies$/i,
  ];
  for (const rx of buttonPatterns) {
    const btn = page.getByRole('button', { name: rx }).first();
    if (await btn.isVisible({ timeout: 350 }).catch(() => false)) {
      await btn.click({ timeout: 1500 }).catch(() => undefined);
      await page.waitForTimeout(400);
      break;
    }
  }
  const closeSelectors = ['div[aria-label="Luk"]', 'div[aria-label="Close"]', 'button[aria-label="Luk"]', 'button[aria-label="Close"]'];
  for (const sel of closeSelectors) {
    const el = page.locator(sel).first();
    if (await el.isVisible({ timeout: 300 }).catch(() => false)) {
      await el.click({ timeout: 1000 }).catch(() => undefined);
      await page.waitForTimeout(300);
      break;
    }
  }
}

async function extractDomFallbackListings(page: Page): Promise<FbListing[]> {
  const raw = await page
    .evaluate(() => {
      const anchors = Array.from(document.querySelectorAll('a[href*="/marketplace/item/"]'));
      const seen = new Set<string>();
      const out: Array<{ id: string; text: string; img?: string }> = [];
      for (const a of anchors) {
        const href = a.getAttribute('href') || '';
        const m = href.match(/\/marketplace\/item\/(\d{5,25})/);
        if (!m || !m[1] || seen.has(m[1])) continue;
        seen.add(m[1]);
        const text = (a.textContent || '').trim();
        const img = a.querySelector('img')?.getAttribute('src') || undefined;
        if (text) out.push({ id: m[1], text, img });
      }
      return out;
    })
    .catch(() => []);

  const listings: FbListing[] = [];
  for (const row of raw) {
    const lines = row.text
      .split(/\n+/)
      .map((s) => s.trim())
      .filter(Boolean);
    if (!lines.length) continue;
    const priceLine = lines.find((l) => /(\bkr\.?\b|dkk|gratis|free|\d)/i.test(l) && l.length < 32);
    const title = lines.find((l) => l !== priceLine) ?? lines[0]!;
    const location = lines.find((l) => l !== priceLine && l !== title);
    listings.push({
      id: row.id,
      title,
      url: `${FB_BASE}/marketplace/item/${row.id}/`,
      price: parsePriceAmount(undefined, priceLine),
      formattedPrice: priceLine,
      currency: 'DKK',
      location,
      isSold: false,
      isPending: false,
      deliveryTypes: [],
      image: row.img,
    });
  }
  return listings;
}

export interface FbPageSnapshot {
  finalUrl: string;
  html: string;
  graphqlPayloads: unknown[];
  domFallbackListings: FbListing[];
  usedMode: 'logged_out' | 'profile';
}

export type FbPageFetcher = (url: string, opts: { mode: 'logged_out' | 'profile'; headful?: boolean }) => Promise<FbPageSnapshot>;

export class FacebookMarketplaceClient {
  private lastFetchAt = 0;
  private queue: Promise<void> = Promise.resolve();
  private searchCache = new Map<string, { at: number; value: FbSearchResult }>();
  private detailCache = new Map<string, { at: number; value: FbListingResult }>();

  // Warm pooled Chromium context (reused across calls for up to IDLE_CLOSE_MS)
  private ctx?: BrowserContext;
  private ctxMode?: 'logged_out' | 'profile';
  private ctxHeadful?: boolean;
  private tempProfileDir?: string;
  private idleTimer?: NodeJS.Timeout;
  private exitCleanup?: () => void;

  constructor(
    private readonly env: NodeJS.ProcessEnv = process.env,
    private readonly customFetcher?: FbPageFetcher,
  ) {}

  private enqueue<T>(fn: () => Promise<T>): Promise<T> {
    const run = this.queue.then(fn, fn);
    this.queue = run.then(
      () => undefined,
      () => undefined,
    );
    return run;
  }

  private resolveMode(requested: FbAuthMode = 'auto'): 'logged_out' | 'profile' {
    if (requested === 'logged_out') return 'logged_out';
    if (requested === 'profile') {
      if (!hasFbProfileSync(this.env)) {
        throw new Error('No local Facebook profile saved yet. Run `dk-mcp login facebook` first, or use mode="logged_out".');
      }
      return 'profile';
    }
    return hasFbProfileSync(this.env) ? 'profile' : 'logged_out';
  }

  private scheduleIdleClose(): void {
    if (this.idleTimer) clearTimeout(this.idleTimer);
    this.idleTimer = setTimeout(() => {
      void this.close();
    }, IDLE_CLOSE_MS);
    this.idleTimer.unref();
  }

  async close(): Promise<void> {
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
      this.idleTimer = undefined;
    }
    if (this.exitCleanup) {
      process.off('exit', this.exitCleanup);
      this.exitCleanup = undefined;
    }
    const ctx = this.ctx;
    const tmp = this.tempProfileDir;
    this.ctx = undefined;
    this.ctxMode = undefined;
    this.ctxHeadful = undefined;
    this.tempProfileDir = undefined;
    if (ctx) await ctx.close().catch(() => undefined);
    if (tmp) await rm(tmp, { recursive: true, force: true }).catch(() => undefined);
  }

  private async ensureContext(mode: 'logged_out' | 'profile', headful = false): Promise<BrowserContext> {
    if (this.ctx && this.ctxMode === mode && this.ctxHeadful === headful) {
      return this.ctx;
    }
    await this.close();
    const pw = await importPlaywright();
    const executablePath = resolveFbBrowser(this.env);

    let dir: string;
    if (mode === 'profile') {
      dir = fbProfileDir(this.env);
      await mkdir(dir, { recursive: true, mode: 0o700 });
    } else {
      dir = await mkdtemp(join(tmpdir(), 'dk-mcp-fb-'));
      this.tempProfileDir = dir;
      this.exitCleanup = () => {
        try {
          rmSync(dir, { recursive: true, force: true });
        } catch {
          // best-effort cleanup
        }
      };
      process.once('exit', this.exitCleanup);
    }

    const ctx = await pw.chromium
      .launchPersistentContext(dir, {
        ...(executablePath ? { executablePath } : {}),
        headless: !headful,
        locale: 'da-DK',
        viewport: { width: 1280, height: 900 },
      })
      .catch(async (e: Error) => {
        if (this.exitCleanup) {
          process.off('exit', this.exitCleanup);
          this.exitCleanup = undefined;
        }
        if (this.tempProfileDir) {
          await rm(this.tempProfileDir, { recursive: true, force: true }).catch(() => undefined);
          this.tempProfileDir = undefined;
        }
        throw new Error(
          `Could not launch local Chromium for Facebook Marketplace (${e.message.split('\n')[0]}). ` +
            'Set DK_FB_BROWSER to a Chromium-based browser path, or run `npx playwright-core install chromium`.',
        );
      });

    this.ctx = ctx;
    this.ctxMode = mode;
    this.ctxHeadful = headful;
    return ctx;
  }

  private async fetchPage(url: string, opts: { mode: 'logged_out' | 'profile'; headful?: boolean }): Promise<FbPageSnapshot> {
    if (this.customFetcher) return this.customFetcher(url, opts);

    const wait = this.lastFetchAt + MIN_GAP_MS - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));

    const ctx = await this.ensureContext(opts.mode, Boolean(opts.headful));
    const page = await ctx.newPage();
    const graphqlPayloads: unknown[] = [];
    const pendingReads: Promise<void>[] = [];

    const onResponse = (res: PwResponse) => {
      if (graphqlPayloads.length >= MAX_GQL_RESPONSES) return;
      const resUrl = res.url();
      if (!/^https:\/\/(?:www\.|m\.)?facebook\.com\/api\/graphql\/?/i.test(resUrl)) return;
      if (res.status() < 200 || res.status() >= 300) return;
      const p = res
        .text()
        .then((body) => {
          if (body.length > MAX_GQL_BYTES) return;
          for (const parsed of parseGraphqlBody(body)) {
            if (graphqlPayloads.length < MAX_GQL_RESPONSES) graphqlPayloads.push(parsed);
          }
        })
        .catch(() => undefined);
      pendingReads.push(p);
    };

    page.on('response', onResponse);
    try {
      await page.goto(url, { waitUntil: 'domcontentloaded', timeout: NAV_TIMEOUT_MS });
      await dismissOverlays(page);
      // Wait briefly for Marketplace hydration / item anchors to appear
      await page.waitForSelector('a[href*="/marketplace/item/"]', { timeout: 5_000 }).catch(() => undefined);
      await page.waitForTimeout(1_000);
      await Promise.allSettled(pendingReads);

      const finalUrl = page.url();
      const html = await page.content();
      const domFallbackListings = await extractDomFallbackListings(page);
      this.lastFetchAt = Date.now();
      return { finalUrl, html, graphqlPayloads, domFallbackListings, usedMode: opts.mode };
    } finally {
      page.off('response', onResponse);
      await page.close().catch(() => undefined);
      this.scheduleIdleClose();
    }
  }

  async search(opts: FbSearchOptions): Promise<FbSearchResult> {
    const searchUrl = buildMarketplaceSearchUrl(opts);
    const usedMode = this.resolveMode(opts.mode);
    const cacheKey = JSON.stringify({
      searchUrl,
      usedMode,
      minPrice: opts.minPrice,
      maxPrice: opts.maxPrice,
      includeSold: Boolean(opts.includeSold),
      limit: opts.limit ?? 15,
    });
    const hit = this.searchCache.get(cacheKey);
    if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
      return { ...hit.value, cached: true };
    }

    return this.enqueue(async () => {
      const hit2 = this.searchCache.get(cacheKey);
      if (hit2 && Date.now() - hit2.at < CACHE_TTL_MS) {
        return { ...hit2.value, cached: true };
      }

      const snap = await this.fetchPage(searchUrl, { mode: usedMode, headful: opts.headful });
      const payloads = [...snap.graphqlPayloads, ...extractJsonScripts(snap.html)];
      let items = extractMarketplaceListings(payloads, {
        minPrice: opts.minPrice,
        maxPrice: opts.maxPrice,
        includeSold: opts.includeSold,
        limit: opts.limit ?? 15,
      });

      if (!items.length && snap.domFallbackListings.length) {
        items = snap.domFallbackListings
          .filter((i) => (opts.minPrice === undefined || i.price === undefined || i.price >= opts.minPrice))
          .filter((i) => (opts.maxPrice === undefined || i.price === undefined || i.price <= opts.maxPrice))
          .slice(0, opts.limit ?? 15);
      }

      if (!items.length) {
        const block = detectAccessBlock(snap.finalUrl, snap.html);
        if (block === 'checkpoint') {
          throw new Error(
            'Facebook triggered a security checkpoint on your local browser profile. Open Facebook manually in your browser to clear it, and avoid frequent automated searches.',
          );
        }
        if (block === 'login_wall') {
          throw new Error(
            usedMode === 'logged_out'
              ? 'Facebook Marketplace showed a login wall for logged-out access from this IP/region. To opt in with a dedicated local browser profile (note Meta ToS & checkpoint risk), run `dk-mcp login facebook`.'
              : 'Facebook asked to log in again on your local profile. Re-run `dk-mcp login facebook` to refresh the local browser session.',
          );
        }
      }

      const value: FbSearchResult = { items, usedMode: snap.usedMode, searchUrl, cached: false };
      setBoundedCache(this.searchCache, cacheKey, { at: Date.now(), value }, MAX_CACHE_ENTRIES);
      return value;
    });
  }

  async getListing(urlOrId: string, opts: { mode?: FbAuthMode; headful?: boolean } = {}): Promise<FbListingResult> {
    const { id, url } = normalizeMarketplaceItemUrl(urlOrId);
    const usedMode = this.resolveMode(opts.mode);
    const cacheKey = `${usedMode}:${id}`;
    const hit = this.detailCache.get(cacheKey);
    if (hit && Date.now() - hit.at < CACHE_TTL_MS) {
      return { ...hit.value, cached: true };
    }

    return this.enqueue(async () => {
      const hit2 = this.detailCache.get(cacheKey);
      if (hit2 && Date.now() - hit2.at < CACHE_TTL_MS) {
        return { ...hit2.value, cached: true };
      }

      const snap = await this.fetchPage(url, { mode: usedMode, headful: opts.headful });
      const payloads = [...snap.graphqlPayloads, ...extractJsonScripts(snap.html)];
      const detail = extractMarketplaceListingDetail(payloads, id);
      if (!detail) {
        const block = detectAccessBlock(snap.finalUrl, snap.html);
        if (block === 'checkpoint') {
          throw new Error(
            'Facebook triggered a security checkpoint on your local browser profile. Open Facebook manually to resolve it before retrying.',
          );
        }
        if (block === 'login_wall') {
          throw new Error(
            usedMode === 'logged_out'
              ? 'Facebook Marketplace required login to view this listing. Run `dk-mcp login facebook` if you want to opt in with a local browser profile.'
              : 'Your local Facebook browser session expired. Re-run `dk-mcp login facebook`.',
          );
        }
        throw new Error(`Could not extract listing details for Facebook Marketplace item ${id}. It may have been removed or changed format.`);
      }

      const value: FbListingResult = { detail, usedMode: snap.usedMode, cached: false };
      setBoundedCache(this.detailCache, cacheKey, { at: Date.now(), value }, MAX_CACHE_ENTRIES);
      return value;
    });
  }
}
