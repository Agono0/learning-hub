/**
 * Search scopes (QRY-006).
 *
 * One search used to cover every kind at once, eight per kind, cut at 24, so
 * the fourth kind onward was unreachable. A scope is a named group of kinds;
 * choosing one asks the server for that scope only, 25 hits a page, and the
 * per-kind cap applies only in `All`.
 *
 * The mapping lives here, in core, because the page, the command palette and
 * the native app all have to agree on what `Notes` means. `scope_mapping_covers_all_18_kinds`
 * pins the table to the 18 kinds the database knows.
 */

/** Every kind the search knows. Order is the engine's kind order. */
export const SEARCH_KINDS = [
  'note',
  'card',
  'lesson',
  'highlight',
  'idea',
  'journal',
  'quote',
  'source',
  'project',
  'mindmap',
  'canvas',
  'palace',
  'goal',
  'habit',
  'capture',
  'sq3r',
  'chat',
] as const

export type SearchKind = (typeof SEARCH_KINDS)[number]

/**
 * Task hits are not a database kind: the route adds them in front of the
 * knowledge hits, at most eight, so they only appear in `All`.
 */
export const TASK_KIND = 'task'

/** Every label the selector and the chips can show: the 17 kinds plus task. */
export const ALL_KINDS = [...SEARCH_KINDS, TASK_KIND] as const

/** The scopes the selector offers. */
export const SEARCH_SCOPES = ['all', 'captures', 'notes', 'reading', 'cards'] as const

export type SearchScope = (typeof SEARCH_SCOPES)[number]

/** Which kinds each scope covers. `All` covers everything. */
export const SCOPE_KINDS: Record<SearchScope, readonly SearchKind[]> = {
  all: SEARCH_KINDS,
  captures: ['capture', 'highlight', 'quote', 'idea'],
  notes: ['note', 'journal', 'sq3r', 'chat', 'goal', 'habit'],
  reading: ['source', 'lesson'],
  // A task is not a card: it has no review schedule and no deck.
  cards: ['card'],
}

/**
 * The four named scopes, in the order the `/search` overview lists them (QRY-006 rule 5). `all` is
 * not one of them: it is every kind, not a group of them.
 */
export const SEARCH_GROUPS = ['captures', 'notes', 'reading', 'cards'] as const

/**
 * The kinds no named scope covers. `project`, `mindmap`, `canvas` and `palace` are real search
 * targets - the index keeps a table for each - and belong to none of the four groups, so the `All`
 * overview renders them in a trailing section of their own instead of dropping them (#5074).
 *
 * Derived from the table rather than listed by hand, so a kind added to `SEARCH_KINDS` tomorrow is
 * reachable on `/search` the day it lands instead of disappearing until someone notices.
 */
export const UNGROUPED_KINDS: readonly SearchKind[] = SEARCH_KINDS.filter(
  (kind) => !SEARCH_GROUPS.some((group) => SCOPE_KINDS[group].includes(kind)),
)

/** Hits a scoped search returns per page. */
export const SCOPE_PAGE_SIZE = 25

/** A scope's count stops here and shows '100+'. */
export const SCOPE_COUNT_CAP = 100

/** The kinds a scope asks the server for. */
export function kindsForScope(scope: SearchScope): readonly SearchKind[] {
  return SCOPE_KINDS[scope] ?? SEARCH_KINDS
}

/** True when a scope shows task hits (only `All` does). */
export function scopeIncludesTasks(scope: SearchScope): boolean {
  return scope === 'all'
}

/** True when the scope covers the kind. */
export function scopeHasKind(scope: SearchScope, kind: string): boolean {
  return kindsForScope(scope).includes(kind as SearchKind)
}

/**
 * The scope a surface opens with: the area the user came from, and `All` from
 * the palette. An unknown area is `All` rather than a guess.
 */
export function defaultScopeForArea(area: string | null | undefined): SearchScope {
  switch ((area ?? '').toLowerCase()) {
    case 'notes':
    case 'note':
    case 'journal':
      return 'notes'
    case 'reading':
    case 'reader':
    case 'source':
    case 'lesson':
      return 'reading'
    case 'capture':
    case 'captures':
    case 'highlights':
      return 'captures'
    case 'cards':
    case 'deck':
    case 'review':
      return 'cards'
    default:
      return 'all'
  }
}

/** A count as the selector shows it, capped at '100+'. */
export function countLabel(count: number, cap: number = SCOPE_COUNT_CAP): string {
  if (!Number.isFinite(count) || count <= 0) return '0'
  return count >= cap ? `${cap}+` : String(count)
}

/** True when a group is long enough to offer 'See all N in <scope>'. */
export function shouldOfferSeeAll(count: number, perKindCap = 8): boolean {
  return count > perKindCap
}

/** The 'See all' label for a group. */
export function seeAllLabel(scope: Exclude<SearchScope, 'all'>, count: number): string {
  const name = scope.charAt(0).toUpperCase() + scope.slice(1)
  return `See all ${count} in ${name}`
}

/** Offset for the next page, or null when the page was the last one. */
export function nextOffset(
  offset: number,
  returned: number,
  pageSize: number = SCOPE_PAGE_SIZE,
): number | null {
  return returned >= pageSize ? offset + returned : null
}
