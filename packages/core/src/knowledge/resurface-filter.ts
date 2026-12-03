/**
 * What may resurface (spec 05.42 KNW-552): the filters that run before the picks.
 *
 * The defaults are the ones that keep the daily list useful: daily notes stay out, notes whose
 * status is done stay out, and everything else is allowed. A person can then include or exclude
 * spaces and tags. A filter never widens what the person can read: the caller only ever passes
 * candidates it already read for that person.
 *
 * Pure: candidates in, allowed candidates out.
 */
import { tagNameKey } from '../pages/tag-names'

/** The property that carries a note's status; the filter only reads it. */
export const RESURFACE_STATUS_KEY = 'status'
/** Statuses that keep a note out unless the person opts in (KNW-552 rule 4). */
export const RESURFACE_DONE_STATUSES = ['done', 'completed', 'finished'] as const

export interface ResurfaceFilters {
  /** Space ids to include; null means every space. */
  includeSpaces: string[] | null
  /** Space ids to leave out, applied after the include list. */
  excludeSpaces: string[]
  /** Tag keys to include; null means every tag. */
  includeTags: string[] | null
  /** Tag keys to leave out. */
  excludeTags: string[]
  /** Daily notes are out by default (KNW-552 rule 3). */
  includeDailyNotes: boolean
  /** Notes marked done are out by default. */
  includeDoneNotes: boolean
}

export const DEFAULT_RESURFACE_FILTERS: ResurfaceFilters = {
  includeSpaces: null,
  excludeSpaces: [],
  includeTags: null,
  excludeTags: [],
  includeDailyNotes: false,
  includeDoneNotes: false,
}

/** What the filter needs to know about one candidate. */
export interface ResurfaceFilterContext {
  spaceId: string | null
  tags: readonly string[]
  daily: boolean
  status: string | null
}

export type ResurfaceFilterProblem = 'not-object' | 'bad-list' | 'bad-flag'

export type ResurfaceFilterVerdict =
  { ok: true; filters: ResurfaceFilters } | { ok: false; problems: ResurfaceFilterProblem[] }

function isStringList(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string')
}

/** A stored or sent filter set: missing fields take the default, a wrong type is refused. */
export function checkResurfaceFilters(raw: unknown): ResurfaceFilterVerdict {
  if (typeof raw !== 'object' || raw === null) return { ok: false, problems: ['not-object'] }
  const input = raw as Record<string, unknown>
  const problems: ResurfaceFilterProblem[] = []
  for (const key of ['excludeSpaces', 'excludeTags'] as const)
    if (input[key] !== undefined && !isStringList(input[key])) problems.push('bad-list')
  for (const key of ['includeSpaces', 'includeTags'] as const)
    if (input[key] !== undefined && input[key] !== null && !isStringList(input[key]))
      problems.push('bad-list')
  for (const key of ['includeDailyNotes', 'includeDoneNotes'] as const)
    if (input[key] !== undefined && typeof input[key] !== 'boolean') problems.push('bad-flag')
  if (problems.length > 0) return { ok: false, problems: [...new Set(problems)] }
  return {
    ok: true,
    filters: {
      includeSpaces:
        input.includeSpaces === undefined
          ? DEFAULT_RESURFACE_FILTERS.includeSpaces
          : (input.includeSpaces as string[] | null),
      excludeSpaces: (input.excludeSpaces as string[] | undefined) ?? [],
      includeTags:
        input.includeTags === undefined
          ? DEFAULT_RESURFACE_FILTERS.includeTags
          : (input.includeTags as string[] | null),
      excludeTags: (input.excludeTags as string[] | undefined) ?? [],
      includeDailyNotes:
        typeof input.includeDailyNotes === 'boolean'
          ? input.includeDailyNotes
          : DEFAULT_RESURFACE_FILTERS.includeDailyNotes,
      includeDoneNotes:
        typeof input.includeDoneNotes === 'boolean'
          ? input.includeDoneNotes
          : DEFAULT_RESURFACE_FILTERS.includeDoneNotes,
    },
  }
}

/** Stored filters: junk reads as the defaults, so a bad value never hides the feature. */
export function parseStoredResurfaceFilters(raw: string | null | undefined): ResurfaceFilters {
  if (!raw) return { ...DEFAULT_RESURFACE_FILTERS }
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return { ...DEFAULT_RESURFACE_FILTERS }
  }
  const verdict = checkResurfaceFilters(parsed)
  return verdict.ok ? verdict.filters : { ...DEFAULT_RESURFACE_FILTERS }
}

/** A status that means the note is finished. */
export function isDoneStatus(status: string | null | undefined): boolean {
  if (!status) return false
  const key = status.trim().toLocaleLowerCase('en')
  return (RESURFACE_DONE_STATUSES as readonly string[]).includes(key)
}

export type ResurfaceFilterReason = 'space' | 'tag' | 'daily' | 'done'

/** Whether one candidate passes, and which filter kept it out when it does not. */
export function resurfaceFilterReason(
  context: ResurfaceFilterContext,
  filters: ResurfaceFilters = DEFAULT_RESURFACE_FILTERS,
): ResurfaceFilterReason | null {
  if (context.daily && !filters.includeDailyNotes) return 'daily'
  if (isDoneStatus(context.status) && !filters.includeDoneNotes) return 'done'
  if (context.spaceId && filters.excludeSpaces.includes(context.spaceId)) return 'space'
  if (filters.includeSpaces !== null) {
    const included = context.spaceId !== null && filters.includeSpaces.includes(context.spaceId)
    if (!included) return 'space'
  }
  const keys = context.tags.map(tagNameKey)
  const excludeTags = filters.excludeTags
  const includeTags = filters.includeTags
  if (keys.some((key) => excludeTags.includes(key))) return 'tag'
  if (includeTags !== null && !keys.some((key) => includeTags.includes(key))) return 'tag'
  return null
}

/** The message key the card shows when the filters leave nothing (KNW-552 rule 6). */
export const RESURFACE_EMPTY_POOL_MESSAGE = 'resurface.emptyPool'

/** Apply the filters in order, before any pick is made (KNW-552 rule 5). */
export function filterResurfaceCandidates<T extends { filterContext: ResurfaceFilterContext }>(
  candidates: readonly T[],
  filters: ResurfaceFilters = DEFAULT_RESURFACE_FILTERS,
): T[] {
  return candidates.filter(
    (candidate) => resurfaceFilterReason(candidate.filterContext, filters) === null,
  )
}
