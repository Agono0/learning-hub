/**
 * Running a saved search (spec 09 doc 40, COL-435).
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
 * The ceiling is ours, not a product rule we were given: 50 saved searches per member per workspace
 * (rule 5). It is a guard against a list nobody can use, so it refuses the 51st and says the number.
 */
export const MAX_SAVED_SEARCHES_PER_MEMBER = 50

/** The filter keys whose value is a person. Only these are checked against the member list. */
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
 * and keeps the search running — the safe direction, because a stale value would otherwise filter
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

/** `/search?q=…&filter=key:value` for the filters that survived; no results, ever. */
export function runLink(query: string, filters: readonly SavedSearchFilter[]): string {
  const params = new URLSearchParams()
  params.set('q', query)
  for (const filter of filters) params.append('filter', `${filter.key}:${filter.value}`)
  return `/search?${params.toString()}`
}

export interface SavedSearchQuota {
  allowed: boolean
  /** How many more this member may save before the ceiling. */
  remaining: number
  limit: number
  /** Set when the save is refused, so the panel can say the number rather than a generic error. */
  messageKey: string | null
}

/** Whether one more saved search fits (rule 5). Counts live rows, so a deleted name is free. */
export function savedSearchQuota(
  liveCount: number,
  limit: number = MAX_SAVED_SEARCHES_PER_MEMBER,
): SavedSearchQuota {
  const remaining = Math.max(0, limit - Math.max(0, liveCount))
  return {
    allowed: remaining > 0,
    remaining,
    limit,
    messageKey: remaining > 0 ? null : 'collab.search.saved.cap',
  }
}
