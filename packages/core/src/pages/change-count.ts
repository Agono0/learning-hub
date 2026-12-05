/**
 * Spec 04.39 PGS-505: what counts as a change. Pure rules, no storage.
 * Counts are produced once per version and stored; they are never recomputed from text.
 */
export const MIN_TEXT_EDIT_CHARS = 5
export const FORMAT_ONLY_BUCKET_MS = 60 * 60 * 1000

export type ChangeKind = 'text' | 'format' | 'structure' | 'move' | 'property'

export interface BlockEdit {
  blockId: string
  kind: ChangeKind
  before?: string
  after?: string
  at: number
  bot?: boolean
}

export interface ChangeCounts {
  blocks: number
  properties: number
  /** Edits made by a bot, counted apart and never added to `blocks`. */
  bot: number
}

export const EMPTY_COUNTS: ChangeCounts = { blocks: 0, properties: 0, bot: 0 }

/** Length in code points, so Arabic and emoji count once each. */
export const codePointLength = (s: string): number => Array.from(s).length

/** Size of a text edit: the larger of the removed and the added span, in code points. */
export function textEditSize(before = '', after = ''): number {
  if (before === after) return 0
  const a = Array.from(before)
  const b = Array.from(after)
  let start = 0
  while (start < a.length && start < b.length && a[start] === b[start]) start++
  let endA = a.length
  let endB = b.length
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--
    endB--
  }
  return Math.max(endA - start, endB - start)
}

/** Does one edit count at all (rules 1, 3, 4, 5)? */
export function editCounts(edit: BlockEdit): boolean {
  switch (edit.kind) {
    case 'text':
      return textEditSize(edit.before, edit.after) >= MIN_TEXT_EDIT_CHARS
    case 'format':
      return (edit.before ?? '') !== (edit.after ?? '') || edit.before === undefined
    case 'structure':
    case 'move':
    case 'property':
      return true
  }
}

/**
 * Count a batch of edits. Formatting-only edits count once per block per hour (rule 2).
 * A move counts once for the moved block (rule 4). Bot edits are tallied separately (rule 6).
 */
export function countChanges(edits: readonly BlockEdit[]): ChangeCounts {
  const out: ChangeCounts = { blocks: 0, properties: 0, bot: 0 }
  const formatBuckets = new Set<string>()
  const sorted = [...edits].sort((x, y) => x.at - y.at)
  for (const e of sorted) {
    if (!editCounts(e)) continue
    if (e.bot) {
      out.bot += 1
      continue
    }
    if (e.kind === 'property') {
      out.properties += 1
      continue
    }
    if (e.kind === 'format') {
      const key = `${e.blockId}:${Math.floor(e.at / FORMAT_ONLY_BUCKET_MS)}`
      if (formatBuckets.has(key)) continue
      formatBuckets.add(key)
    }
    out.blocks += 1
  }
  return out
}

export function addCounts(a: ChangeCounts, b: ChangeCounts): ChangeCounts {
  return {
    blocks: a.blocks + b.blocks,
    properties: a.properties + b.properties,
    bot: a.bot + b.bot,
  }
}
