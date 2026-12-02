/**
 * Compare two versions of a page by block id (never by content). A block with a new id is one
 * removed plus one added, so a Markdown save that edits a paragraph reads that way.
 */
import { toPlainText } from '../blocks/text'
import { documentOrder, stableStringify, type StoredBlock } from './snapshots'

export interface DiffEntry {
  id: string
  type: string
  /** Re-identified moves only: the id the block had in the older version. */
  reidentifiedFrom?: string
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
 * Scripts that write without spaces between words. A block in one of them is diffed per grapheme,
 * because a "word" segment there is a whole clause and the reader cannot see what changed.
 */
const SCRIPT_WITHOUT_SPACES =
  /[\u0E00-\u0E7F\u0E80-\u0EFF\u1000-\u109F\u1780-\u17FF\u3040-\u30FF\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/

/** True when the block's script separates words with spaces, so a word is the unit to diff. */
export function isSpaceDelimited(text: string): boolean {
  return !SCRIPT_WITHOUT_SPACES.test(text)
}

/**
 * Word-level diff of two strings (HIS-025 rule 3): words for a script that separates them with
 * spaces, single graphemes for one that does not. Segments come from Intl.Segmenter, so a letter
 * with Arabic combining marks is never split, and fall back to whitespace splitting where it is
 * missing. The result is a longest-common-subsequence walk, capped so a very long block stays cheap.
 */
export function wordDiff(before: string, after: string): WordSpan[] {
  const granularity = (text: string): 'word' | 'grapheme' =>
    isSpaceDelimited(text) ? 'word' : 'grapheme'
  const split = (text: string): string[] => {
    const Seg = (Intl as { Segmenter?: typeof Intl.Segmenter }).Segmenter
    if (Seg) {
      return [...new Seg(undefined, { granularity: granularity(text) }).segment(text)].map(
        (x) => x.segment,
      )
    }
    return granularity(text) === 'grapheme'
      ? Array.from(text)
      : text.split(/(\s+)/).filter((x) => x !== '')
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

/** Up to this many content-identical pairs are reported as moves (HIS-025 rule 2). */
export const MAX_REIDENTIFIED_MOVES = 50

export interface VersionDiff {
  added: DiffEntry[]
  removed: DiffEntry[]
  /** Same id with a different parent or position, or a re-identified block of identical content. */
  moved: DiffEntry[]
  /** Same id, different type, props or text. A block can be both moved and changed. */
  changed: DiffEntry[]
  unchanged: number
}

const PREVIEW_CHARS = 200

function fullText(block: StoredBlock): string {
  return Array.isArray(block.text) ? toPlainText(block.text as never) : ''
}

/**
 * Cut a preview at a grapheme boundary. `slice` would split a letter with combining marks or a
 * family emoji in half, and a broken cluster renders as a replacement character in the panel.
 */
export function truncateAtGrapheme(text: string, limit: number): string {
  if (text.length <= limit) return text
  const Seg = (Intl as { Segmenter?: typeof Intl.Segmenter }).Segmenter
  if (!Seg) return `${Array.from(text).slice(0, limit).join('')}...`
  const segmenter = new Seg(undefined, { granularity: 'grapheme' })
  let out = ''
  for (const { segment } of segmenter.segment(text)) {
    if (out.length + segment.length > limit) break
    out += segment
  }
  return `${out}...`
}

function preview(block: StoredBlock): string {
  const text = Array.isArray(block.text) ? toPlainText(block.text as never) : ''
  return truncateAtGrapheme(text, PREVIEW_CHARS)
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
  return pairReidentifiedMoves(a, b, diff)
}

/**
 * A removed block and an added block with identical content but different ids are one move
 * (HIS-025 rule 2). Pairing is only trustworthy at a small scale, so above
 * {@link MAX_REIDENTIFIED_MOVES} pairs the diff reports removals and additions instead.
 */
function pairReidentifiedMoves(
  older: readonly StoredBlock[],
  newer: readonly StoredBlock[],
  diff: VersionDiff,
): VersionDiff {
  if (diff.removed.length === 0 || diff.added.length === 0) return diff
  const contentKey = (x: StoredBlock) =>
    stableStringify({ type: x.type ?? '', props: x.props ?? {}, text: x.text ?? [] })
  const oldById = new Map(older.map((x) => [x.id, x]))
  const newById = new Map(newer.map((x) => [x.id, x]))
  const removedByContent = new Map<string, DiffEntry[]>()
  for (const entry of diff.removed) {
    const block = oldById.get(entry.id)
    if (!block) continue
    const k = contentKey(block)
    removedByContent.set(k, [...(removedByContent.get(k) ?? []), entry])
  }
  const pairs: { removed: DiffEntry; added: DiffEntry }[] = []
  for (const added of diff.added) {
    const block = newById.get(added.id)
    if (!block) continue
    const candidates = removedByContent.get(contentKey(block))
    if (!candidates?.length) continue
    pairs.push({ removed: candidates.shift()!, added })
  }
  if (pairs.length === 0 || pairs.length > MAX_REIDENTIFIED_MOVES) return diff
  const goneRemoved = new Set(pairs.map((p) => p.removed.id))
  const goneAdded = new Set(pairs.map((p) => p.added.id))
  return {
    ...diff,
    removed: diff.removed.filter((e) => !goneRemoved.has(e.id)),
    added: diff.added.filter((e) => !goneAdded.has(e.id)),
    moved: [
      ...diff.moved,
      ...pairs.map(({ removed, added }) => ({
        id: added.id,
        type: added.type,
        reidentifiedFrom: removed.id,
        before: removed.before,
        after: added.after,
      })),
    ],
  }
}

/** Past this many touched blocks a diff is summarized instead of rendered (HIS-025 rule 7). */
export const MAX_RENDERED_DIFF_BLOCKS = 5000

export interface DiffSummary {
  added: number
  removed: number
  moved: number
  changed: number
  unchanged: number
  /** Changed blocks whose visible text is equal, so only formatting or props differ. */
  formattingOnly: number
  /** Added + removed + changed: every block the two versions do not share. */
  touched: number
}

export function diffSummary(diff: VersionDiff): DiffSummary {
  const formattingOnly = diff.changed.filter((entry) => entry.formattingOnly === true).length
  return {
    added: diff.added.length,
    removed: diff.removed.length,
    moved: diff.moved.length,
    changed: diff.changed.length,
    unchanged: diff.unchanged,
    formattingOnly,
    touched: diff.added.length + diff.removed.length + diff.changed.length,
  }
}

export function isHugeDiff(diff: VersionDiff): boolean {
  return diffSummary(diff).touched > MAX_RENDERED_DIFF_BLOCKS
}

/**
 * HIS-025 rule 7: over the limit the caller gets complete counts and a download instead of the
 * entries. Only the per-block entries are dropped, and `truncated` says that they were.
 */
export function trimHugeDiff(diff: VersionDiff): {
  diff: VersionDiff
  summary: DiffSummary
  truncated: boolean
} {
  const summary = diffSummary(diff)
  if (summary.touched <= MAX_RENDERED_DIFF_BLOCKS) return { diff, summary, truncated: false }
  return {
    diff: { added: [], removed: [], moved: [], changed: [], unchanged: diff.unchanged },
    summary,
    truncated: true,
  }
}
