/**
 * Search scope, freshness, rebuilds, quality, deletion, viewer filtering, time
 * budget and unavailability (spec 22/08 REL-901 … REL-908).
 *
 * This is the policy a search index must obey, as plain data and pure
 * functions. It does not build an index. Numbers marked proposal in the spec
 * are proposals here.
 */

const MINUTE_MS = 60_000
const DAY_MS = 86_400_000

/* ---------------------------------------------------------------- REL-901 */

export type SearchScope = 'public' | 'per-user' | 'per-course'

export type SearchKind =
  'course' | 'lesson' | 'community-item' | 'card' | 'deck' | 'note' | 'question'

export const NEVER_SEARCHABLE = [
  'card-answers',
  'other-users-progress',
  'support-reports',
  'access-logs',
  'incident-records',
  'private-guild-content',
  'access-grant-content',
] as const

export interface Viewer {
  readonly userId: string
  readonly enrolledCourseIds: readonly string[]
  readonly teachesCourseIds: readonly string[]
  readonly publishesCourseIds: readonly string[]
  readonly guildIds: readonly string[]
  readonly isAdmin: boolean
  readonly hasSupportGrantFor?: readonly string[]
}

export interface SearchItem {
  readonly id: string
  readonly kind: SearchKind
  readonly ownerId?: string
  readonly courseId?: string
  readonly guildId?: string
  readonly guildDormant?: boolean
  readonly listed?: boolean
  readonly anonymous?: boolean
}

type Predicate = (viewer: Viewer, item: SearchItem) => boolean

function canOpenCourse(viewer: Viewer, courseId: string | undefined): boolean {
  if (!courseId) return false
  return (
    viewer.enrolledCourseIds.includes(courseId) ||
    viewer.teachesCourseIds.includes(courseId) ||
    viewer.publishesCourseIds.includes(courseId)
  )
}

/**
 * One scope predicate per kind. The direct read for the same kind imports the
 * same function, so search cannot be more permissive than the page.
 */
export const SCOPE_PREDICATES: Readonly<
  Record<SearchKind, { readonly scope: SearchScope; readonly allows: Predicate }>
> = {
  course: { scope: 'per-course', allows: (v, i) => canOpenCourse(v, i.courseId ?? i.id) },
  lesson: { scope: 'per-course', allows: (v, i) => canOpenCourse(v, i.courseId) },
  question: { scope: 'per-course', allows: (v, i) => canOpenCourse(v, i.courseId) },
  'community-item': { scope: 'public', allows: (_v, i) => i.listed === true && !i.guildId },
  card: { scope: 'per-user', allows: (v, i) => i.ownerId === v.userId },
  deck: { scope: 'per-user', allows: (v, i) => i.ownerId === v.userId },
  note: { scope: 'per-user', allows: (v, i) => i.ownerId === v.userId },
}

export const SEARCHABLE_KINDS = Object.keys(SCOPE_PREDICATES) as SearchKind[]

export function isSearchableKind(kind: string): kind is SearchKind {
  return (SEARCHABLE_KINDS as string[]).includes(kind)
}

/** The search entry point accepts only listed kinds. */
export function assertSearchableKind(kind: string): SearchKind {
  if (!isSearchableKind(kind)) throw new Error(`Not a searchable kind: ${kind}`)
  return kind
}

/* ---------------------------------------------------------------- REL-906 */

/** Filter first, so a private item never influences the order of what the viewer can see. */
export function visibleTo<T extends SearchItem>(viewer: Viewer, items: readonly T[]): T[] {
  return items.filter((item) => {
    if (item.guildId) {
      if (item.guildDormant) return false
      if (!viewer.guildIds.includes(item.guildId)) return false
      return true
    }
    return SCOPE_PREDICATES[item.kind].allows(viewer, item)
  })
}

/** A snippet never includes text from a field the viewer cannot open. */
export function snippetFor(
  fields: readonly {
    readonly name: string
    readonly text: string
    readonly viewerCanOpen: boolean
  }[],
  matchedField: string,
): string | null {
  const field = fields.find((f) => f.name === matchedField)
  if (field && field.viewerCanOpen) return field.text
  const fallback = fields.find((f) => f.viewerCanOpen)
  return fallback ? fallback.text : null
}

