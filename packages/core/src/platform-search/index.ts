/**
 * @file index.ts
 * @description Platform search integration rules (spec 25, PLAT-310..313, PLAT-626..633).
 *
 * Pure, no I/O. v1 indexes nothing into OS search: the data review is not done, and
 * indexing stays off until it is (PLAT-310 rule 1 scope rule, mirrored per platform).
 */

/** System search surfaces per platform (PLAT-310..313). */
export const OS_SEARCH_SURFACES = [
  'ios-spotlight',
  'macos-spotlight',
  'windows-search',
  'android-app-search',
] as const
export type OsSearchSurface = (typeof OS_SEARCH_SURFACES)[number]

/** v1: no OS indexing on any platform (scope rule). */
export function osIndexingEnabled(_surface: OsSearchSurface): false {
  return false
}

/** A version that never indexed needs no cleanup migration on upgrade (PLAT-310 rule 4). */
export function upgradeNeedsIndexCleanup(previouslyIndexed: boolean): boolean {
  return previouslyIndexed
}

/** Future indexing minimization: titles and due dates only, never bodies (PLAT-310 rule 3). */
export const FUTURE_INDEX_FIELDS = ['title', 'due-date'] as const

export function futureIndexIncludesBodies(): false {
  return false
}

/** Index corruption triggers a background rebuild; in-app search keeps working (PLAT-626). */
export type CorruptionRecovery = 'background-rebuild'

export function corruptionRecovery(): CorruptionRecovery {
  return 'background-rebuild'
}

export function inAppSearchWorksDuringRebuild(): true {
  return true
}

/** Index entries carry the minimum needed for a result (PLAT-627 rule 3). */
export const INDEX_ENTRY_FIELDS = ['title', 'snippet-bounds', 'deep-link'] as const

/** Uninstall removes all index contributions (PLAT-627 rule 4). */
export function uninstallRemovesIndex(): true {
  return true
}

/** Locked-app behavior: previews hide snippets; titles follow the privacy setting (PLAT-628 rule 2). */
export interface LockedPreview {
  snippet: 'hidden'
  title: 'visible' | 'hidden'
}

export function lockedPreview(privacyHidesTitles: boolean): LockedPreview {
  return { snippet: 'hidden', title: privacyHidesTitles ? 'hidden' : 'visible' }
}

/** Index eviction degrades search to title-only, never to broken (PLAT-629 rule 2). */
export function evictionDegradation(): 'title-only' {
  return 'title-only'
}

/** Ranking: exact title matches always outrank fuzzy body matches; no engagement tracking (PLAT-630). */
export function outranksExactTitle(): 'exact-title' {
  return 'exact-title'
}

export function rankingUsesEngagementTracking(): false {
  return false
}

/** Items can opt out of OS and in-app indexing; findable by navigation only (PLAT-632). */
export function optOutScopes(): readonly ['os', 'in-app'] {
  return ['os', 'in-app']
}

export function optedOutFindableBy(): 'navigation-only' {
  return 'navigation-only'
}

/** Performance bounds: first results within 150 ms, typing debounced at 150 ms (PLAT-633). */
export const SEARCH_FIRST_RESULT_MS = 150
export const SEARCH_DEBOUNCE_MS = 150
