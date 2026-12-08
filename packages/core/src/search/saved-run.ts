/**
 * Running a saved search (spec 09 doc 40, COL-435), and the cap that stops it being run without end.
 *
 * A saved search is a question, not an answer: it stores the query, the filters and the sort, and
 * never the results (rule 1). Running it always runs as the person running it (rule 2), so a search
 * shared with the workspace gives every member the same query and each member their own permitted
 * rows (rule 3).
 *
 * The one piece of stored state that can go stale is a filter that names a person. A member who
 * leaves makes that value meaningless, and a search that refused to run because of it would be a
 * search a person cannot fix from the panel that runs it. So the value is dropped, the search keeps
 * running, and the caller is told which value was dropped (rule 4).
 *
 * The cap is a run cap, not a storage one. The route this feeds had no cap of any kind, so an
 * authenticated member could re-run a saved search as often as they liked; the number is resolved
 * per workspace from the plan's own limit table (`saved_search_runs_monthly`) on the same
 * calendar-month window the usage screen shows, exactly as the automation run quota is. Two
 * properties matter as much as the number: a cap that cannot be read refuses the run rather than
 * reading as unlimited, and a refused run does not move the counter it was refused by.
 */
export const MEMBER_FILTER_KEYS = ['member', 'owner', 'author'] as const

export type SearchSort = 'relevance' | 'newest' | 'oldest'

export const SEARCH_SORTS: readonly SearchSort[] = ['relevance', 'newest', 'oldest']

/** An unknown stored sort reads as relevance, so an old row still runs. */
export function sortOrRelevance(value: unknown): SearchSort {
  return typeof value === 'string' && (SEARCH_SORTS as readonly string[]).includes(value)
    ? (value as SearchSort)
    : 'relevance'
}

export interface SavedSearchFilter {
  key: string
  value: string
}

export interface SavedSearchDefinition {
  query: string
  filters?: readonly SavedSearchFilter[]
  sort?: string
}

export function isMemberFilter(key: string): boolean {
  return (MEMBER_FILTER_KEYS as readonly string[]).includes(key)
}

export interface SavedSearchRun {
  query: string
  /** The filters that still mean something, in their stored order. */
  filters: SavedSearchFilter[]
  sort: SearchSort
  /** The filter values that named someone who is no longer a member (rule 4). */
  dropped: SavedSearchFilter[]
  /** Set only when something was dropped, so a caller can say why the result set is wider. */
  droppedMessageKey: string | null
  /** Always the runner: a saved search never runs with its creator's permissions (rule 2). */
  runsAs: 'runner'
  /** The address that re-runs the surviving query, which is also what a share sends (rule 3). */
  link: string
}

/**
 * Turn a stored saved search into something to run, given who is still a member.
 *
 * `currentMemberIds` is the evidence, not the rule: the caller reads the workspace's members and
 * passes their ids. Anything the caller cannot vouch for is treated as gone, which drops the value
 * and keeps the search running - the safe direction, because a stale value would otherwise filter
 * everything out and look like an empty library.
 */
export function planSavedSearchRun(
  definition: SavedSearchDefinition,
  currentMemberIds: readonly string[],
): SavedSearchRun {
  const members = new Set(currentMemberIds)
  const filters: SavedSearchFilter[] = []
  const dropped: SavedSearchFilter[] = []
  for (const filter of definition.filters ?? []) {
    if (isMemberFilter(filter.key) && !members.has(filter.value)) dropped.push(filter)
    else filters.push(filter)
  }
  return {
    query: definition.query,
    filters,
    sort: sortOrRelevance(definition.sort),
    dropped,
    droppedMessageKey: dropped.length > 0 ? 'collab.search.saved.filter.dropped' : null,
    runsAs: 'runner',
    link: runLink(definition.query, filters),
  }
}

/** `/search?q=...&filter=key:value` for the filters that survived; no results, ever. */
export function runLink(query: string, filters: readonly SavedSearchFilter[]): string {
  const params = new URLSearchParams()
  params.set('q', query)
  for (const filter of filters) params.append('filter', `${filter.key}:${filter.value}`)
  return `/search?${params.toString()}`
}

/** What the plan says about saved-search runs this period. `limit: null` means uncapped. */
export interface SavedSearchRunQuota {
  limit: number | null
  /** The limit table could not be read, or the value was not a number. */
  unreadable: boolean
  used: number
}

export type SavedSearchRunRefusal = 'ok' | 'over-cap' | 'unreadable'

export interface SavedSearchRunDecision {
  allowed: boolean
  reason: SavedSearchRunRefusal
  /** Set when the run is refused, so the panel says why rather than failing generically. */
  messageKey: string | null
  /**
   * Whether this run moves the counter. A refused run must not: a cap that counts the attempt it
   * refused is a cap that punishes the person for reaching it.
   */
  counts: boolean
  /** Runs left this period, or null when the plan sets no cap. */
  remaining: number | null
}

export function decideSavedSearchRun(quota: SavedSearchRunQuota): SavedSearchRunDecision {
  if (quota.unreadable) {
    return {
      allowed: false,
      reason: 'unreadable',
      messageKey: 'collab.search.saved.runsUnreadable',
      counts: false,
      remaining: null,
    }
  }
  if (quota.limit === null) {
    return { allowed: true, reason: 'ok', messageKey: null, counts: false, remaining: null }
  }
  const used = Math.max(0, quota.used)
  const remaining = Math.max(0, quota.limit - used)
  if (remaining === 0) {
    return {
      allowed: false,
      reason: 'over-cap',
      messageKey: 'collab.search.saved.runsCap',
      counts: false,
      remaining: 0,
    }
  }
  return { allowed: true, reason: 'ok', messageKey: null, counts: true, remaining: remaining - 1 }
}