/** A cache key built from the viewer's access set, not only the user id. */
export function cacheKey(viewer: Viewer, query: string): string {
  const set = [
    ...viewer.enrolledCourseIds.map((c) => `e:${c}`),
    ...viewer.teachesCourseIds.map((c) => `t:${c}`),
    ...viewer.publishesCourseIds.map((c) => `p:${c}`),
    ...viewer.guildIds.map((g) => `g:${g}`),
  ].sort()
  return [viewer.userId, set.join(','), query].join('|')
}

/* ---------------------------------------------------------------- REL-902 */

export const INDEX_DELAY_SECONDS = 60
export const INDEX_RETRIES = 3
export const INDEX_STALL_MINUTES = 15

export function freshnessCopy(): string {
  return `A brand new item may take up to ${INDEX_DELAY_SECONDS} seconds to appear in search.`
}

export interface IndexOp {
  readonly op: 'add' | 'delete'
  readonly id: string
}

/** Deletions first, so a replaced item never appears twice. */
export function orderBatch(ops: readonly IndexOp[]): IndexOp[] {
  return [...ops.filter((o) => o.op === 'delete'), ...ops.filter((o) => o.op === 'add')]
}

export function nextIndexAttempt(attemptsSoFar: number): 'retry' | 'record-gap' {
  return attemptsSoFar < INDEX_RETRIES ? 'retry' : 'record-gap'
}

export function indexStalled(lastSuccessAt: number | null, now: number): boolean {
  return lastSuccessAt === null || now - lastSuccessAt > INDEX_STALL_MINUTES * MINUTE_MS
}

/* ---------------------------------------------------------------- REL-903 */

export const OLD_INDEX_KEEP_DAYS = 7

export interface RebuildComparison {
  readonly query: string
  readonly liveCount: number
  readonly newCount: number
}

export function compareIndexes(rows: readonly RebuildComparison[]): {
  readonly canSwitch: boolean
  readonly worse: readonly string[]
  readonly better: number
  readonly same: number
} {
  const worse = rows.filter((r) => r.newCount < r.liveCount).map((r) => r.query)
  return {
    canSwitch: worse.length === 0 && rows.length > 0,
    worse,
    better: rows.filter((r) => r.newCount > r.liveCount).length,
    same: rows.filter((r) => r.newCount === r.liveCount).length,
  }
}

export function oldIndexExpired(switchedAt: number, now: number): boolean {
  return now - switchedAt > OLD_INDEX_KEEP_DAYS * DAY_MS
}

/** Writes during a rebuild go to both indexes. */
export function writeTargets(rebuilding: boolean): readonly ('live' | 'building')[] {
  return rebuilding ? ['live', 'building'] : ['live']
}

/** A failed rebuild leaves the live index untouched. */
export function liveAfterRebuild(live: string, building: string, passed: boolean): string {
  return passed ? building : live
}

/* ---------------------------------------------------------------- REL-904 */

export const MIN_QUALITY_QUERIES = 30
export const TOP_N = 3

export interface QualityQuery {
  readonly text: string
  readonly kind: SearchKind
  readonly expected: readonly string[]
  /** An empty case must stay empty. */
  readonly shouldBeEmpty?: boolean
}

export interface QualityResult {
  readonly text: string
  readonly rank: number | null
  readonly passed: boolean
}

/** Rank of the best expected hit (1 based), or null. Order only; never a score. */
export function evaluateQuality(query: QualityQuery, resultIds: readonly string[]): QualityResult {
  if (query.shouldBeEmpty) {
    return { text: query.text, rank: null, passed: resultIds.length === 0 }
  }
  const ranks = query.expected.map((id) => resultIds.indexOf(id)).filter((i) => i >= 0)
  const rank = ranks.length ? Math.min(...ranks) + 1 : null
  return { text: query.text, rank, passed: rank !== null && rank <= TOP_N }
}

export function reviewQuerySet(queries: readonly QualityQuery[]): string[] {
  const problems: string[] = []
  if (queries.length < MIN_QUALITY_QUERIES)
    problems.push(`Need at least ${MIN_QUALITY_QUERIES} queries.`)
  for (const kind of SEARCHABLE_KINDS) {
    if (!queries.some((q) => q.kind === kind)) problems.push(`No query covers ${kind}.`)
  }
  if (!queries.some((q) => /[\u0600-\u06FF]/.test(q.text)))
    problems.push('Include an Arabic query.')
  if (!queries.some((q) => q.shouldBeEmpty))
    problems.push('Include a query that should return nothing.')
  return problems
}

