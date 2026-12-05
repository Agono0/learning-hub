/**
 * Anchor repair after edits (spec PGS-311).
 *
 * Edits move or repair an anchor: an edit before it shifts both offsets, an
 * edit inside grows or shrinks the range, a delete of the whole range orphans
 * the thread, a block split or merge keeps the anchor with the part holding the
 * larger share of the quote, and a moved block carries its anchors. An orphan
 * is never auto deleted and can be reanchored from the first three matches.
 */
import { codePointLength, sliceCodePoints, type Anchor, type Thread } from './anchor'

export type TextEdit =
  { kind: 'insert'; at: number; text: string } | { kind: 'delete'; at: number; length: number }

export type RepairResult =
  | { status: 'moved'; anchor: Anchor }
  | { status: 'unchanged'; anchor: Anchor }
  | { status: 'orphaned' }

/**
 * Map an offset in the old block text through a replacement of [start, end)
 * with text of the given length. An offset inside the replaced range collapses
 * to the replacement boundary.
 */
function mapOffset(
  offset: number,
  replace: { start: number; end: number; length: number },
  side: 'start' | 'end',
): number {
  if (offset <= replace.start) return offset
  if (offset >= replace.end) return offset - (replace.end - replace.start) + replace.length
  return side === 'start' ? replace.start : replace.start + replace.length
}

function applyReplace(
  anchor: Anchor,
  replace: { start: number; end: number; text: string },
): RepairResult {
  const length = codePointLength(replace.text)
  const startOffset = mapOffset(anchor.startOffset, { ...replace, length }, 'start')
  const endOffset = mapOffset(anchor.endOffset, { ...replace, length }, 'end')
  if (endOffset <= startOffset) return { status: 'orphaned' }
  if (startOffset === anchor.startOffset && endOffset === anchor.endOffset) {
    return { status: 'unchanged', anchor }
  }
  return { status: 'moved', anchor: { ...anchor, startOffset, endOffset } }
}

/** Repair one anchor after one edit in its own block. */
export function repairAnchor(anchor: Anchor, edit: TextEdit): RepairResult {
  if (edit.kind === 'insert') {
    if (codePointLength(edit.text) === 0) return { status: 'unchanged', anchor }
    return applyReplace(anchor, { start: edit.at, end: edit.at, text: edit.text })
  }
  if (edit.length <= 0) return { status: 'unchanged', anchor }
  return applyReplace(anchor, { start: edit.at, end: edit.at + edit.length, text: '' })
}

/**
 * A paste that replaces the quoted range with the same text keeps the anchor
 * untouched; any other replacement moves it to the pasted text, and a paste
 * that leaves nothing behind orphans it.
 */
export function repairAfterReplace(
  anchor: Anchor,
  replace: { start: number; end: number; text: string },
): RepairResult {
  if (
    replace.start === anchor.startOffset &&
    replace.end === anchor.endOffset &&
    replace.text === anchor.quote
  ) {
    return { status: 'unchanged', anchor }
  }
  return applyReplace(anchor, replace)
}

export interface SplitInfo {
  /** Code point offset in the block where the split happened. */
  at: number
  leftBlockId: string
  rightBlockId: string
}

/**
 * After a split the anchor follows the block that holds the larger part of the
 * quote; a tie keeps it on the left, which is the earlier text.
 */
export function followSplit(
  anchor: Anchor,
  split: SplitInfo,
): { anchor: Anchor; part: 'left' | 'right' } {
  const leftOverlap = Math.max(0, Math.min(anchor.endOffset, split.at) - anchor.startOffset)
  const rightOverlap = Math.max(0, anchor.endOffset - Math.max(anchor.startOffset, split.at))
  if (rightOverlap > leftOverlap) {
    return {
      part: 'right',
      anchor: {
        ...anchor,
        blockId: split.rightBlockId,
        startOffset: Math.max(0, anchor.startOffset - split.at),
        endOffset: Math.max(0, anchor.endOffset - split.at),
      },
    }
  }
  return { part: 'left', anchor: { ...anchor, blockId: split.leftBlockId } }
}

