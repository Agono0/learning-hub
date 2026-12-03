/**
 * Sanitization of clipped HTML (spec 17.01, CLP-006).
 *
 * The sanitizer runs on the extracted fragment, not on the live page (rule 1), and it is the only
 * path to storage (rule 6). Scripts, event handlers, forms, iframes, tracking pixels and inline
 * styles that position content are removed, and a clip that lost more than a fifth of its nodes
 * says so (rule 2). Links keep their target but lose tracking parameters through the same
 * normalizer as CLP-007 (rule 5), and a data URL image is stored only under 512 KB (rule 4).
 *
 * The scanner in `packages/core/src/html-scan.ts` produces the nodes; this module is a pure
 * filter over them, so a hostile fixture can be tested with no DOM and no browser.
 */

import { normalizeUrl } from './url-normalize'

export type ClipNode =
  { kind: 'element'; tag: string; attrs?: Readonly<Record<string, string>> } | { kind: 'text' }

/** CLP-006 rule 1: the tags that survive a clip. */
export const ALLOWED_TAGS: readonly string[] = [
  'h1',
  'h2',
  'h3',
  'h4',
  'h5',
  'h6',
  'p',
  'ul',
  'ol',
  'li',
  'blockquote',
  'pre',
  'code',
  'table',
  'thead',
  'tbody',
  'tr',
  'th',
  'td',
  'a',
  'img',
  'strong',
  'em',
  'b',
  'i',
  'del',
  'mark',
  'figure',
  'figcaption',
  'sup',
  'sub',
  'hr',
  'br',
]

/** CLP-006 rule 1: the tags that never reach storage, whatever the page says. */
export const DROPPED_TAGS: readonly string[] = [
  'script',
  'style',
  'form',
  'input',
  'button',
  'select',
  'textarea',
  'iframe',
  'object',
  'embed',
  'video',
  'audio',
  'svg',
  'noscript',
  'template',
  'link',
  'meta',
  'base',
]

/** CLP-006 rule 1: inline styles that position content are removed; dir and lang are kept. */
export const POSITIONING_STYLES: readonly string[] = [
  'position',
  'top',
  'left',
  'right',
  'bottom',
  'z-index',
  'float',
]

/** CLP-006 rule 4: a data URL image is stored only under this size. */
export const DATA_URL_MAX_BYTES = 512 * 1024

/** CLP-006 rule 2: a clip that lost more than this share of its nodes shows a notice. */
export const REMOVAL_NOTICE_SHARE = 0.2

export interface SanitizeResult {
  kept: readonly ClipNode[]
  /** How many elements were removed, by tag, so the event can carry the counts (rule 2). */
  removedByTag: Readonly<Record<string, number>>
  removedCount: number
  totalCount: number
  /** CLP-006 rule 2: true when the removal passed the notice share. */
  showsNotice: boolean
}

const isDataUrl = (value: string): boolean => /^data:/i.test(value.trim())

const dataUrlBytes = (value: string): number => {
  const comma = value.indexOf(',')
  if (comma < 0) return 0
  const payload = value.slice(comma + 1)
  if (/;base64,/i.test(value.slice(0, comma + 1))) return Math.floor((payload.length * 3) / 4)
  return payload.length
}

/** CLP-006 rule 1: an attribute survives only when it is not an event handler and not positioning. */
function keepAttrs(attrs: Readonly<Record<string, string>>): Record<string, string> | undefined {
  const kept: Record<string, string> = {}
  for (const [name, value] of Object.entries(attrs)) {
    const lower = name.toLowerCase()
    if (lower.startsWith('on')) continue
    if (lower === 'style') {
      const style = value
        .split(';')
        .filter((part) => {
          const property = part.split(':')[0]?.trim().toLowerCase() ?? ''
          return !POSITIONING_STYLES.includes(property)
        })
        .join(';')
      if (style.trim() !== '') kept.style = style
      continue
    }
    kept[name] = value
  }
  return Object.keys(kept).length === 0 ? undefined : kept
}

/**
 * CLP-006 rules 1, 4 and 5: one pass over the fragment. A dropped tag, a tracking pixel and an
 * oversized data URL image are all removals and all counted.
 */
export function sanitizeClip(nodes: readonly ClipNode[]): SanitizeResult {
  const kept: ClipNode[] = []
  const removedByTag: Record<string, number> = {}

  for (const node of nodes) {
    if (node.kind === 'text') {
      kept.push(node)
      continue
    }
    const tag = node.tag.toLowerCase()
    const attrs = node.attrs ?? {}
    const drop =
      !ALLOWED_TAGS.includes(tag) ||
      DROPPED_TAGS.includes(tag) ||
      (tag === 'img' && isTrackingPixel(attrs)) ||
      (tag === 'img' && isOversizedDataUrl(attrs))
    if (drop) {
      removedByTag[tag] = (removedByTag[tag] ?? 0) + 1
      continue
    }
    const nextAttrs = keepAttrs(attrs)
    if (tag === 'a' && nextAttrs?.href) {
      nextAttrs.href = normalizeUrl(nextAttrs.href).normalized
    }
    kept.push({ kind: 'element', tag, attrs: nextAttrs })
  }

  const totalCount = nodes.filter((node) => node.kind === 'element').length
  const removedCount = Object.values(removedByTag).reduce((sum, count) => sum + count, 0)
  const showsNotice = totalCount > 0 && removedCount / totalCount > REMOVAL_NOTICE_SHARE
  return { kept, removedByTag, removedCount, totalCount, showsNotice }
}

/** CLP-006 rule 1: a one pixel image is a tracker, not content. */
export function isTrackingPixel(attrs: Readonly<Record<string, string>>): boolean {
  const width = Number(attrs.width ?? attrs.WIDTH ?? '0')
  const height = Number(attrs.height ?? attrs.HEIGHT ?? '0')
  return width > 0 && height > 0 && width <= 1 && height <= 1
}

/** CLP-006 rule 4: a data URL image over the cap is dropped rather than stored. */
export function isOversizedDataUrl(attrs: Readonly<Record<string, string>>): boolean {
  const src = attrs.src ?? ''
  if (!isDataUrl(src)) return false
  return dataUrlBytes(src) > DATA_URL_MAX_BYTES
}

/** CLP-006 rule 2: the notice the preview shows when nodes were removed. */
export function removalNotice(
  result: SanitizeResult,
): { template: 'capture.sanitize.removed' } | null {
  return result.showsNotice ? { template: 'capture.sanitize.removed' } : null
}
