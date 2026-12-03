/**
 * Learning HUB: URL normalization and duplicate detection for clips (CLP-007),
 * and the sanitizer report for clipped HTML (CLP-006).
 */

/** The fixed tracking parameter list. `utm_` is matched by prefix. */
export const TRACKING_PARAMS: readonly string[] = [
  'fbclid',
  'gclid',
  'dclid',
  'msclkid',
  'mc_cid',
  'mc_eid',
  'igshid',
  'yclid',
  '_ga',
  'ref_src',
]

function isTracking(name: string): boolean {
  const n = name.toLowerCase()
  return n.startsWith('utm_') || TRACKING_PARAMS.includes(n)
}

/**
 * Lowercases the host, removes a default port and tracking parameters, sorts
 * the rest, and keeps a fragment only when it starts with # and is not #top.
 * Returns null for anything that is not an http or https address.
 */
export function normalizeUrl(input: string): string | null {
  let u: URL
  try {
    u = new URL(input.trim())
  } catch {
    return null
  }
  if (u.protocol !== 'http:' && u.protocol !== 'https:') return null
  const params = [...u.searchParams.entries()].filter(([k]) => !isTracking(k))
  params.sort(([a, av], [b, bv]) => (a === b ? av.localeCompare(bv) : a.localeCompare(b)))
  const query = new URLSearchParams(params).toString()
  const frag = u.hash.length > 1 && u.hash !== '#top' ? u.hash : ''
  const port =
    u.port &&
    !(u.protocol === 'https:' && u.port === '443') &&
    !(u.protocol === 'http:' && u.port === '80')
      ? `:${u.port}`
      : ''
  return `${u.protocol}//${u.hostname.toLowerCase()}${port}${u.pathname}${query ? `?${query}` : ''}${frag}`
}

/** A canonical link in the head wins over the address bar when the setting is on and the link is usable. */
export function chooseUrl(
  addressBar: string,
  canonical: string | null,
  useCanonical: boolean,
): string | null {
  if (useCanonical && canonical) {
    const c = normalizeUrl(canonical)
    if (c) return c
  }
  return normalizeUrl(addressBar)
}

export function sameClip(a: string, b: string): boolean {
  const na = normalizeUrl(a)
  return na !== null && na === normalizeUrl(b)
}

export const DUPLICATE_LOOKUP_BUDGET_MS = 300

export type DuplicateCheck =
  | { state: 'duplicate'; source: 'local' | 'server' }
  | { state: 'none' }
  | { state: 'pending-suggest-later' }

/**
 * Local lookup first, then the server, never blocking the save for more than
 * 300 ms. A duplicate found after the save is a suggestion in the inbox, not
 * an automatic merge.
 */
export function duplicateOutcome(input: {
  localHit: boolean
  serverHit: boolean | null
  serverElapsedMs: number
}): DuplicateCheck {
  if (input.localHit) return { state: 'duplicate', source: 'local' }
  if (input.serverHit === null || input.serverElapsedMs > DUPLICATE_LOOKUP_BUDGET_MS)
    return { state: 'pending-suggest-later' }
  return input.serverHit ? { state: 'duplicate', source: 'server' } : { state: 'none' }
}

export const SANITIZE_NOTICE_RATIO = 0.2
export const MAX_DATA_URL_BYTES = 512 * 1024

export interface SanitizeReport {
  removed: number
  total: number
  notice: boolean
}

/** A clip that lost more than 20 percent of its nodes shows a notice. */
export function sanitizeReport(removed: number, total: number): SanitizeReport {
  return { removed, total, notice: total > 0 && removed / total > SANITIZE_NOTICE_RATIO }
}

/** A data URL image is kept only when it is under 512 KB. */
export function keepDataUrlImage(bytes: number): boolean {
  return bytes >= 0 && bytes < MAX_DATA_URL_BYTES
}

/** Links keep their target but lose tracking parameters, with the same normalizer. */
export function cleanLink(href: string): string {
  return normalizeUrl(href) ?? href
}
