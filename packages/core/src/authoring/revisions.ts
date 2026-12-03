/**
 * Lesson revisions and history (spec 20.06 LMS-061).
 *
 * Each published version of a lesson is kept as a revision, so a learner who
 * started on version 3 finishes on version 3 and an author can see what
 * changed and who changed it. A revision is immutable once published and
 * editing creates the next number for that lesson. A progress row points at
 * the revision it was made against. The history lists revisions newest first
 * with the author, the time and a plain word count change. Two revisions
 * compare line by line as text, not as a rendered page diff. Restoring an old
 * revision creates a new revision with the old content and never rewrites
 * history. Retention is 50 per lesson: beyond that the oldest draft revision
 * is dropped while published ones are kept. A revision delete is not offered,
 * because a learner may depend on it.
 *
 * Pure: the caller stores the revisions.
 */

export const RETENTION = 50

export interface Revision {
  lessonId: string
  number: number
  content: string
  author: string
  at: number
  published: boolean
}

export type SaveResult = { ok: true; revision: Revision } | { ok: false; refused: 'immutable' }

/** Publishing is what freezes a revision; editing a published one creates the next number instead. */
export function saveRevision(input: {
  lessonId: string
  content: string
  author: string
  at: number
  published: boolean
  existing: readonly Revision[]
}): SaveResult {
  const own = input.existing.filter((r) => r.lessonId === input.lessonId)
  const number = own.reduce((max, r) => Math.max(max, r.number), 0) + 1
  return {
    ok: true,
    revision: {
      lessonId: input.lessonId,
      number,
      content: input.content,
      author: input.author,
      at: input.at,
      published: input.published,
    },
  }
}

/** An edit to a published revision is refused; it becomes a new revision. */
export function editRevision(
  revision: Revision,
  content: string,
  author: string,
  at: number,
): SaveResult {
  if (revision.published) return { ok: false, refused: 'immutable' }
  return { ok: true, revision: { ...revision, content, author, at } }
}

export interface HistoryRow {
  number: number
  author: string
  at: number
  words: number
  delta: number
  published: boolean
}

const words = (text: string): number =>
  text
    .trim()
    .split(/\s+/)
    .filter((w) => w !== '').length

/** Newest first, with the word count and its change against the previous revision. */
export function history(revisions: readonly Revision[]): HistoryRow[] {
  const sorted = [...revisions].sort((a, b) => a.number - b.number)
  const rows = sorted.map((r, i) => {
    const w = words(r.content)
    const prev = i === 0 ? w : words(sorted[i - 1]!.content)
    return {
      number: r.number,
      author: r.author,
      at: r.at,
      words: w,
      delta: w - prev,
      published: r.published,
    }
  })
  return rows.reverse()
}

export interface LineDiff {
  added: string[]
  removed: string[]
  kept: number
}

/** A text comparison line by line, never a rendered page diff. */
export function compareLines(before: string, after: string): LineDiff {
  const b = before
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l !== '')
  const a = after
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l !== '')
  const beforeCounts = new Map<string, number>()
  for (const line of b) beforeCounts.set(line, (beforeCounts.get(line) ?? 0) + 1)
  const added: string[] = []
  let kept = 0
  for (const line of a) {
    const n = beforeCounts.get(line) ?? 0
    if (n > 0) {
      beforeCounts.set(line, n - 1)
      kept += 1
    } else added.push(line)
  }
  const removed: string[] = []
  for (const [line, n] of beforeCounts) for (let i = 0; i < n; i += 1) removed.push(line)
  return { added, removed, kept }
}

/** Restoring creates a new revision with the old content; history is never rewritten. */
export function restore(
  old: Revision,
  author: string,
  at: number,
  existing: readonly Revision[],
): Revision {
  const number = existing.reduce((max, r) => Math.max(max, r.number), 0) + 1
  return { lessonId: old.lessonId, number, content: old.content, author, at, published: false }
}

/** Beyond 50, the oldest draft goes and every published revision stays. */
export function applyRetention(revisions: readonly Revision[]): {
  keep: Revision[]
  dropped: Revision[]
} {
  if (revisions.length <= RETENTION) return { keep: [...revisions], dropped: [] }
  const sorted = [...revisions].sort((a, b) => a.number - b.number)
  const dropped: Revision[] = []
  while (sorted.length > RETENTION) {
    const i = sorted.findIndex((r) => !r.published)
    if (i < 0) break
    dropped.push(...sorted.splice(i, 1))
  }
  return { keep: sorted, dropped }
}

/** There is no delete action for a revision; the caller has nothing to offer. */
export function canDelete(): false {
  return false
}
