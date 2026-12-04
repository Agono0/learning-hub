import { describe, expect, it } from 'vitest'
import { ALIAS_MAX, addAlias, matchAlias, removeAlias } from '../src/links/aliases'

describe('aliases (KNW-282)', () => {
  const pages = [
    { pageId: 'p1', title: 'Alpha' },
    { pageId: 'p2', title: 'Beta' },
  ]

  it('adds an alias and refuses a 21st', () => {
    expect(addAlias({ pageId: 'p1', alias: ' A1 ', existing: [], pages })).toEqual({
      ok: true,
      alias: 'A1',
      normalized: 'a1',
    })
    const full = Array.from({ length: ALIAS_MAX }, (_, i) => ({ pageId: 'p1', alias: `a${i}` }))
    expect(addAlias({ pageId: 'p1', alias: 'one more', existing: full, pages })).toEqual({
      ok: false,
      refused: 'too-many',
    })
  })

  it('refuses empty, too long, duplicate, title clash and alias clash with the owner', () => {
    expect(addAlias({ pageId: 'p1', alias: ' ', existing: [], pages })).toEqual({
      ok: false,
      refused: 'empty',
    })
    expect(addAlias({ pageId: 'p1', alias: 'x'.repeat(121), existing: [], pages })).toEqual({
      ok: false,
      refused: 'too-long',
    })
    expect(
      addAlias({ pageId: 'p1', alias: 'A1', existing: [{ pageId: 'p1', alias: 'a1' }], pages }),
    ).toEqual({
      ok: false,
      refused: 'duplicate',
    })
    expect(addAlias({ pageId: 'p1', alias: 'beta', existing: [], pages })).toEqual({
      ok: false,
      refused: 'title-clash',
      owner: pages[1],
    })
    expect(
      addAlias({ pageId: 'p1', alias: 'old', existing: [{ pageId: 'p2', alias: 'OLD' }], pages }),
    ).toEqual({
      ok: false,
      refused: 'alias-clash',
      owner: pages[1],
    })
  })

  it('keeps id links and makes alias links pending on removal', () => {
    expect(
      removeAlias({ removed: 'Old Name', linksByAlias: ['old name', 'other'], linksById: 4 }),
    ).toEqual({
      keptLinks: 4,
      pendingTargets: ['old name'],
    })
  })

  it('matches an alias for autocomplete and shows which alias matched', () => {
    expect(matchAlias('ol', [{ pageId: 'p1', alias: 'Old Name' }])).toEqual([
      { pageId: 'p1', alias: 'Old Name' },
    ])
    expect(matchAlias('', [{ pageId: 'p1', alias: 'Old Name' }])).toEqual([])
  })
})
