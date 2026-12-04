import { describe, expect, it } from 'vitest'
import {
  CITATION_LABEL_LIMIT,
  checkCitationKey,
  opensPicker,
  parseCitations,
  renderCitation,
  suggestSources,
} from '../src/links/citation-grammar'
import {
  REFERENCE_FRONT_LIMIT,
  REFERENCE_GROUP_LIMIT,
  cardReference,
  entityKey,
  outgoing,
  referencingPages,
  sameEntityLink,
} from '../src/knowledge-graph/entity-links'

describe('citation grammar (KNW-341)', () => {
  it('parses the single, locator and group forms', () => {
    const r = parseCitations('a [@knuth84] b [@knuth84, p. 12] c [@aa1; @bb2]')
    expect(r.map((c) => c.members.length)).toEqual([1, 1, 2])
    expect(r[1]!.members[0]).toEqual({ key: 'knuth84', locator: '12', label: 'page' })
    expect(r[2]!.group).toBe(true)
  })

  it('accepts a key of 3 to 40 allowed characters and refuses the rest', () => {
    expect(checkCitationKey('abc')).toEqual({ ok: true, key: 'abc' })
    expect(checkCitationKey('a_b-c:d')).toEqual({ ok: true, key: 'a_b-c:d' })
    expect(checkCitationKey('ab')).toEqual({ ok: false, refused: 'bad-key' })
    expect(checkCitationKey('a'.repeat(41))).toEqual({ ok: false, refused: 'bad-key' })
    expect(checkCitationKey('a b')).toEqual({ ok: false, refused: 'bad-key' })
  })

  it('takes a locator label from the fixed list and caps its free text at 60', () => {
    expect(parseCitations('[@kk1, ch. 4]')[0]!.members[0]).toEqual({
      key: 'kk1',
      locator: '4',
      label: 'chapter',
    })
    expect(parseCitations('[@kk1, 42]')[0]!.members[0]).toEqual({
      key: 'kk1',
      locator: '42',
      label: 'page',
    })
    expect(parseCitations(`[@kk1, p. ${'x'.repeat(CITATION_LABEL_LIMIT + 1)}]`)).toEqual([])
  })

  it('never converts inside code and opens the picker on the at sign', () => {
    expect(parseCitations('`[@kk1]`')).toEqual([])
    expect(parseCitations('```\n[@kk1]\n```')).toEqual([])
    expect(parseCitations('[@kk1] `x`')).toHaveLength(1)
    expect(opensPicker('see [@', 6)).toBe(true)
    expect(opensPicker('see [', 5)).toBe(false)
  })

  it('marks a pending citation and renders author and year otherwise', () => {
    const [c] = parseCitations('[@missing] [@knuth84, p. 12]')
    expect(renderCitation(c!, {})).toEqual([{ key: 'missing', pending: true, label: 'missing' }])
    const [, known] = parseCitations('[@missing] [@knuth84, p. 12]')
    expect(renderCitation(known!, { knuth84: { author: 'Knuth', year: 1984 } })).toEqual([
      { key: 'knuth84', pending: false, label: 'Knuth 1984, 12' },
    ])
  })

  it('suggests sources by key prefix', () => {
    const sources = [
      { key: 'knuth84', author: 'Knuth', year: 1984 },
      { key: 'lamport94', author: 'Lamport', year: 1994 },
    ]
    expect(suggestSources('kn', sources).map((s) => s.key)).toEqual(['knuth84'])
    expect(suggestSources('', sources)).toHaveLength(2)
  })
})

describe('entity links (KNW-320)', () => {
  const link = (over: Partial<Parameters<typeof outgoing>[0][number]>) => ({
    id: 'l1',
    sourceKind: 'page' as const,
    sourceId: 'p1',
    targetKind: 'card' as const,
    targetId: '7',
    type: 'related' as const,
    ...over,
  })

  it('keys by target kind so a page and a card with the same id never collide', () => {
    expect(
      entityKey({ sourceId: 'p1', targetKind: 'page', targetId: '7', type: 'related' }),
    ).not.toBe(entityKey({ sourceId: 'p1', targetKind: 'card', targetId: '7', type: 'related' }))
    expect(
      sameEntityLink(
        { targetKind: 'page', targetId: '7', type: 'related' },
        { targetKind: 'card', targetId: '7', type: 'related' },
      ),
    ).toBe(false)
  })

  it('cuts the front to 80 characters, keeps the full text in the tooltip and honours display text', () => {
    const long = cardReference({ front: 'x'.repeat(REFERENCE_FRONT_LIMIT + 5) })
    expect(long).toEqual({
      kind: 'live',
      front: `${'x'.repeat(REFERENCE_FRONT_LIMIT)}\u2026`,
      tooltip: 'x'.repeat(REFERENCE_FRONT_LIMIT + 5),
    })
    expect(cardReference({ front: 'new front' }, 'shown')).toEqual({
      kind: 'live',
      front: 'shown',
      tooltip: 'new front',
    })
    expect(cardReference(null)).toEqual({ kind: 'removed', action: 'create-from-text' })
  })

  it('groups card references over 50 and keeps card links out of page in-degree', () => {
    const many = Array.from({ length: REFERENCE_GROUP_LIMIT + 1 }, (_, i) => link({ id: `l${i}` }))
    expect(referencingPages(many, '7')).toEqual({ rows: [], grouped: REFERENCE_GROUP_LIMIT + 1 })
    expect(referencingPages(many.slice(0, 2), '7').rows).toHaveLength(2)
    const tally = outgoing([link({}), link({ id: 'l2', targetKind: 'page', targetId: '9' })], 'p1')
    expect(tally).toEqual({ pages: 1, cards: 1, pageTargets: ['9'] })
  })
})
