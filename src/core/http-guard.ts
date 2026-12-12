/**
 * Shared security & reliability guards for outbound upstream HTTP calls,
 * bounded in-memory caches, HTML/script escaping, and strict CSP hashing.
 */

import { createHash } from 'node:crypto';

export const DEFAULT_UPSTREAM_TIMEOUT_MS = 12_000;
const MAX_REDIRECT_HOPS = 5;

/** Insert into a Map while capping its size (evicting oldest entries first). */
export function setBoundedCache<K, V>(cache: Map<K, V>, key: K, value: V, maxEntries: number): void {
  if (cache.has(key)) cache.delete(key);
  cache.set(key, value);
  while (cache.size > maxEntries) {
    const oldest = cache.keys().next().value;
    if (oldest === undefined) break;
    cache.delete(oldest);
  }
}

/** Escape untrusted text for safe insertion into HTML body or double/single-quoted attributes. */
export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Serialize JSON for safe inline `<script>` embedding.
 * Prevents `</script>`, `<!--`, and JS line-separator breakouts.
 */
export function safeJsonForScript(value: unknown): string {
  return JSON.stringify(value)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

/** Compute a Content-Security-Policy `'sha256-...'` source token for an inline `<script>` body. */
export function sha256CspHash(content: string): string {
  return `'sha256-${createHash('sha256').update(content, 'utf8').digest('base64')}'`;
}

/** Attach a default AbortSignal.timeout to a fetch RequestInit if no signal is present. */
export function withTimeoutInit(init: RequestInit = {}, timeoutMs = DEFAULT_UPSTREAM_TIMEOUT_MS): RequestInit {
  if (init.signal) return init;
  return { ...init, signal: AbortSignal.timeout(timeoutMs) };
}

/**
 * Validate that a URL is strict HTTPS on an allowlisted host with no embedded credentials
 * or non-standard port. Blocks SSRF / host confusion tricks (e.g. `https://allowed@evil.com`).
 */
export function assertHttpsAllowedHost(rawUrl: string, allowedHostPattern: RegExp, label: string, base?: string): URL {
  let u: URL;
  try {
    u = base ? new URL(rawUrl, base) : new URL(rawUrl);
  } catch {
    throw new Error(`Invalid ${label} URL.`);
  }
  if (u.protocol !== 'https:') {
    throw new Error(`Refusing non-HTTPS ${label} URL.`);
  }
  if (u.username || u.password) {
    throw new Error(`Refusing ${label} URL with embedded credentials.`);
  }
  if (u.port && u.port !== '443') {
    throw new Error(`Refusing ${label} URL on non-standard port.`);
  }
  if (!allowedHostPattern.test(u.hostname)) {
    throw new Error(`Refusing to fetch non-${label} host: ${u.hostname}`);
  }
  return u;
}

/**
 * Perform a bounded-timeout fetch that validates the initial URL and every HTTP redirect
 * target against `allowedHostPattern`, preventing open-redirect SSRF pivots.
 */
export async function fetchWithRedirectGuard(
  fetchImpl: typeof fetch,
  rawUrl: string,
  init: RequestInit,
  opts: {
    allowedHostPattern: RegExp;
    label: string;
    base?: string;
    timeoutMs?: number;
    maxRedirects?: number;
  },
): Promise<{ res: Response; finalUrl: string }> {
  const timeoutMs = opts.timeoutMs ?? DEFAULT_UPSTREAM_TIMEOUT_MS;
  const maxRedirects = opts.maxRedirects ?? MAX_REDIRECT_HOPS;
  let current = assertHttpsAllowedHost(rawUrl, opts.allowedHostPattern, opts.label, opts.base).href;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const res = await fetchImpl(current, {
      ...init,
      redirect: 'manual',
      signal: init.signal ?? AbortSignal.timeout(timeoutMs),
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) return { res, finalUrl: current };
      if (hop === maxRedirects) {
        throw new Error(`Too many redirects from ${opts.label}.`);
      }
      current = assertHttpsAllowedHost(location, opts.allowedHostPattern, opts.label, current).href;
      continue;
    }

    return { res, finalUrl: current };
  }

  throw new Error(`Too many redirects from ${opts.label}.`);
}
