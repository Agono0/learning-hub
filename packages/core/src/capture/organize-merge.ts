/**
 * Merge and split of captures (spec 17.26, MSC-001 and MSC-002).
 *
 * Merge turns several captures into one note. Each original text stays under its own heading
 * with its source listed (rule 1), tags are the union (rule 4), attachments move to the merged
 * item (rule 5), and the originals are kept for 30 days so an undo restores them (rules 2 and 6).
 * Split is the inverse for one long capture: it cuts at blank-line paragraph breaks or at
 * markdown headings and never loses a character of text.
 *
 * Everything here is pure. The caller reads the captures, calls `planMerge` to show the result
 * (rule 3: "merge asks first and shows the result"), and only then writes. `planMerge` returns a
 * `MergeRecord` that holds exactly what `planUndoMerge` needs, so undo never has to ask the
 * database what the originals looked like.
 */

/** Days the merged originals stay recoverable (MSC-001 rule 2). Same window as the trash. */
export const MERGE_RETENTION_DAYS = 30
/** Fewest and most captures one merge accepts. A ceiling stops a runaway client. */
export const MIN_MERGE_ITEMS = 2
export const MAX_MERGE_ITEMS = 50
/** Longest merged body, in characters. Matches the largest single note the editor opens. */
export const MAX_MERGED_CHARS = 200_000
/** Smallest piece a split may produce; shorter pieces fold into their neighbour. */
export const MIN_SPLIT_CHARS = 3
/** Most pieces one split may produce. */
export const MAX_SPLIT_PARTS = 40

export interface MergeInput {
  id: number
  text: string
  sourceTitle: string | null
  sourceUrl: string | null
  tags: string[]
  /** ISO timestamp the capture was made. Merge orders by it, oldest first. */
  createdAt: string
  /** Ids of attachments owned by this capture. */
  attachmentIds?: number[]
}

export interface MergeRecord {
  /** Stable key for the merge, `merge_<time>_<firstId>`. */
  key: string
  mergedAt: string
  /** The originals exactly as they were, for undo. */
  originals: MergeInput[]
  /** When the originals stop being recoverable. */
  expiresAt: string
}

export interface MergePlan {
  title: string
  body: string
  tags: string[]
  attachmentIds: number[]
  /** Source list shown in the preview and written at the end of the body. */
  sources: { id: number; label: string }[]
  /** Ids of the originals that go to the trash. */
  trashIds: number[]
  record: MergeRecord
}

export type MergeError = 'too-few' | 'too-many' | 'duplicate-id' | 'empty' | 'too-long'

export type CaptureMergeResult = { ok: true; plan: MergePlan } | { ok: false; error: MergeError }

const clean = (s: string) => s.replace(/\r\n?/g, '\n').trim()

/** How a source reads under a heading: title if present, else host, else a plain number. */
export function captureSourceLabel(
  item: Pick<MergeInput, 'id' | 'sourceTitle' | 'sourceUrl'>,
): string {
  const title = item.sourceTitle?.trim()
  if (title) return title
  const url = item.sourceUrl?.trim()
  if (url) {
    try {
      return new URL(url).host.replace(/^www\./, '') || url
    } catch {
      return url
    }
  }
  return `Capture ${item.id}`
}

/** Union of tags, first spelling wins, order of first appearance, compared case-insensitively. */
export function unionTags(lists: string[][]): string[] {
  const seen = new Map<string, string>()
  for (const list of lists) {
    for (const raw of list) {
      const tag = raw.trim()
      if (!tag) continue
      const key = tag.toLocaleLowerCase()
      if (!seen.has(key)) seen.set(key, tag)
    }
  }
  return [...seen.values()]
}

function firstLine(text: string, max = 60): string {
  const line =
    clean(text)
      .split('\n')
      .find((l) => l.trim().length > 0) ?? ''
  const stripped = line.replace(/^#{1,6}\s+/, '').trim()
  return stripped.length > max ? `${stripped.slice(0, max - 1).trimEnd()}…` : stripped
}

/** Make a merge key. Deterministic for a given instant and first id so replays collide. */
export function mergeKey(now: Date, firstId: number): string {
  return `merge_${now.getTime().toString(36)}_${firstId}`
}

/**
 * Plan a merge. The order is oldest first, ties broken by id, so the result does not depend on
 * the order the user clicked in. The heading of each part is `## <first line>` and the source
 * sits on a line under it, so the part reads as the capture did.
 */
export function planMerge(items: MergeInput[], now: Date = new Date()): CaptureMergeResult {
  if (items.length < MIN_MERGE_ITEMS) return { ok: false, error: 'too-few' }
  if (items.length > MAX_MERGE_ITEMS) return { ok: false, error: 'too-many' }
  const ids = new Set(items.map((i) => i.id))
  if (ids.size !== items.length) return { ok: false, error: 'duplicate-id' }
  if (items.every((i) => clean(i.text).length === 0)) return { ok: false, error: 'empty' }

  const ordered = [...items].sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id - b.id)
  const parts: string[] = []
  const sources: { id: number; label: string }[] = []
  for (const item of ordered) {
    const text = clean(item.text)
    if (!text) continue
    const label = captureSourceLabel(item)
    sources.push({ id: item.id, label })
    const heading = firstLine(text) || label
    const sourceLine = item.sourceUrl?.trim()
      ? `Source: ${label} (${item.sourceUrl.trim()})`
      : `Source: ${label}`
    parts.push(`## ${heading}\n\n${sourceLine}\n\n${text}`)
  }
  const sourceList = sources.map((s) => `- ${s.label}`).join('\n')
  const body = `${parts.join('\n\n---\n\n')}\n\n---\n\nMerged from ${sources.length} captures:\n${sourceList}\n`
  if (body.length > MAX_MERGED_CHARS) return { ok: false, error: 'too-long' }

  const tags = unionTags(ordered.map((i) => i.tags))
  const attachmentIds = [...new Set(ordered.flatMap((i) => i.attachmentIds ?? []))]
  const expires = new Date(now.getTime() + MERGE_RETENTION_DAYS * 86_400_000)
  const firstId = ordered[0]?.id ?? 0
  return {
    ok: true,
    plan: {
      title: `Merged: ${firstLine(ordered[0]?.text ?? '', 48) || captureSourceLabel(ordered[0]!)}`,
      body,
      tags,
      attachmentIds,
      sources,
      trashIds: ordered.map((i) => i.id),
      record: {
        key: mergeKey(now, firstId),
        mergedAt: now.toISOString(),
        originals: ordered.map((i) => ({ ...i, tags: [...i.tags] })),
        expiresAt: expires.toISOString(),
      },
    },
  }
}

