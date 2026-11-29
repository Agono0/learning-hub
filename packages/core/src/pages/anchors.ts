/**
 * What a `[[Page#...]]` link can point at on a page: its headings and its
 * text blocks. Read only and pure; the editor's link menu lists these after
 * the `#`. The first heading with a given text wins, matching
 * `resolveFragment`, so only that heading is offered.
 */
import type { Block } from '../blocks/tree'
import { toPlainText } from '../blocks/text'
import { normalizePageTarget } from './links'

export interface HeadingAnchor {
  id: string
  level: number
  text: string
}
export interface BlockAnchor {
  id: string
  type: string
  preview: string
}
export interface PageAnchors {
  headings: HeadingAnchor[]
  blocks: BlockAnchor[]
}

export const ANCHOR_PREVIEW_CHARS = 80
export const ANCHOR_BLOCK_LIMIT = 200

/** Heading text a `[[Page#Heading]]` link can carry (the writer refuses these characters). */
export function isLinkableHeading(text: string): boolean {
  return text.trim() !== '' && !/[|\][\\\n]/.test(text)
}

/** Headings and text blocks of one page, in reading order. `blocks` must already be in tree order. */
export function pageAnchors(blocks: readonly Block[], pageId: string): PageAnchors {
  const live = blocks.filter((b) => b.pageId === pageId && b.deletedAt === null)
  const seen = new Set<string>()
  const headings: HeadingAnchor[] = []
  const anchors: BlockAnchor[] = []
  for (const b of live) {
    const text = toPlainText(b.text).replace(/\s+/g, ' ').trim()
    if (!text) continue
    if (b.type === 'heading') {
      const key = normalizePageTarget(text)
      if (!seen.has(key) && isLinkableHeading(text)) {
        seen.add(key)
        const level = typeof b.props.level === 'number' ? b.props.level : 1
        headings.push({ id: b.id, level, text })
      }
    }
    if (anchors.length < ANCHOR_BLOCK_LIMIT) {
      const chars = [...text]
      anchors.push({
        id: b.id,
        type: b.type,
        preview:
          chars.length > ANCHOR_PREVIEW_CHARS
            ? `${chars.slice(0, ANCHOR_PREVIEW_CHARS).join('')}...`
            : text,
      })
    }
  }
  return { headings, blocks: anchors }
}

/**
 * Headings or blocks whose text contains `needle` (accent, case and Arabic
 * letter variants folded the way link targets are). An empty needle keeps all.
 */
export function filterAnchors<T extends { text?: string; preview?: string }>(
  items: readonly T[],
  needle: string,
): T[] {
  const n = normalizePageTarget(needle)
  if (!n) return [...items]
  return items.filter((i) => normalizePageTarget(i.text ?? i.preview ?? '').includes(n))
}
