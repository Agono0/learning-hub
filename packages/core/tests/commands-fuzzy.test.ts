import { describe, expect, it } from 'vitest'
import {
  foldCommandText,
  fuzzyMatch,
  fuzzyRank,
  highlightSegments,
  isWordStart,
} from '../src/commands/fuzzy'

describe('foldCommandText', () => {
  it('lowercases and strips diacritics', () => {
    expect(foldCommandText('Café Ünï')).toBe('cafe uni')
  })
})

describe('isWordStart', () => {
  it('detects separators and camel humps', () => {
    expect(isWordStart('new-note', 4)).toBe(true)
    expect(isWordStart('newNote', 3)).toBe(true)
    expect(isWordStart('newnote', 3)).toBe(false)
    expect(isWordStart('abc', 0)).toBe(true)
  })
})

describe('fuzzyMatch', () => {
  it('returns null for non-subsequences', () => {
    expect(fuzzyMatch('xyz', 'daily note')).toBeNull()
    expect(fuzzyMatch('ba', 'ab')).toBeNull()
  })
  it('matches everything for an empty query', () => {
    expect(fuzzyMatch('  ', 'anything')).toEqual({ score: 0, indices: [] })
  })
  it('prefers word starts over scattered letters', () => {
    const m = fuzzyMatch('dn', 'Daily Note')!
    expect(m.indices).toEqual([0, 6])
  })
  it('ranks exact > prefix > scattered', () => {
    const exact = fuzzyMatch('note', 'note')!.score
    const prefix = fuzzyMatch('note', 'notebook')!.score
    const scattered = fuzzyMatch('note', 'no tree')!.score
    expect(exact).toBeGreaterThan(prefix)
    expect(prefix).toBeGreaterThan(scattered)
  })
  it('rewards consecutive runs', () => {
    expect(fuzzyMatch('abc', 'abcxx')!.score).toBeGreaterThan(fuzzyMatch('abc', 'axbxc')!.score)
  })
  it('is diacritic and case insensitive', () => {
    expect(fuzzyMatch('CAFE', 'café')).not.toBeNull()
  })
  it('rejects a query longer than the target', () => {
    expect(fuzzyMatch('abcd', 'abc')).toBeNull()
  })
})

describe('highlightSegments', () => {
  it('splits into matched and plain runs', () => {
    expect(highlightSegments('Daily', [0, 1])).toEqual([
      { text: 'Da', match: true },
      { text: 'ily', match: false },
    ])
  })
  it('handles no indices and empty text', () => {
    expect(highlightSegments('abc', [])).toEqual([{ text: 'abc', match: false }])
    expect(highlightSegments('', [])).toEqual([])
  })
  it('starts plain when the first char is unmatched', () => {
    expect(highlightSegments('abc', [2])).toEqual([
      { text: 'ab', match: false },
      { text: 'c', match: true },
    ])
  })
})

describe('fuzzyRank', () => {
  const items = [
    { t: 'Open graph', a: 'network' },
    { t: 'Open daily note', a: 'journal' },
    { t: 'Delete note', a: 'remove' },
  ]
  it('orders by score and keeps stable ties', () => {
    const r = fuzzyRank('note', items, (i) => [i.t, i.a])
    expect(r.map((x) => x.item.t)).toEqual(['Delete note', 'Open daily note'])
  })
  it('matches on aliases with a small penalty', () => {
    const r = fuzzyRank('journal', items, (i) => [i.t, i.a])
    expect(r[0]!.item.t).toBe('Open daily note')
    expect(r[0]!.field).toBe(1)
  })
  it('returns everything for an empty query in input order', () => {
    expect(fuzzyRank('', items, (i) => [i.t]).map((x) => x.item.t)).toEqual(items.map((i) => i.t))
  })
})
