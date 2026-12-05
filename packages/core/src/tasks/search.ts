/**
 * Tasks — search core (S3-14): task+note search including done/archived.
 *
 * Scoring is deliberately simple and deterministic: a title match ranks by
 * specificity — fewer words trailing the matched word first, then the
 * earliest matching word, then word-prefix over mid-word — and a notes-only
 * match always lands below any title match; equal scores break by recency,
 * then more-specific (longer) title, then id. Case/diacritics-folded so
 * "Jose" finds "José". FTS5 (migration 003, S3-67's task index) stays the
 * storage-side accelerator — this module is the CORRECTNESS reference the
 * repos use for tests and small result sets.
 *
 * Scope options: include done tasks (default off — search mirrors the
 * Today bar's live feel) and include archived/trashed (default off).
 * Won't-do tasks never match (S3-66: excluded from everything).
 */
import type { TaskItem } from './shared'

/** What a search backend must expose for one searchable row. */
export interface SearchDoc {
  id: number
  title: string
  /** Task notes (may be null). */
  notes: string | null
  isDone: boolean
  /** True when the task sits in the archive tiers or trash. */
  isArchived?: boolean
  updatedAt: string
}

/** Search options (SP parity: done/archived opt-in). */
export interface SearchOptions {
  includeDone?: boolean
  includeArchived?: boolean
  /** Max results (default 20, SP's cap). */
  limit?: number
}

/** One scored hit. */
export interface SearchHit<T> {
  doc: T
  score: number
}

/**
 * Unicode NFD + combining-mark strip: the cheap diacritics fold.
 *
 * Exported so other search surfaces fold the same way instead of writing a second one; the shelf search
 * (spec 18.66 SHL-007) uses it as its base fold and adds the Arabic letter variants on top.
 */
export function foldSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
}

/**
 * Score one doc against a folded query (0 = no match).
 *
 * The committed ranking contract (tasks-search.test.ts) is a specificity
 * order: a match with FEWER words trailing it in the title ranks first —
 * the task whose context is already "further along" surfaces first — then
 * the earliest matching word, then a word-prefix match over a mid-word one.
 * A notes-only match always ranks below any title match.
 */
function scoreDoc(doc: SearchDoc, query: string): number {
  const title = foldSearchText(doc.title)
  const notes = foldSearchText(doc.notes ?? '')
  const words = title.split(/\s+/).filter(Boolean)
  for (let i = 0; i < words.length; i++) {
    const word = words[i]!
    if (!word.includes(query)) continue
    const wordsAfter = words.length - 1 - i
    const prefixBonus = word.startsWith(query) ? 2 : 0
    return 100 - wordsAfter * 3 - i + prefixBonus
  }
  if (notes.length > 0 && notes.includes(query)) return 40
  return 0
}

/** Whether a doc passes the scope filters. */
function inScope(
  doc: SearchDoc,
  opts: Required<Pick<SearchOptions, 'includeDone' | 'includeArchived'>>,
): boolean {
  if (doc.isDone && !opts.includeDone) return false
  if ((doc.isArchived ?? false) && !opts.includeArchived) return false
  return true
}

/**
 * Search tasks (+ notes) for a query. Deterministic ranking: title-prefix
 * (100) > title-substring (80 − offset) > notes (40); ties break by
 * updatedAt descending (recency), then id ascending for full stability.
 * Empty/whitespace query → empty results (no "search everything").
 */
export function searchTasks<T extends SearchDoc>(
  docs: T[],
  rawQuery: string,
  opts: SearchOptions = {},
): Array<SearchHit<T>> {
  const query = foldSearchText(rawQuery.trim())
  if (query.length === 0) return []
  const limit = opts.limit ?? 20
  const scope = {
    includeDone: opts.includeDone ?? false,
    includeArchived: opts.includeArchived ?? false,
  }

  const hits: Array<SearchHit<T>> = []
  for (const doc of docs) {
    if (!inScope(doc, scope)) continue
    const score = scoreDoc(doc, query)
    if (score > 0) hits.push({ doc, score })
  }
  // Total order: score desc → updatedAt desc → more specific (longer) title
  // first → id asc, so equal-scoring docs sort identically everywhere.
  return hits
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.doc.updatedAt.localeCompare(a.doc.updatedAt) ||
        b.doc.title.length - a.doc.title.length ||
        a.doc.id - b.doc.id,
    )
    .slice(0, limit)
}

/**
 * TaskItem → SearchDoc adapter (the common case): won't-do tasks are
 * excluded unconditionally (S3-66 — written-off work is not searchable,
 * returns `null`), and `isArchived` comes from the caller (tier rows /
 * trash membership).
 */
export function taskToSearchDoc(
  task: TaskItem,
  opts: { isArchived?: boolean } = {},
): (SearchDoc & { task: TaskItem }) | null {
  if (task.wonthado) return null
  return {
    id: task.id,
    title: task.title,
    notes: task.notes,
    isDone: task.isDone,
    isArchived: opts.isArchived ?? false,
    updatedAt: task.updatedAt,
    task,
  }
}
