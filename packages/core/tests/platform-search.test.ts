import { describe, expect, it } from 'vitest'
import {
  FUTURE_INDEX_FIELDS,
  INDEX_ENTRY_FIELDS,
  OS_SEARCH_SURFACES,
  SEARCH_DEBOUNCE_MS,
  SEARCH_FIRST_RESULT_MS,
  corruptionRecovery,
  evictionDegradation,
  futureIndexIncludesBodies,
  inAppSearchWorksDuringRebuild,
  lockedPreview,
  optOutScopes,
  optedOutFindableBy,
  osIndexingEnabled,
  outranksExactTitle,
  rankingUsesEngagementTracking,
  uninstallRemovesIndex,
  upgradeNeedsIndexCleanup,
} from '../src/platform-search'

describe('v1 scope', () => {
  it('indexes nothing into OS search on any platform (PLAT-310..313)', () => {
    expect(OS_SEARCH_SURFACES).toHaveLength(4)
    for (const surface of OS_SEARCH_SURFACES) {
      expect(osIndexingEnabled(surface)).toBe(false)
    }
  })

  it('needs no cleanup when upgrading from a version that never indexed (PLAT-310 rule 4)', () => {
    expect(upgradeNeedsIndexCleanup(false)).toBe(false)
    expect(upgradeNeedsIndexCleanup(true)).toBe(true)
  })

  it('minimizes any future index to titles and due dates (PLAT-310 rule 3)', () => {
    expect(FUTURE_INDEX_FIELDS).toEqual(['title', 'due-date'])
    expect(futureIndexIncludesBodies()).toBe(false)
  })
})

describe('index health and privacy', () => {
  it('rebuilds corruption in the background with in-app search intact (PLAT-626)', () => {
    expect(corruptionRecovery()).toBe('background-rebuild')
    expect(inAppSearchWorksDuringRebuild()).toBe(true)
  })

  it('keeps index entries minimal and removes them on uninstall (PLAT-627)', () => {
    expect(INDEX_ENTRY_FIELDS).toEqual(['title', 'snippet-bounds', 'deep-link'])
    expect(uninstallRemovesIndex()).toBe(true)
  })

  it('hides snippets while locked and follows the title privacy setting (PLAT-628)', () => {
    expect(lockedPreview(false)).toEqual({ snippet: 'hidden', title: 'visible' })
    expect(lockedPreview(true)).toEqual({ snippet: 'hidden', title: 'hidden' })
  })

  it('degrades eviction to title-only, never broken (PLAT-629 rule 2)', () => {
    expect(evictionDegradation()).toBe('title-only')
  })
})

describe('ranking, opt-out and performance', () => {
  it('ranks exact titles first without engagement tracking (PLAT-630)', () => {
    expect(outranksExactTitle()).toBe('exact-title')
    expect(rankingUsesEngagementTracking()).toBe(false)
  })

  it('opts items out of both indexes (PLAT-632)', () => {
    expect(optOutScopes()).toEqual(['os', 'in-app'])
    expect(optedOutFindableBy()).toBe('navigation-only')
  })

  it('bounds search latency (PLAT-633)', () => {
    expect(SEARCH_FIRST_RESULT_MS).toBe(150)
    expect(SEARCH_DEBOUNCE_MS).toBe(150)
  })
})
