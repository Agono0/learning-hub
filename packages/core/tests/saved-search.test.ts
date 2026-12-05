import { describe, expect, it } from 'vitest'
import {
  MAX_HISTORY,
  MAX_SAVED_SEARCHES,
  addSavedSearch,
  findByQuery,
  parseHistory,
  parseSavedSearches,
  recordSearch,
  removeSavedSearch,
  renameSavedSearch,
  type SavedSearch,
} from '../src/capture/saved-search'

const now = new Date('2026-11-30T09:00:00Z')

function add(list: SavedSearch[], name: string, query: string): SavedSearch[] {
  const r = addSavedSearch(list, { name, query }, now)
  if (!r.ok) throw new Error(r.error)
  return r.list
}

describe('saved searches (QRY-001)', () => {
  it('stores the query only and lists newest first', () => {
    let l = add([], 'Biology', 'tag:biology')
    l = add(l, 'Reading', 'neural')
    expect(l.map((s) => s.name)).toEqual(['Reading', 'Biology'])
    expect(Object.keys(l[0]!).sort()).toEqual(['createdAt', 'id', 'name', 'query'])
    expect(l[0]!.createdAt).toBe('2026-11-30T09:00:00.000Z')
  })

  it('collapses spacing and rejects empty, long and duplicate names', () => {
    const l = add([], '  my   search ', ' a   b ')
    expect(l[0]).toMatchObject({ name: 'my search', query: 'a b' })
    const bad = (name: string, query: string, list = l) => {
      const r = addSavedSearch(list, { name, query }, now)
      return r.ok ? 'ok' : r.error
    }
    expect(bad('  ', 'x')).toBe('empty-name')
    expect(bad('x', '   ')).toBe('empty-query')
    expect(bad('a'.repeat(61), 'x')).toBe('name-too-long')
    expect(bad('a'.repeat(60), 'x')).toBe('ok')
    expect(bad('x', 'q'.repeat(201))).toBe('query-too-long')
    expect(bad('MY SEARCH', 'x')).toBe('duplicate-name')
  })

  it('counts characters, not UTF-16 units, for Arabic and emoji names', () => {
    expect(addSavedSearch([], { name: '😀'.repeat(60), query: 'x' }, now).ok).toBe(true)
    expect(addSavedSearch([], { name: 'ب'.repeat(61), query: 'x' }, now).ok).toBe(false)
  })

  it('stops at the limit', () => {
    let l: SavedSearch[] = []
    for (let i = 0; i < MAX_SAVED_SEARCHES; i++) l = add(l, `s${i}`, `q${i}`)
    const r = addSavedSearch(l, { name: 'one more', query: 'x' }, now)
    expect(r).toEqual({ ok: false, error: 'limit' })
  })

  it('renames, keeping its own name case-changeable, and removes without side effects', () => {
    let l = add([], 'Biology', 'tag:biology')
    l = add(l, 'Reading', 'neural')
    const id = l.find((s) => s.name === 'Biology')!.id
    expect(renameSavedSearch(l, id, 'BIOLOGY').ok).toBe(true)
    expect(renameSavedSearch(l, id, 'reading')).toEqual({ ok: false, error: 'duplicate-name' })
    expect(renameSavedSearch(l, 'nope', 'x')).toEqual({ ok: false, error: 'not-found' })
    expect(removeSavedSearch(l, id).map((s) => s.name)).toEqual(['Reading'])
    expect(removeSavedSearch(l, 'nope')).toHaveLength(2)
  })

  it('ids never repeat after a delete', () => {
    let l = add([], 'a', 'a')
    l = add(l, 'b', 'b')
    l = removeSavedSearch(l, 'ss-1')
    l = add(l, 'c', 'c')
    expect(new Set(l.map((s) => s.id)).size).toBe(l.length)
  })

  it('finds by query ignoring case and spacing', () => {
    const l = add([], 'Bio', 'Tag:Biology  neural')
    expect(findByQuery(l, ' tag:biology neural ')?.name).toBe('Bio')
    expect(findByQuery(l, '')).toBeUndefined()
  })

  it('parses stored data tolerantly', () => {
    const out = parseSavedSearches([
      { id: 'ss-1', name: 'ok', query: 'q', createdAt: 'x' },
      { id: 'ss-2', name: 'OK', query: 'dup' },
      { id: 3, name: 'bad', query: 'q' },
      null,
      { id: 'ss-4', name: '', query: 'q' },
      { id: 'ss-5', name: 'fine', query: 'q' },
    ])
    expect(out.map((s) => s.id)).toEqual(['ss-1', 'ss-5'])
    expect(parseSavedSearches('nope')).toEqual([])
  })
})

describe('search history (QRY-004)', () => {
  it('puts the newest on top and moves a repeat instead of duplicating', () => {
    let h: string[] = []
    h = recordSearch(h, 'a')
    h = recordSearch(h, 'b')
    h = recordSearch(h, 'A')
    expect(h).toEqual(['A', 'b'])
  })

  it('keeps 20, ignores empty and over-long', () => {
    let h: string[] = []
    for (let i = 0; i < 30; i++) h = recordSearch(h, `q${i}`)
    expect(h).toHaveLength(MAX_HISTORY)
    expect(h[0]).toBe('q29')
    expect(recordSearch(h, '   ')).toEqual(h)
    expect(recordSearch(h, 'x'.repeat(201))).toEqual(h)
  })

  it('parses stored history and keeps order', () => {
    expect(parseHistory(['new', 'mid', 1, 'old'])).toEqual(['new', 'mid', 'old'])
    expect(parseHistory({})).toEqual([])
  })
})
