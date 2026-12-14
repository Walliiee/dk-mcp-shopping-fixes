/**
 * Service selection and write-mode configuration for dk-mcp.
 *
 *   DK_SERVICES=dba,aula,holdsport,nemlig,elpriser  (default: all 23 standard services)
 *   DK_SERVICES=all,facebook                        (or DK_ENABLE_FACEBOOK=1 for experimental local FB Marketplace)
 *   DK_ENABLE_WRITE=1                               (enables write tools for all enabled services)
 *   Or per-service: DBA_ENABLE_WRITE, AULA_ENABLE_WRITE, HOLDSPORT_ENABLE_WRITE, NEMLIG_ENABLE_WRITE
 */

export const DEFAULT_SERVICES = [
  'dba',
  'bank',
  'aula',
  'holdsport',
  'nemlig',
  'elpriser',
  'cvr',
  'adresser',
  'vejr',
  'dr',
  'folketinget',
  'dst',
  'valuta',
  'kalender',
  'rema',
  'guloggratis',
  'hav',
  'luft',
  'bolig',
  'bil',
  'tilbud',
  'love',
  'svoemmehal',
] as const;

/** Strictly opt-in local-only experimental services (never enabled on hosted dkmcp.dk). */
export const EXPERIMENTAL_SERVICES = ['facebook'] as const;

export const ALL_SERVICES = [...DEFAULT_SERVICES, ...EXPERIMENTAL_SERVICES] as const;
export type ServiceName = (typeof ALL_SERVICES)[number];

export const PUBLIC_SERVICES: readonly ServiceName[] = [
  'dba',
  'elpriser',
  'cvr',
  'adresser',
  'vejr',
  'dr',
  'folketinget',
  'dst',
  'valuta',
  'kalender',
  'rema',
  'guloggratis',
  'hav',
  'luft',
  'bolig',
  'bil',
  'tilbud',
  'love',
  'svoemmehal',
];

export function parseEnabledServices(raw?: string, env?: NodeJS.ProcessEnv): Set<ServiceName> {
  const v = (raw ?? '').trim().toLowerCase();
  const out = new Set<ServiceName>();
  if (!v || v === 'all' || v === '*') {
    for (const s of DEFAULT_SERVICES) out.add(s);
  } else {
    for (const token of v.split(/[\s,]+/)) {
      const s = token.trim();
      if (!s) continue;
      if (s === 'all' || s === '*') {
        for (const d of DEFAULT_SERVICES) out.add(d);
      } else if ((ALL_SERVICES as readonly string[]).includes(s)) {
        out.add(s as ServiceName);
      }
    }
    if (out.size === 0) {
      for (const s of DEFAULT_SERVICES) out.add(s);
    }
  }
  if (env && isTruthyEnv(env.DK_ENABLE_FACEBOOK)) {
    out.add('facebook');
  }
  return out;
}

export function isTruthyEnv(value: string | undefined): boolean {
  return /^(1|true|yes|on|all)$/i.test((value ?? '').trim());
}

export function isWriteEnabled(service: ServiceName, env: NodeJS.ProcessEnv = process.env): boolean {
  if (service === 'bank' || (PUBLIC_SERVICES.includes(service) && service !== 'dba')) {
    return false;
  }
  if (isTruthyEnv(env.DK_ENABLE_WRITE)) return true;
  switch (service) {
    case 'dba':
      return isTruthyEnv(env.DBA_ENABLE_WRITE);
    case 'aula':
      return Boolean((env.AULA_ENABLE_WRITE ?? '').trim()) && !/^(0|false|no|off)$/i.test((env.AULA_ENABLE_WRITE ?? '').trim());
    case 'holdsport':
      return Boolean((env.HOLDSPORT_ENABLE_WRITE ?? '').trim()) && !/^(0|false|no|off)$/i.test((env.HOLDSPORT_ENABLE_WRITE ?? '').trim());
    case 'nemlig':
      return isTruthyEnv(env.NEMLIG_ENABLE_WRITE);
    case 'facebook':
      return isTruthyEnv(env.FACEBOOK_ENABLE_WRITE);
    default:
      return false;
  }
}
