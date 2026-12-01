/**
 * Compare two versions of a page by block id (never by content). A block with a new id is one
 * removed plus one added, so a Markdown save that edits a paragraph reads that way.
 */
import { toPlainText } from '../blocks/text'
import { documentOrder, stableStringify, type StoredBlock } from './snapshots'

export interface DiffEntry {
  id: string
  type: string
  /** Plain text of the block in the older version (absent for an added block). */
  before?: string
  /** Plain text of the block in the newer version (absent for a removed block). */
  after?: string
  /** Changed blocks only: the visible text is equal, so only formatting or props differ. */
  formattingOnly?: boolean
  /** Changed blocks with different text: word-level spans between before and after. */
  words?: WordSpan[]
}

export interface WordSpan {
  op: 'same' | 'add' | 'remove'
  text: string
}

/**
 * Word-level diff of two strings. Words come from Intl.Segmenter (grapheme-safe, so an Arabic
 * cluster is never split) and fall back to whitespace splitting where it is missing. The
 * result is a longest-common-subsequence walk, capped so a very long block stays cheap.
 */
export function wordDiff(before: string, after: string): WordSpan[] {
  const split = (text: string): string[] => {
    const Seg = (Intl as { Segmenter?: typeof Intl.Segmenter }).Segmenter
    if (Seg)
      return [...new Seg(undefined, { granularity: 'word' }).segment(text)].map((x) => x.segment)
    return text.split(/(\s+)/).filter((x) => x !== '')
  }
  const a = split(before)
  const b = split(after)
  if (a.length * b.length > 250_000)
    return [
      ...(before ? [{ op: 'remove' as const, text: before }] : []),
      ...(after ? [{ op: 'add' as const, text: after }] : []),
    ]
  const dp: number[][] = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0))
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
  const out: WordSpan[] = []
  const push = (op: WordSpan['op'], text: string) => {
    const last = out[out.length - 1]
    if (last && last.op === op) last.text += text
    else out.push({ op, text })
  }
  let i = 0
  let j = 0
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) {
      push('same', a[i])
      i++
      j++
    } else if (dp[i + 1][j] >= dp[i][j + 1]) push('remove', a[i++])
    else push('add', b[j++])
  }
  while (i < a.length) push('remove', a[i++])
  while (j < b.length) push('add', b[j++])
  return out
}

export interface VersionDiff {
  added: DiffEntry[]
  removed: DiffEntry[]
  /** Same id, different parent or position. */
  moved: DiffEntry[]
  /** Same id, different type, props or text. A block can be both moved and changed. */
  changed: DiffEntry[]
  unchanged: number
}

const PREVIEW_CHARS = 200

function fullText(block: StoredBlock): string {
  return Array.isArray(block.text) ? toPlainText(block.text as never) : ''
}

function preview(block: StoredBlock): string {
  const text = Array.isArray(block.text) ? toPlainText(block.text as never) : ''
  return text.length > PREVIEW_CHARS ? `${text.slice(0, PREVIEW_CHARS)}...` : text
}

function live(blocks: readonly StoredBlock[]): StoredBlock[] {
  return documentOrder(blocks.filter((b) => (b.deletedAt ?? null) === null))
}

export function diffVersions(
  older: readonly StoredBlock[],
  newer: readonly StoredBlock[],
): VersionDiff {
  const a = live(older)
  const b = live(newer)
  const before = new Map(a.map((x) => [x.id, x]))
  const after = new Map(b.map((x) => [x.id, x]))
  const diff: VersionDiff = { added: [], removed: [], moved: [], changed: [], unchanged: 0 }
  for (const block of b) {
    const old = before.get(block.id)
    if (!old) {
      diff.added.push({ id: block.id, type: String(block.type ?? ''), after: preview(block) })
      continue
    }
    const content = (x: StoredBlock) =>
      stableStringify({ type: x.type ?? '', props: x.props ?? {}, text: x.text ?? [] })
    const moved =
      (old.parentId ?? null) !== (block.parentId ?? null) ||
      (old.position ?? '') !== (block.position ?? '')
    const changed = content(old) !== content(block)
    const entry = {
      id: block.id,
      type: String(block.type ?? ''),
      before: preview(old),
      after: preview(block),
    }
    if (moved) diff.moved.push(entry)
    if (changed) {
      const plainBefore = fullText(old)
      const plainAfter = fullText(block)
      const sameText = plainBefore === plainAfter
      diff.changed.push({
        ...entry,
        ...(sameText ? { formattingOnly: true } : { words: wordDiff(plainBefore, plainAfter) }),
      })
    }
    if (!moved && !changed) diff.unchanged++
  }
  for (const block of a)
    if (!after.has(block.id))
      diff.removed.push({ id: block.id, type: String(block.type ?? ''), before: preview(block) })
  return diff
}
