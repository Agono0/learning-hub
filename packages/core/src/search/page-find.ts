/**
 * In-page find for a shared page (spec 09 COL-124 rules 1-6).
 *
 * Find reads the blocks the editor has loaded, not the search index, so it can only ever see what
 * the reader may already see: a hidden block is never loaded for a reader without access and so is
 * never passed in (rule 2). The module is pure: the caller hands over the loaded blocks.
 *
 * - One match per occurrence, listed in reading order, so the count and the number of jumps are the
 *   same list (rule 4).
 * - A collapsed block is searched, and the jump says to expand it first (rule 3).
 * - With the diacritics option on, Arabic marks and tatweel are ignored when matching, and the
 *   ranges still index the STORED text, so highlighting never rewrites it (rule 5).
 * - While loading, the result says so instead of a count that grows silently (rule 6).
 */

export interface FindBlock {
  id: string
  text: string
  collapsed?: boolean
}

export interface FindMatch {
  blockId: string
  /** UTF-16 offsets into the stored text of the block. */
  start: number
  end: number
  /** True when the reader must expand the block for the match to be visible (rule 3). */
  expandOnJump: boolean
}

export interface FindResult {
  matches: FindMatch[]
  total: number
  /** Matches per block, in block order, only for blocks with at least one. */
  perBlock: { blockId: string; count: number }[]
  /** True while the page is still loading: the count is "what is loaded so far" (rule 6). */
  partial: boolean
  /** True when some searched blocks are collapsed, so the note can say so (rule 1). */
  hasCollapsed: boolean
}

export interface FindOptions {
  ignoreDiacritics?: boolean
  loading?: boolean
}

/** Arabic marks (U+064B-U+065F, U+0670) and tatweel (U+0640). */
const IGNORABLE = /[\u064B-\u065F\u0670\u0640]/

/** Fold a string for matching and keep, for every folded unit, where it came from in the original. */
function fold(text: string, ignoreDiacritics: boolean): { folded: string; origin: number[] } {
  let folded = ''
  const origin: number[] = []
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!
    if (ignoreDiacritics && IGNORABLE.test(ch)) continue
    const lower = ch.toLowerCase()
    for (let k = 0; k < lower.length; k++) {
      folded += lower[k]
      origin.push(i)
    }
  }
  return { folded, origin }
}

export function findInBlocks(
  blocks: readonly FindBlock[],
  query: string,
  options: FindOptions = {},
): FindResult {
  const ignore = options.ignoreDiacritics === true
  const needle = fold(query, ignore).folded
  const matches: FindMatch[] = []
  const perBlock: { blockId: string; count: number }[] = []
  const hasCollapsed = blocks.some((b) => b.collapsed === true)

  if (needle.length > 0) {
    for (const block of blocks) {
      const { folded, origin } = fold(block.text, ignore)
      let count = 0
      let from = 0
      for (;;) {
        const at = folded.indexOf(needle, from)
        if (at === -1) break
        const start = origin[at]!
        // The end sits after the last matched original unit, so a trailing mark stays attached.
        let end = origin[at + needle.length - 1]! + 1
        while (ignore && end < block.text.length && IGNORABLE.test(block.text[end]!)) end++
        matches.push({
          blockId: block.id,
          start,
          end,
          expandOnJump: block.collapsed === true,
        })
        count++
        from = at + needle.length
      }
      if (count > 0) perBlock.push({ blockId: block.id, count })
    }
  }

  return {
    matches,
    total: matches.length,
    perBlock,
    partial: options.loading === true,
    hasCollapsed,
  }
}

/** The next jump, wrapping. `current` is -1 before the first jump. */
export function nextMatch(total: number, current: number, direction: 1 | -1 = 1): number {
  if (total <= 0) return -1
  if (current < 0) return direction === 1 ? 0 : total - 1
  return (current + direction + total) % total
}

/** Catalog key for the count line: partial while loading, none when nothing matched. */
export function countMessageKey(result: FindResult, query: string): string {
  if (query.trim() === '') return 'collab.find.idle'
  if (result.partial) return 'collab.find.loading'
  if (result.total === 0) return 'collab.find.none'
  return result.hasCollapsed ? 'collab.find.countCollapsed' : 'collab.find.count'
}
