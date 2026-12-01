/**
 * URL normalization and duplicate detection (spec 17.01, CLP-007).
 *
 * Two addresses that differ only by the things below are the same page: the host is lowercased,
 * a default port goes, tracking parameters from a fixed list go, the remaining parameters are
 * sorted, and the fragment is kept only when it starts with `#` and is not `#top` (rule 1). The
 * duplicate check is a local lookup first and a server lookup second, and it never holds a save
 * for more than 300 ms (rule 5). Updating an existing clip keeps its tags and replaces the body
 * only after a preview (rule 4).
 *
 * Pure string work: the extension, the web app and native all normalize the same way, so a clip
 * made in the extension is found as a duplicate in the web app.
 */

/** CLP-007 rule 1: the fixed tracking list. A parameter not on it is kept. */
export const TRACKING_PARAMS: readonly string[] = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_term',
  'utm_content',
  'utm_id',
  'utm_name',
  'fbclid',
  'gclid',
  'dclid',
  'msclkid',
  'mc_cid',
  'mc_eid',
  'igshid',
  'twclid',
  'yclid',
  'ref_src',
  'ref_url',
  'spm',
  'si',
]

/** CLP-007 rule 5: the duplicate check budget. */
export const DUPLICATE_CHECK_BUDGET_MS = 300

const isTracking = (name: string): boolean => TRACKING_PARAMS.includes(name.toLowerCase())

export interface NormalizedUrl {
  /** The form used for comparison and for storage. */
  normalized: string
  /** The original, for display. */
  original: string
  changed: boolean
}

/**
 * CLP-007 rule 1. A URL that cannot be parsed comes back unchanged with `changed: false`, so the
 * caller keeps whatever the person typed instead of dropping it.
 */
export function normalizeUrl(raw: string): NormalizedUrl {
  const original = raw.trim()
  let url: URL
  try {
    url = new URL(original)
  } catch {
    return { normalized: original, original, changed: false }
  }

  url.hostname = url.hostname.toLowerCase()
  if (
    (url.protocol === 'http:' && url.port === '80') ||
    (url.protocol === 'https:' && url.port === '443')
  )
    url.port = ''

  const kept: [string, string][] = []
  for (const [name, value] of url.searchParams) if (!isTracking(name)) kept.push([name, value])
  kept.sort((a, b) => (a[0] === b[0] ? a[1].localeCompare(b[1]) : a[0].localeCompare(b[0])))
  url.search = ''
  for (const [name, value] of kept) url.searchParams.append(name, value)

  if (url.hash === '' || url.hash === '#top') url.hash = ''
  else if (!url.hash.startsWith('#')) url.hash = ''

  const normalized = url.toString()
  return { normalized, original, changed: normalized !== original }
}

/** CLP-007 rule 2: a URL that differs only by normalization is the same page. */
export function isSamePage(a: string, b: string): boolean {
  return normalizeUrl(a).normalized === normalizeUrl(b).normalized
}

/**
 * CLP-007 rule 3: the canonical link wins over the address bar when the person accepts it, and
 * the setting is on by default.
 */
export function preferredUrl(
  addressBar: string,
  canonical: string | null,
  canonicalSettingOn = true,
): string {
  if (!canonicalSettingOn || canonical === null || canonical.trim() === '') return addressBar
  return canonical.trim()
}

/** CLP-007 rule 4: an update keeps the existing tags and takes the new body only after a preview. */
export function updatePlan(
  existing: { tags: readonly string[]; body: string },
  incoming: { body: string },
  previewShown: boolean,
): { tags: readonly string[]; body: string; replaceBody: boolean } {
  return {
    tags: [...existing.tags],
    body: previewShown ? incoming.body : existing.body,
    replaceBody: previewShown,
  }
}

/** CLP-007 rule 6: a duplicate found after the save is a suggestion, never an automatic merge. */
export function lateDuplicate(template: 'capture.duplicate.suggest'): {
  template: 'capture.duplicate.suggest'
  merged: false
} {
  return { template, merged: false }
}

/** CLP-007 rule 5: the check runs local first and stops when the local lookup answers. */
export function duplicateCheckOrder(localHit: boolean): readonly ('local' | 'server')[] {
  return localHit ? ['local'] : ['local', 'server']
}
