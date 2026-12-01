/**
 * CNV-002: an anchor keeps its target as a Markdown link, a relative address is resolved against the
 * page address, a script or mail target keeps only its text, and every reduced link is counted
 * (spec 17.09).
 */
const TRACKING_PREFIXES = ['utm_', 'mc_', 'pk_']
const TRACKING_EXACT = new Set([
  'fbclid',
  'gclid',
  'igshid',
  'ref_src',
  'ref_url',
  'yclid',
  'msclkid',
])

/** Rule 4: http(s) and relative addresses resolve; script, data, mail and tel keep text only. */
export function resolveUrl(href: string, base: string | null): string | null {
  const raw = href.trim()
  if (raw === '') return null
  const lower = raw.toLowerCase()
  if (
    lower.startsWith('javascript:') ||
    lower.startsWith('data:') ||
    lower.startsWith('mailto:') ||
    lower.startsWith('tel:') ||
    lower.startsWith('about:') ||
    lower.startsWith('file:')
  ) {
    return null
  }
  if (raw.startsWith('#')) return base === null ? null : `${base.split('#')[0] ?? base}${raw}`
  if (lower.startsWith('http://') || lower.startsWith('https://')) return raw
  if (raw.startsWith('//')) return `https:${raw}`
  if (base === null) return null
  try {
    return new URL(raw, base).toString()
  } catch {
    return null
  }
}

/** Rule 5: tracking parameters are removed only when the user turned that setting on. */
export function stripTracking(url: string, enabled: boolean): string {
  if (!enabled) return url
  const cut = url.split('?')
  if (cut.length < 2) return url
  const [head, query = ''] = cut
  const hashSplit = query.split('#')
  const params = hashSplit[0] === undefined ? [] : hashSplit[0].split('&')
  const kept = params.filter((pair) => {
    if (pair === '') return false
    const key = (pair.split('=')[0] ?? '').toLowerCase()
    if (TRACKING_EXACT.has(key)) return false
    return !TRACKING_PREFIXES.some((prefix) => key.startsWith(prefix))
  })
  const hash = hashSplit[1] === undefined ? '' : `#${hashSplit[1]}`
  return kept.length === 0 ? `${head}${hash}` : `${head}?${kept.join('&')}${hash}`
}

export interface LinkOptions {
  base: string | null
  stripTracking: boolean
  fragmentTargets?: readonly string[]
}

/** Rules 4, 6 and 8: the link rule and its one-or-zero loss. */
export function linkMarkdown(
  text: string,
  href: string,
  options: LinkOptions,
): { markdown: string; loss: number } {
  const label = text.trim() === '' ? href.trim() : text.trim()
  if (href.trim().startsWith('#')) {
    const id = href.trim().slice(1)
    const known = options.fragmentTargets?.includes(id) ?? false
    if (known && options.base !== null) return { markdown: `[${label}](#${id})`, loss: 0 }
    return { markdown: label, loss: 0 }
  }
  const resolved = resolveUrl(href, options.base)
  if (resolved === null) return { markdown: label, loss: 1 }
  const target = stripTracking(resolved, options.stripTracking)
  const labelOut = label === href.trim() ? target : label
  return { markdown: `[${labelOut}](${target})`, loss: 0 }
}

/** Rule 7: an http(s) image becomes markdown, anything else keeps its alt text in brackets. */
export function imageMarkdown(
  alt: string,
  src: string,
  options: { base: string | null },
): { markdown: string; loss: number } {
  const resolved = resolveUrl(src, options.base)
  const label = alt.trim() === '' ? 'image' : alt.trim()
  if (resolved === null) return { markdown: `[${label}]`, loss: 1 }
  return { markdown: `![${label}](${resolved})`, loss: 0 }
}
