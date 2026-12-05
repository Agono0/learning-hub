/**
 * Comment anchor remapping and the edit window (spec 09.02 COL-020 rule 3, COL-022 rules 2 to 4).
 *
 * Pure rules. A caller maps each anchor's offsets through the block's range tracker first and
 * passes the result in as `mapped`; this file decides whether the anchor still holds.
 */
import { codePointLength, sliceCodePoints, type Anchor } from './anchor'

/** A comment is editable by its author for 24 hours (proposal in COL-020). */
export const COMMENT_EDIT_WINDOW_MS = 24 * 60 * 60 * 1000

export function isWithinEditWindow(createdAt: number, now: number): boolean {
  return now - createdAt < COMMENT_EDIT_WINDOW_MS
}

export type AnchorState = 'valid' | 'ambiguous' | 'orphaned'

export interface RemapInput {
  anchor: Anchor
  /** Offsets after the block's range tracker ran, or null when the block no longer exists. */
  mapped: { start: number; end: number } | null
  /** Current text of the block, or null when the block was deleted. */
  blockText: string | null
}

export interface RemapResult {
  state: AnchorState
  anchor: Anchor
  moved: boolean
}

/** Code point offsets of every non-overlapping-start occurrence of `quote` in `text`. */
function findAll(text: string, quote: string): number[] {
  const hits: number[] = []
  if (quote.length === 0) return hits
  const cps = Array.from(text)
  const q = Array.from(quote)
  outer: for (let i = 0; i + q.length <= cps.length; i++) {
    for (let j = 0; j < q.length; j++) if (cps[i + j] !== q[j]) continue outer
    hits.push(i)
  }
  return hits
}

export function remapAnchor(input: RemapInput): RemapResult {
  const { anchor, mapped, blockText } = input
  if (blockText === null || mapped === null) {
    return { state: 'orphaned', anchor, moved: false }
  }
  const len = codePointLength(blockText)
  const start = Math.max(0, Math.min(mapped.start, len))
  const end = Math.max(start, Math.min(mapped.end, len))
  if (sliceCodePoints(blockText, start, end) === anchor.quote) {
    return {
      state: 'valid',
      anchor: { ...anchor, startOffset: start, endOffset: end },
      moved: false,
    }
  }
  const hits = findAll(blockText, anchor.quote)
  if (hits.length === 1) {
    const s = hits[0]!
    return {
      state: 'valid',
      anchor: { ...anchor, startOffset: s, endOffset: s + codePointLength(anchor.quote) },
      moved: s !== start,
    }
  }
  if (hits.length > 1) {
    return {
      state: 'ambiguous',
      anchor: { ...anchor, startOffset: start, endOffset: end },
      moved: false,
    }
  }
  return { state: 'orphaned', anchor, moved: false }
}

export function remapAnchors(inputs: readonly RemapInput[]): RemapResult[] {
  return inputs.map(remapAnchor)
}
