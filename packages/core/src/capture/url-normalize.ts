/**
 * URL normalization for capture duplicate detection (spec 17.1 CLP-007).
 *
 * Pure and runtime-neutral. Two URLs that differ only by tracking parameters, host case, a default
 * port, parameter order or a trailing `#top` fragment are the same page. The comparison form is
 * never shown to the user and never sent to a server as the saved address: the saved clip keeps the
 * address the user clipped, the normalized form is only the lookup key.
 */

/** Parameter names removed before comparison. Prefix entries end with `_`. */
export const TRACKING_PARAMS: readonly string[] = [
  'fbclid',
  'gclid',
  'dclid',
  'msclkid',
  'mc_cid',
  'mc_eid',
  'igshid',
  'yclid',
  'ref_src',
  '_hsenc',
  '_hsmi',
  'spm',
]

/** Parameter name prefixes removed before comparison. */
export const TRACKING_PREFIXES: readonly string[] = ['utm_']

function isTracking(name: string): boolean {
  const n = name.toLowerCase()
  return TRACKING_PARAMS.includes(n) || TRACKING_PREFIXES.some((p) => n.startsWith(p))
}

/**
 * Returns the normalized form of an http or https URL, or null for anything else (a relative
 * path, `javascript:`, `file:`, text that is not a URL).
 *
 * Rules: lowercase host, drop the default port, drop credentials, remove tracking parameters, sort
 * the rest by name then value, keep the fragment only when it is not empty and not `#top`.
 */
export function normalizeCaptureUrl(input: string): string | null {
  let url: URL
  try {
    url = new URL(input.trim())
  } catch {
    return null
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return null
  url.username = ''
  url.password = ''
  const kept: Array<[string, string]> = []
  url.searchParams.forEach((value, name) => {
    if (!isTracking(name)) kept.push([name, value])
  })
  kept.sort((a, b) => (a[0] === b[0] ? a[1].localeCompare(b[1]) : a[0].localeCompare(b[0])))
  const params = new URLSearchParams()
  for (const [k, v] of kept) params.append(k, v)
  url.search = params.toString()
  const frag = url.hash
  url.hash = frag && frag !== '#' && frag.toLowerCase() !== '#top' ? frag : ''
  return url.toString()
}

/** True when both inputs are valid web URLs that normalize to the same address. */
export function isSameCaptureUrl(a: string, b: string): boolean {
  const na = normalizeCaptureUrl(a)
  const nb = normalizeCaptureUrl(b)
  return na !== null && na === nb
}

/**
 * Picks the address to clip. A canonical link from the page head wins over the address bar when the
 * user allows it and it is a web URL on the same registrable site (so a hostile page cannot point
 * the clip at another site). Otherwise the address bar URL is used.
 */
export function pickClipUrl(
  tabUrl: string,
  canonical: string | null | undefined,
  useCanonical = true,
): string | null {
  const tab = normalizeCaptureUrl(tabUrl)
  if (!tab) return null
  if (!useCanonical || !canonical) return tab
  let resolved: URL
  try {
    resolved = new URL(canonical, tabUrl)
  } catch {
    return tab
  }
  const norm = normalizeCaptureUrl(resolved.toString())
  if (!norm) return tab
  const tabHost = new URL(tab).hostname
  const canHost = new URL(norm).hostname
  const root = (h: string) => h.split('.').slice(-2).join('.')
  return root(tabHost) === root(canHost) ? norm : tab
}