/* ---------------------------------------------------------------- REL-905 */

export const DELETE_PATHS = [
  'card.delete',
  'deck.delete',
  'course.archive',
  'question.remove',
  'community.unshare',
  'account.delete',
] as const

/** Delete paths that publish no event to the indexer. */
export function uncoveredDeletePaths(publishing: readonly string[]): string[] {
  return DELETE_PATHS.filter((path) => !publishing.includes(path))
}

export const DELETE_GAP_ALERT_MINUTES = 60

export function deleteGapAlert(gapSince: number | null, now: number): boolean {
  return gapSince !== null && now - gapSince > DELETE_GAP_ALERT_MINUTES * MINUTE_MS
}

export function removedItemMessage(): string {
  return 'This item was removed.'
}

/* ---------------------------------------------------------------- REL-907 */

export const SEARCH_BUDGET_MS = 300
export const FIRST_PAGE_SIZE = 20
export const MAX_PAGES = 5

export function percentile(values: readonly number[], p: number): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)]
}

export interface TimedQuery {
  readonly kind: SearchKind
  readonly query: string
  readonly ms: number
}

export function budgetReport(samples: readonly TimedQuery[]): {
  readonly byKind: Readonly<Record<string, { readonly p95: number; readonly overBudget: boolean }>>
  readonly slowest: string | null
  readonly passed: boolean
} {
  const byKind: Record<string, { p95: number; overBudget: boolean }> = {}
  for (const kind of new Set(samples.map((s) => s.kind))) {
    const p95 = percentile(
      samples.filter((s) => s.kind === kind).map((s) => s.ms),
      95,
    )
    byKind[kind] = { p95, overBudget: p95 > SEARCH_BUDGET_MS }
  }
  const slowest = samples.length ? [...samples].sort((a, b) => b.ms - a.ms)[0].query : null
  return { byKind, slowest, passed: Object.values(byKind).every((k) => !k.overBudget) }
}

export function pageAllowed(page: number): { allowed: boolean; message: string | null } {
  return page > MAX_PAGES
    ? {
        allowed: false,
        message: `Search shows up to ${MAX_PAGES} pages. Narrow the search instead.`,
      }
    : { allowed: true, message: null }
}

/** Drop the least selective term, and say so. */
export function simplifyQuery(
  terms: readonly { readonly text: string; readonly matches: number }[],
): { terms: string[]; simplified: boolean } {
  if (terms.length < 2) return { terms: terms.map((t) => t.text), simplified: false }
  const dropped = [...terms].sort((a, b) => b.matches - a.matches)[0]
  return { terms: terms.filter((t) => t !== dropped).map((t) => t.text), simplified: true }
}

/** A slow query log line has a duration and a kind, never the query text. */
export function slowQueryLog(kind: SearchKind, ms: number): { kind: SearchKind; ms: number } {
  return { kind, ms }
}

/* ---------------------------------------------------------------- REL-908 */

export const TIMEOUT_GRACE_MS = 200
export const MAX_AUTO_RETRIES = 1

export type SearchOutcome<T> =
  | { readonly state: 'ok'; readonly results: readonly T[] }
  | { readonly state: 'unavailable'; readonly message: string }

/** Empty and broken are different: a failure is never an empty list. */
export function searchOutcome<T>(
  run: { ok: true; results: readonly T[] } | { ok: false },
): SearchOutcome<T> {
  return run.ok
    ? { state: 'ok', results: run.results }
    : {
        state: 'unavailable',
        message: 'Search is unavailable right now. You can still open items directly.',
      }
}

export function timedOut(elapsedMs: number): boolean {
  return elapsedMs > SEARCH_BUDGET_MS + TIMEOUT_GRACE_MS
}

export function mayRetry(autoRetriesSoFar: number): boolean {
  return autoRetriesSoFar < MAX_AUTO_RETRIES
}

/** Features search never blocks. */
export const NEVER_BLOCKED_BY_SEARCH = [
  'study-session',
  'submission',
  'grade',
  'direct-navigation',
] as const
