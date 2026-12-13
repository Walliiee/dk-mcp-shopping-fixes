/**
 * Service selection and write-mode configuration for dk-mcp.
 *
 *   DK_SERVICES=dba,aula,holdsport,nemlig,elpriser  (default: all)
 *   DK_ENABLE_WRITE=1                               (enables write tools for all enabled services)
 *   Or per-service: DBA_ENABLE_WRITE, AULA_ENABLE_WRITE, HOLDSPORT_ENABLE_WRITE, NEMLIG_ENABLE_WRITE
 */

export const ALL_SERVICES = [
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
  'priser',
  'udinaturen',
  'arter',
  'havne',
  'broer',
  'findsmiley',
  'domme',
  'statstidende',
  'energi',
  'medicin',
  'bibliotek',
  'udbud',
  'auktioner',
  'affald',
] as const;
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
  'priser',
  'udinaturen',
  'arter',
  'havne',
  'broer',
  'findsmiley',
  'domme',
  'statstidende',
  'energi',
  'medicin',
  'bibliotek',
  'udbud',
  'auktioner',
  'affald',
];

export function parseEnabledServices(raw?: string): Set<ServiceName> {
  const v = (raw ?? '').trim().toLowerCase();
  if (!v || v === 'all' || v === '*') return new Set(ALL_SERVICES);
  const picked = v
    .split(/[\s,]+/)
    .map((s) => s.trim())
    .filter((s): s is ServiceName => (ALL_SERVICES as readonly string[]).includes(s));
  return new Set(picked.length ? picked : ALL_SERVICES);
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
    default:
      return false;
  }
}
