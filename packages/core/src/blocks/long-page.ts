/** Long-page bounds and current-page find (DSG-9800/9801). No network reads. */
import { toPlainText } from './text'
import type { Block } from './tree'
export const DESIGNER_MAX_BLOCKS = 2000
export interface PageTextMatch {
  blockId: string
  start: number
  end: number
}
export function findPageWords(blocks: readonly Block[], query: string): PageTextMatch[] {
  const term = query.toLocaleLowerCase()
  if (term.length === 0) return []
  const matches: PageTextMatch[] = []
  for (const block of blocks) {
    if (
      block.deletedAt !== null ||
      block.props.hidden === true ||
      ['image', 'embed'].includes(block.type)
    )
      continue
    const text = toPlainText(block.text).toLocaleLowerCase()
    let start = 0
    while ((start = text.indexOf(term, start)) !== -1) {
      matches.push({ blockId: block.id, start, end: start + term.length })
      start += term.length
    }
  }
  return matches
}
export interface BlockWindow {
  start: number
  end: number
  before: number
  after: number
}
/** Cached pixel heights are kept separate from content, so releasing a row never releases its words. */
export function blockWindow(
  heights: readonly number[],
  scrollTop: number,
  viewport: number,
  overscan = 600,
): BlockWindow {
  const low = Math.max(0, scrollTop - overscan)
  const high = scrollTop + viewport + overscan
  let start = 0,
    end = heights.length,
    pos = 0,
    before = 0,
    through = 0
  while (start < heights.length && pos + heights[start] < low) pos += heights[start++]
  before = pos
  end = start
  while (end < heights.length && pos < high) pos += heights[end++]
  through = heights.reduce((sum, height) => sum + height, 0)
  return { start, end, before, after: Math.max(0, through - pos) }
}
/** Estimate before mount; measured heights replace this after layout. */
export function estimateBlockHeight(block: Block, columnWidth: number): number {
  const chars = Math.max(12, Math.floor(Math.max(120, columnWidth - 32) / 8))
  const lines = toPlainText(block.text)
    .split('\n')
    .reduce((sum, line) => sum + Math.max(1, Math.ceil(line.length / chars)), 0)
  return Math.max(52, lines * 24 + 32)
}

export interface PageFind {
  query: string
  matches: PageTextMatch[]
  count: number
  /** The matches inside each block, in the block's own text, for marking on the page. */
  byBlock: Map<string, PageTextMatch[]>
}

/** Find on one page only (DSG-9801): words the reader can see, never an address or an image. */
export function findInPage(blocks: readonly Block[], query: string): PageFind {
  const matches = findPageWords(blocks, query)
  const byBlock = new Map<string, PageTextMatch[]>()
  for (const match of matches) {
    const list = byBlock.get(match.blockId)
    if (list) list.push(match)
    else byBlock.set(match.blockId, [match])
  }
  return { query, matches, count: matches.length, byBlock }
}

/** The next or previous match, wrapping at either end; -1 when the page holds none. */
export function stepMatch(count: number, current: number, delta: number): number {
  if (count <= 0) return -1
  return (((current + delta) % count) + count) % count
}

/** The designer refuses the next block past its own cap, in one line (DSG-9800.5). */
export function canAddDesignerBlock(count: number): boolean {
  return count < DESIGNER_MAX_BLOCKS
}