/** A merge moves an anchor on the right block into the merged block's offsets. */
export function followMerge(
  anchor: Anchor,
  merge: { leftBlockId: string; rightBlockId: string; leftLength: number },
): Anchor {
  if (anchor.blockId !== merge.rightBlockId) return anchor
  return {
    ...anchor,
    blockId: merge.leftBlockId,
    startOffset: anchor.startOffset + merge.leftLength,
    endOffset: anchor.endOffset + merge.leftLength,
  }
}

/** A moved block carries its anchors with it. */
export function moveAnchor(anchor: Anchor, blockId: string): Anchor {
  return { ...anchor, blockId }
}

/** An orphan thread, kept with its quote and a reanchor action. */
export function markOrphan(thread: Thread, at: number): Thread {
  return { ...thread, orphanedAt: at }
}

/** Threads that lost their anchor, in the separate section the panel shows. */
export function orphanThreads(threads: readonly Thread[]): Thread[] {
  return threads.filter((thread) => thread.orphanedAt !== null)
}

export interface OrphanView {
  quote: string
  actions: readonly ['reanchor', 'delete']
}

/** An orphan shows its quote and two actions; it is never removed on its own. */
export function orphanView(thread: Thread): OrphanView {
  return { quote: thread.anchor?.quote ?? '', actions: ['reanchor', 'delete'] }
}

export interface ReanchorCandidate {
  startOffset: number
  endOffset: number
  preview: string
}

/** Search the page text for the quote and offer the first three matches. */
export function findReanchorCandidates(
  pageText: string,
  quote: string,
  limit = 3,
): ReanchorCandidate[] {
  const needle = [...quote]
  if (needle.length === 0) return []
  const haystack = [...pageText]
  const found: ReanchorCandidate[] = []
  for (let index = 0; index + needle.length <= haystack.length; index += 1) {
    let matches = true
    for (let offset = 0; offset < needle.length; offset += 1) {
      if (haystack[index + offset] !== needle[offset]) {
        matches = false
        break
      }
    }
    if (!matches) continue
    found.push({
      startOffset: index,
      endOffset: index + needle.length,
      preview: sliceCodePoints(pageText, Math.max(0, index - 20), index + needle.length + 20),
    })
    if (found.length >= limit) break
  }
  return found
}

/** One block of a page, as the reanchor search sees it: its id and its plain text. */
export interface BlockText {
  blockId: string
  text: string
}

/** A candidate range with the block it belongs to, which is what the reanchor route takes. */
export interface BlockCandidate extends ReanchorCandidate {
  blockId: string
}

/**
 * Search each block for the quote and offer the first matches across the page, each with its block.
 *
 * The reanchor route takes a block id and offsets into that block, so a range found in the page's
 * whole text is not something it can act on. Searching block by block is what makes a candidate
 * something the reader can actually pick: two blocks that both hold the quote give two candidates
 * with different block ids, not one range with no home.
 */
export function findReanchorCandidatesInBlocks(
  blocks: readonly BlockText[],
  quote: string,
  limit = 3,
): BlockCandidate[] {
  const out: BlockCandidate[] = []
  for (const block of blocks) {
    const remaining = limit - out.length
    if (remaining <= 0) break
    for (const candidate of findReanchorCandidates(block.text, quote, remaining)) {
      out.push({ blockId: block.blockId, ...candidate })
      if (out.length >= limit) return out
    }
  }
  return out
}

/** Reanchoring clears the orphan mark and stores the chosen range. */
export function reanchorThread(
  thread: Thread,
  target: { blockId: string; startOffset: number; endOffset: number },
): Thread {
  const quote = thread.anchor?.quote ?? ''
  return {
    ...thread,
    orphanedAt: null,
    anchor: {
      blockId: target.blockId,
      startOffset: target.startOffset,
      endOffset: target.endOffset,
      quote,
    },
  }
}
