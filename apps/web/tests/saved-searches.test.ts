import { describe, expect, it } from 'vitest'
import {
  MAX_SAVED_SEARCHES,
  addSavedSearch,
  isQuerySaved,
  parseSavedSearches,
  removeSavedSearch,
  savedSearchesKey,
} from '../src/lib/saved-searches'

describe('saved searches', () => {
  it('keys the list by workspace', () => {
    expect(savedSearchesKey('W1')).toBe('notes-saved-searches:W1')
  })
  it('reads bad storage as an empty list', () => {
    expect(parseSavedSearches(null)).toEqual([])
    expect(parseSavedSearches('not json')).toEqual([])
    expect(parseSavedSearches('{"a":1}')).toEqual([])
    expect(parseSavedSearches('[1,null,{"name":"x"},{"name":"","query":"q"}]')).toEqual([])
  })
  it('keeps clean entries and drops the rest', () => {
    const raw = JSON.stringify([{ name: 'Open', query: '[status:open]' }, 5, { name: 'a' }])
    expect(parseSavedSearches(raw)).toEqual([{ name: 'Open', query: '[status:open]' }])
  })
  it('adds newest first and replaces a search with the same name', () => {
    let list = addSavedSearch([], 'Open', '[status:open]')
    list = addSavedSearch(list, 'Alpha', '#project/alpha')
    expect(list.map((s) => s.name)).toEqual(['Alpha', 'Open'])
    list = addSavedSearch(list, 'open', '[status:done]')
    expect(list).toEqual([
      { name: 'open', query: '[status:done]' },
      { name: 'Alpha', query: '#project/alpha' },
    ])
  })
  it('falls back to the query as a name and ignores a blank query', () => {
    expect(addSavedSearch([], '  ', '#a')).toEqual([{ name: '#a', query: '#a' }])
    expect(addSavedSearch([], 'x', '   ')).toEqual([])
  })
  it('caps the list', () => {
    let list = addSavedSearch([], 's0', 'q0')
    for (let i = 1; i < MAX_SAVED_SEARCHES + 5; i++) list = addSavedSearch(list, `s${i}`, `q${i}`)
    expect(list).toHaveLength(MAX_SAVED_SEARCHES)
    expect(list[0].name).toBe(`s${MAX_SAVED_SEARCHES + 4}`)
  })
  it('removes by name without case and reports saved queries', () => {
    const list = addSavedSearch([], 'Open', '[status:open]')
    expect(isQuerySaved(list, '  [status:open] ')).toBe(true)
    expect(isQuerySaved(list, '#x')).toBe(false)
    expect(removeSavedSearch(list, 'OPEN')).toEqual([])
  })
})
