import { describe, expect, it } from 'vitest'
import {
  SWITCH_EMPTY_LIMIT,
  SWITCH_PATH_ELLIPSIS,
  SWITCH_PATH_MAX_PARENTS,
  SWITCH_PREFIX_SCORE,
  SWITCH_SOURCE_BOOST,
  SWITCH_SUBSTRING_SCORE,
  rankSwitch,
  switchPath,
  type SwitchCandidate,
} from '../src/pages/switch-rank'

function page(id: string, title: string, extra: Partial<SwitchCandidate> = {}): SwitchCandidate {
  return { id, title, parentTitles: [], openedAt: 0, canRead: true, ...extra }
}
const none = { tabs: [], favorites: [], recents: [] }

describe('empty query list', () => {
  it('orders tabs, then favorites, then recents and drops duplicates in that order', () => {
    const cs = ['a', 'b', 'c', 'd', 'e'].map((id) => page(id, id))
    const rows = rankSwitch(
      cs,
      { tabs: ['c', 'a'], favorites: ['a', 'b'], recents: ['b', 'd', 'c'] },
      '',
    )
    expect(rows.map((r) => [r.id, r.source])).toEqual([
      ['c', 'tab'],
      ['a', 'tab'],
      ['b', 'favorite'],
      ['d', 'recent'],
    ])
  })

  it('stops exactly at the limit constant', () => {
    const n = SWITCH_EMPTY_LIMIT + 3
    const cs = Array.from({ length: n }, (_, i) => page(`p${i}`, `P${i}`))
    const recents = cs.map((c) => c.id)
    expect(rankSwitch(cs, { ...none, recents }, '   ')).toHaveLength(SWITCH_EMPTY_LIMIT)
    const last = rankSwitch(cs, { ...none, recents }, '').at(-1)
    expect(last?.id).toBe(`p${SWITCH_EMPTY_LIMIT - 1}`)
  })

  it('skips ids it has no readable page for', () => {
    const cs = [page('a', 'A'), page('b', 'B', { canRead: false })]
    expect(rankSwitch(cs, { ...none, recents: ['x', 'b', 'a'] }, '').map((r) => r.id)).toEqual([
      'a',
    ])
  })
})

describe('typed query', () => {
  it('ranks a prefix match over a substring match with the documented scores', () => {
    const cs = [page('s', 'My plan'), page('p', 'Plan B')]
    // The spec fixes these two numbers. Comparing the rows only to the constants would move with
    // them, so the constants themselves are pinned here.
    expect([SWITCH_PREFIX_SCORE, SWITCH_SUBSTRING_SCORE]).toEqual([100, 50])
    const rows = rankSwitch(cs, none, 'plan')
    expect(rows.map((r) => [r.id, r.score])).toEqual([
      ['p', SWITCH_PREFIX_SCORE],
      ['s', SWITCH_SUBSTRING_SCORE],
    ])
  })

  it('boosts a favorite or an open tab once, not per source', () => {
    const cs = [page('a', 'Plan a'), page('b', 'Plan b'), page('c', 'Plan c')]
    const rows = rankSwitch(cs, { tabs: ['b'], favorites: ['b', 'c'], recents: [] }, 'plan')
    const score = Object.fromEntries(rows.map((r) => [r.id, r.score]))
    expect(score.a).toBe(SWITCH_PREFIX_SCORE)
    expect(score.b).toBe(SWITCH_PREFIX_SCORE + SWITCH_SOURCE_BOOST)
    expect(score.c).toBe(SWITCH_PREFIX_SCORE + SWITCH_SOURCE_BOOST)
  })

  it('lets the boost lift a substring match but not past a prefix match of a plain page', () => {
    expect(SWITCH_SUBSTRING_SCORE + SWITCH_SOURCE_BOOST).toBeLessThan(SWITCH_PREFIX_SCORE)
    const cs = [page('s', 'My plan'), page('p', 'Plan B')]
    const rows = rankSwitch(cs, { ...none, favorites: ['s'] }, 'plan')
    expect(rows[0]?.id).toBe('p')
  })

  it('breaks ties by latest open time, then by title in code point order', () => {
    const cs = [
      page('old', 'Plan', { openedAt: 1 }),
      page('new', 'Plan', { openedAt: 9 }),
      page('z', 'Plan z', { openedAt: 5 }),
      page('y', 'Plan y', { openedAt: 5 }),
    ]
    expect(rankSwitch(cs, none, 'plan').map((r) => r.id)).toEqual(['new', 'y', 'z', 'old'])
  })

  it('never lists a page the person cannot read, and still lists a locked page', () => {
    const cs = [
      page('h', 'Plan hidden', { canRead: false }),
      page('l', 'Plan locked', { locked: true }),
    ]
    const rows = rankSwitch(cs, none, 'plan')
    expect(rows.map((r) => r.id)).toEqual(['l'])
    expect(rows[0]?.locked).toBe(true)
  })

  it('is case-insensitive and caps at the limit argument', () => {
    const cs = Array.from({ length: 5 }, (_, i) => page(`p${i}`, `PLAN ${i}`, { openedAt: i }))
    expect(rankSwitch(cs, none, 'plan', 3).map((r) => r.id)).toEqual(['p4', 'p3', 'p2'])
  })
})

describe('path', () => {
  it('keeps up to the max parents and leads with an ellipsis when more were cut', () => {
    const parents = Array.from({ length: SWITCH_PATH_MAX_PARENTS }, (_, i) => `P${i}`)
    expect(switchPath(parents)).toEqual(parents)
    expect(switchPath(['root', ...parents])).toEqual([SWITCH_PATH_ELLIPSIS, ...parents])
  })
})
