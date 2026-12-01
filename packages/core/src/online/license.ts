/**
 * Provenance, license and remix credit (spec 07.03 MKT-206).
 *
 * Every published item declares a license from a fixed list, a remix records the item and version it
 * came from, and a remix cannot become more restrictive than what it came from. An all-rights item
 * cannot be republished at all; the honest alternative is a local duplicate that never publishes.
 * Credit is a string the surfaces share, so the same line appears on the detail page, the installed
 * list and in an export.
 */
export const LICENSES = ['CC0', 'CC-BY-4.0', 'CC-BY-SA-4.0', 'ARR'] as const
export type License = (typeof LICENSES)[number]

/** How much a remix may do with the origin. Higher is more permissive. */
const PERMISSIVENESS: Readonly<Record<License, number>> = {
  CC0: 3,
  'CC-BY-4.0': 2,
  'CC-BY-SA-4.0': 1,
  ARR: 0,
}

/** Plain-language key per license, so the picker explains itself. */
export const LICENSE_LABEL_KEY: Readonly<Record<License, string>> = {
  CC0: 'marketplace.license.cc0',
  'CC-BY-4.0': 'marketplace.license.ccBy',
  'CC-BY-SA-4.0': 'marketplace.license.ccBySa',
  ARR: 'marketplace.license.arr',
}

export interface Origin {
  itemId: string
  version: number
  license: License
  authorKey: string
  authorName?: string
}

export interface PublishProvenance {
  license: License
  /** Present on a remix, absent on an original. */
  derivedFrom?: Origin
}

export type LicenseRefusal =
  'unknown_license' | 'license_required' | 'origin_not_remixable' | 'more_restrictive'

/** Rules 1 and 2: the license is required and known, and a remix may not restrict further. */
export function provenanceProblem(provenance: PublishProvenance): LicenseRefusal | null {
  if (!provenance.license) return 'license_required'
  if (!LICENSES.includes(provenance.license)) return 'unknown_license'
  const origin = provenance.derivedFrom
  if (!origin) return null
  if (origin.license === 'ARR') return 'origin_not_remixable'
  if (PERMISSIVENESS[provenance.license] < PERMISSIVENESS[origin.license]) return 'more_restrictive'
  return null
}

/** Rule 3: an all-rights item offers a local duplicate instead of a publish. */
export function offerLocalDuplicate(license: License): boolean {
  return license === 'ARR'
}

/** Rule 6: a license change applies to future versions and is recorded, never to what was shipped. */
export interface LicenseChange {
  itemId: string
  from: License
  to: License
  version: number
  at: number
}

export function licenseChange(
  itemId: string,
  from: License,
  to: License,
  version: number,
  at: number,
): LicenseChange | null {
  if (from === to) return null
  return { itemId, from, to, version, at }
}

/** Rule 4: the one credit line every surface reuses. */
export function creditLine(origin: Origin): string {
  const author = origin.authorName?.trim() || origin.authorKey
  return `${author} · ${origin.license} · v${origin.version}`
}

/** Rule 5: a remix whose origin is gone says so instead of losing its provenance silently. */
export function creditLineWithOrigin(
  provenance: PublishProvenance,
  originAvailable: boolean,
): string | null {
  const origin = provenance.derivedFrom
  if (!origin) return null
  if (!originAvailable) return `${origin.authorKey} · ${origin.license} · origin unavailable`
  return creditLine(origin)
}
