/**
 * Language detection for DK-MCP web UIs (EN + DA).
 * Respects explicit ?lang= query parameter first, then Accept-Language header.
 */

export type UiLang = 'en' | 'da';

export function detectLang(
  acceptLanguage?: string | string[] | null,
  queryLang?: string | null,
): UiLang {
  const q = (queryLang ?? '').trim().toLowerCase();
  if (q === 'da' || q.startsWith('da-')) return 'da';
  if (q === 'en' || q.startsWith('en-')) return 'en';

  const raw = Array.isArray(acceptLanguage) ? acceptLanguage.join(',') : (acceptLanguage ?? '');
  if (!raw.trim()) return 'en';

  const parsed = raw
    .split(',')
    .map((part, idx) => {
      const [tagPart, ...params] = part.trim().split(';');
      const tag = (tagPart ?? '').trim().toLowerCase();
      let qVal = 1;
      for (const p of params) {
        const m = /^\s*q=([0-9.]+)\s*$/i.exec(p);
        if (m) {
          const n = Number(m[1]);
          if (Number.isFinite(n)) qVal = n;
        }
      }
      return { tag, q: qVal, idx };
    })
    .filter((entry) => entry.tag.length > 0 && entry.q > 0)
    .sort((a, b) => (b.q !== a.q ? b.q - a.q : a.idx - b.idx));

  for (const entry of parsed) {
    if (entry.tag === 'da' || entry.tag.startsWith('da-')) return 'da';
    if (entry.tag === 'en' || entry.tag.startsWith('en-')) return 'en';
  }
  return 'en';
}
