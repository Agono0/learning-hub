/** @file packages/core/tests/search.test.ts — search over what is on the device (OFS-003). */
import { describe, expect, it } from 'vitest'
import { normalizeForSearch } from '../src/i18n/normalize'
import {
  INDEX_SIZE_CAP,
  canIndex,
  indexStateLabel,
  matchesTerms,
  needsRebuild,
  queryTerms,
} from '../src/offlineuse/search'

describe('indexStateLabel', () => {
  it('says the index is ready and when it was built', () => {
    expect(indexStateLabel('ready', 1000)).toEqual({
      key: 'a16.offline.index.ready',
      params: { builtAt: 1000 },
    })
  })

  it('says when there is no index or it is out of date', () => {
    expect(indexStateLabel('missing', null).key).toBe('a16.offline.index.missing')
    expect(indexStateLabel('stale', 500).key).toBe('a16.offline.index.stale')
    expect(indexStateLabel('building', null).key).toBe('a16.offline.index.building')
  })
})

describe('needsRebuild', () => {
  it('offers a rebuild only when the index is missing or stale', () => {
    expect(needsRebuild('stale')).toBe(true)
    expect(needsRebuild('missing')).toBe(true)
    expect(needsRebuild('ready')).toBe(false)
    expect(needsRebuild('building')).toBe(false)
  })
})

describe('canIndex', () => {
  it('stops at the cap', () => {
    expect(canIndex(INDEX_SIZE_CAP - 1)).toBe(true)
    expect(canIndex(INDEX_SIZE_CAP)).toBe(false)
    expect(canIndex(0, INDEX_SIZE_CAP + 1)).toBe(false)
  })
})

describe('queryTerms and matchesTerms', () => {
  it('drops empty terms so a query of spaces matches nothing', () => {
    expect(queryTerms('   ', normalizeForSearch)).toEqual([])
    expect(matchesTerms('anything', [], normalizeForSearch)).toBe(false)
  })

  it('normalizes Arabic so a search without hamza finds the word with it', () => {
    const terms = queryTerms('احمد', normalizeForSearch)
    expect(terms).toHaveLength(1)
    expect(matchesTerms('أحمد', terms, normalizeForSearch)).toBe(true)
  })

  it('needs every term to appear', () => {
    const terms = queryTerms('cell membrane', normalizeForSearch)
    expect(matchesTerms('the cell membrane is a bilayer', terms, normalizeForSearch)).toBe(true)
    expect(matchesTerms('the cell wall', terms, normalizeForSearch)).toBe(false)
  })
})