export type UndoError = 'expired' | 'empty-record'

export interface UndoMergePlan {
  /** Captures to bring back, exactly as they were. */
  restore: MergeInput[]
  /** Attachment ids that return to their original owner, keyed by capture id. */
  attachmentOwners: Record<number, number[]>
}

/** Undo a merge while the originals are still inside their retention window (rule 6). */
export function planUndoMerge(
  record: MergeRecord,
  now: Date = new Date(),
): { ok: true; plan: UndoMergePlan } | { ok: false; error: UndoError } {
  if (record.originals.length === 0) return { ok: false, error: 'empty-record' }
  if (now.getTime() > Date.parse(record.expiresAt)) return { ok: false, error: 'expired' }
  const attachmentOwners: Record<number, number[]> = {}
  for (const o of record.originals) {
    if (o.attachmentIds?.length) attachmentOwners[o.id] = [...o.attachmentIds]
  }
  return {
    ok: true,
    plan: { restore: record.originals.map((o) => ({ ...o, tags: [...o.tags] })), attachmentOwners },
  }
}

/** Days left before a merge's originals expire; 0 once past. */
export function mergeDaysLeft(record: MergeRecord, now: Date = new Date()): number {
  const ms = Date.parse(record.expiresAt) - now.getTime()
  return ms <= 0 ? 0 : Math.ceil(ms / 86_400_000)
}

export type SplitMode = 'paragraph' | 'heading' | 'marker'

export interface SplitPart {
  text: string
  /** First line of the piece, used as its preview. */
  preview: string
}

export type SplitError = 'nothing-to-split' | 'too-many-parts'

/** The marker line a user types to cut by hand: three or more equals signs alone on a line. */
const MARKER = /^\s*={3,}\s*$/

/**
 * Split one capture. `paragraph` cuts at blank lines, `heading` cuts before each markdown heading
 * (a heading stays with its text), `marker` cuts at `===` lines. Fenced code is never cut inside.
 * Pieces under `MIN_SPLIT_CHARS` fold into the previous piece so no fragment is created, and the
 * pieces joined back with their cut text reproduce the original apart from the cut lines.
 */
export function planSplit(
  text: string,
  mode: SplitMode,
): { ok: true; parts: SplitPart[] } | { ok: false; error: SplitError } {
  const lines = text.replace(/\r\n?/g, '\n').split('\n')
  const pieces: string[][] = [[]]
  let inFence = false
  let fenceMark = ''
  const startNew = () => {
    if (pieces[pieces.length - 1]!.some((l) => l.trim().length > 0)) pieces.push([])
  }
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i]!
    const fence = /^\s*(```|~~~)/.exec(line)
    if (fence) {
      if (!inFence) {
        inFence = true
        fenceMark = fence[1]!
      } else if (fence[1] === fenceMark) {
        inFence = false
      }
    }
    if (!inFence && !fence) {
      if (mode === 'marker' && MARKER.test(line)) {
        startNew()
        continue
      }
      if (mode === 'heading' && /^#{1,6}\s+\S/.test(line)) startNew()
      if (mode === 'paragraph' && line.trim() === '') {
        // A blank line ends the piece; consecutive blanks are one cut.
        startNew()
        continue
      }
    }
    pieces[pieces.length - 1]!.push(line)
  }
  const joined = pieces.map((p) => p.join('\n').trim()).filter((p) => p.length > 0)
  const parts: string[] = []
  for (const piece of joined) {
    if (parts.length > 0 && piece.length < MIN_SPLIT_CHARS) {
      parts[parts.length - 1] = `${parts[parts.length - 1]}\n\n${piece}`
    } else {
      parts.push(piece)
    }
  }
  if (parts.length < 2) return { ok: false, error: 'nothing-to-split' }
  if (parts.length > MAX_SPLIT_PARTS) return { ok: false, error: 'too-many-parts' }
  return { ok: true, parts: parts.map((p) => ({ text: p, preview: firstLine(p) })) }
}
