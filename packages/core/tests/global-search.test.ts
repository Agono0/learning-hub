import { describe, expect, it } from 'vitest'
import {
  ALL_KINDS,
  SCOPE_COUNT_CAP,
  SCOPE_KINDS,
  SCOPE_PAGE_SIZE,
  SEARCH_KINDS,
  SEARCH_SCOPES,
  TASK_KIND,
  countLabel,
  defaultScopeForArea,
  kindsForScope,
  nextOffset,
  scopeHasKind,
  scopeIncludesTasks,
  seeAllLabel,
  shouldOfferSeeAll,
} from '../src/capture/global-search'

describe('QRY-006 scopes', () => {
  it('puts every database kind in exactly one named scope', () => {
    // `all` is SEARCH_KINDS by definition, so a union that includes it proves nothing: a kind in
    // no named scope still lands in `covered`. The named scopes are what the /search overview
    // groups by, so a kind missing from all of them renders in no section there, and no other
    // scope asks the server for it either (#5074).
    const named = SEARCH_SCOPES.filter((scope) => scope !== 'all')
    const ungrouped = SEARCH_KINDS.filter(
      (kind) => !named.some((scope) => scopeHasKind(scope, kind)),
    )
    expect(ungrouped).toEqual([])
    const twice = SEARCH_KINDS.filter(
      (kind) => named.filter((scope) => scopeHasKind(scope, kind)).length > 1,
    )
    expect(twice).toEqual([])
    expect(SEARCH_KINDS).toHaveLength(17)
    expect(ALL_KINDS).toHaveLength(18)
    // A task is never one of a scope's kinds: only All shows tasks, through the route.
    expect(named.some((scope) => scopeHasKind(scope, TASK_KIND))).toBe(false)
  })

  it('keeps a task out of every scope except All', () => {
    expect(scopeIncludesTasks('all')).toBe(true)
    expect(scopeIncludesTasks('cards')).toBe(false)
    expect(scopeHasKind('cards', 'card')).toBe(true)
    expect(scopeHasKind('cards', 'task')).toBe(false)
    expect(kindsForScope('all')).toHaveLength(17)
  })

  it('puts each kind in the scope the entry names', () => {
    expect(kindsForScope('captures')).toEqual(['capture', 'highlight', 'quote', 'idea'])
    expect(kindsForScope('reading')).toEqual(['source', 'lesson'])
    expect(kindsForScope('notes')).toContain('journal')
    expect(kindsForScope('notes')).not.toContain('source')
  })

  it('opens on the scope of the area the user came from, and All otherwise', () => {
    expect(defaultScopeForArea('notes')).toBe('notes')
    expect(defaultScopeForArea('reading')).toBe('reading')
    expect(defaultScopeForArea('captures')).toBe('captures')
    expect(defaultScopeForArea('cards')).toBe('cards')
    expect(defaultScopeForArea(null)).toBe('all')
    expect(defaultScopeForArea('palette')).toBe('all')
  })

  it('caps a count at 100+ and pages at 25', () => {
    expect(SCOPE_PAGE_SIZE).toBe(25)
    expect(countLabel(0)).toBe('0')
    expect(countLabel(7)).toBe('7')
    expect(countLabel(SCOPE_COUNT_CAP)).toBe('100+')
    expect(countLabel(4096)).toBe('100+')
    expect(nextOffset(0, 25)).toBe(25)
    expect(nextOffset(50, 3)).toBeNull()
  })

  it('offers See all only past the per-kind cap, and names the scope', () => {
    expect(shouldOfferSeeAll(9)).toBe(true)
    expect(shouldOfferSeeAll(8)).toBe(false)
    expect(seeAllLabel('notes', 40)).toBe('See all 40 in Notes')
  })
})
