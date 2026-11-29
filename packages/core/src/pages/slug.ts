import { PageError } from './types'
import { requirePageId } from './validation'

const RESERVED = new Set(['api', 'settings', 'graph', 'canvas', 'trash'])
/** Arabic titles keep canonical id links. Never invent a transliteration. */
export function slugBase(title: string): string {
  if (/\p{Script=Arabic}/u.test(title)) return ''
  const words = title
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  if (!words || /^\d+$/.test(words)) return ''
  if (words.length <= 80) return words
  const cut = words.slice(0, 80)
  const boundary = cut.lastIndexOf('-')
  return boundary > 0 ? cut.slice(0, boundary) : cut
}
/** Existing slugs include aliases of old slugs, so rename never frees old links. */
export function allocateSlug(title: string, existing: Iterable<string>): string | null {
  const base = slugBase(title)
  if (!base) return null
  const used = new Set(existing)
  if (!RESERVED.has(base) && !used.has(base)) return base
  for (let n = 2; n <= used.size + 3; n++) {
    const suffix = `-${n}`
    const candidate = `${base.slice(0, 80 - suffix.length).replace(/-+$/, '')}${suffix}`
    if (!used.has(candidate)) return candidate
  }
  throw new PageError('slug_exhausted', 'Cannot allocate a page slug')
}
export function canonicalPagePath(pageId: string): string {
  requirePageId(pageId)
  return `/p/${pageId}`
}
