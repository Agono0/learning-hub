import { describe, expect, it } from 'vitest'
import {
  EXAMPLE_LIMIT,
  SKIP_RECENT_MS,
  checkIntegrity,
  dueForWeekly,
  resultSummary,
} from '../src/links/integrity'
import {
  CITATION_LABEL_LIMIT,
  checkCitationKey,
  opensPicker,
  parseCitations,
  renderCitation,
  suggestSources,
} from '../src/links/citation-grammar'
import {
  DEFINITION_CACHE_MS,
  DEFINITION_LIMIT,
  FORM_LIMIT,
  TERM_LIMIT,
  afterDelete,
  checkEntry,
  findTerms,
  usageCount,
} from '../src/links/glossary'
import {
  REFERENCE_FRONT_LIMIT,
  REFERENCE_GROUP_LIMIT,
  cardReference,
  entityKey,
  outgoing,
  referencingPages,
  sameEntityLink,
} from '../src/knowledge-graph/entity-links'

const DAY = 24 * 60 * 60 * 1000

describe('integrity check (KNW-340)', () => {
  const page = (over: Partial<Parameters<typeof checkIntegrity>[0][number]>) => ({
    pageId: 'p1',
    typed: [{ pageId: 'p1', target: 'a' }],
    rows: [{ pageId: 'p1', target: 'a' }],
    editedAt: 0,
    ...over,
  })

  it('is clean when typed links and index rows match', () => {
    const r = checkIntegrity([page({})], 10 * 60_000)
    expect(r.clean).toBe(true)
    expect(r.checkedPages).toBe(1)
    expect(resultSummary(r)).toContain('1 pages checked')
  })

  it('finds a missing row and a stale row', () => {
    const r = checkIntegrity(
      [
        page({
          typed: [
            { pageId: 'p1', target: 'a' },
            { pageId: 'p1', target: 'b' },
          ],
          rows: [
            { pageId: 'p1', target: 'a' },
            { pageId: 'p1', target: 'c' },
          ],
        }),
      ],
      10 * 60_000,
    )
    expect(r.missing).toEqual({ count: 1, examples: [{ pageId: 'p1', target: 'b' }] })
    expect(r.stale).toEqual({ count: 1, examples: [{ pageId: 'p1', target: 'c' }] })
    expect(r.clean).toBe(false)
  })

  it('caps examples at 50 but counts them all', () => {
    const typed = Array.from({ length: EXAMPLE_LIMIT + 5 }, (_, i) => ({
      pageId: 'p1',
      target: `t${i}`,
    }))
    const r = checkIntegrity([page({ typed, rows: [] })], 10 * 60_000)
    expect(r.missing.count).toBe(EXAMPLE_LIMIT + 5)
    expect(r.missing.examples).toHaveLength(EXAMPLE_LIMIT)
  })

  it('skips a page edited in the last 60 seconds and lists a parse failure without calling it stale', () => {
    const recent = checkIntegrity([page({ editedAt: SKIP_RECENT_MS })], SKIP_RECENT_MS - 1)
    expect(recent.skippedRecent).toBe(1)
    expect(recent.checkedPages).toBe(0)
    const broken = checkIntegrity([page({ parseError: 'bad fence', rows: [] })], 10 * 60_000)
    expect(broken.parseFailures).toEqual([{ pageId: 'p1', error: 'bad fence' }])
    expect(broken.stale.count).toBe(0)
    expect(broken.checkedPages).toBe(0)
  })

  it('runs weekly in idle time', () => {
    expect(dueForWeekly(null, 0)).toBe(true)
    expect(dueForWeekly(0, 7 * DAY - 1)).toBe(false)
    expect(dueForWeekly(0, 7 * DAY)).toBe(true)
  })
})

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

describe('glossary (KNW-342)', () => {
  const entry = (over: Partial<Parameters<typeof checkEntry>[0]['existing'][number]>) => ({
    id: 'e1',
    term: 'Entropy',
    definition: 'A measure.',
    scope: 'workspace' as const,
    scopeId: 'w1',
    forms: ['entropies'],
    ...over,
  })

  it('accepts an entry and refuses over the limits', () => {
    expect(
      checkEntry({
        term: 'Entropy',
        definition: 'A measure.',
        forms: [],
        scope: 'workspace',
        scopeId: 'w1',
        existing: [],
      }),
    ).toEqual({
      ok: true,
      term: 'Entropy',
      normalized: 'entropy',
      forms: [],
    })
    expect(
      checkEntry({
        term: ' ',
        definition: 'd',
        forms: [],
        scope: 'workspace',
        scopeId: 'w1',
        existing: [],
      }),
    ).toEqual({
      ok: false,
      refused: 'empty-term',
    })
    expect(
      checkEntry({
        term: 'x'.repeat(TERM_LIMIT + 1),
        definition: 'd',
        forms: [],
        scope: 'workspace',
        scopeId: 'w1',
        existing: [],
      }),
    ).toEqual({ ok: false, refused: 'term-too-long' })
    expect(
      checkEntry({
        term: 't',
        definition: 'x'.repeat(DEFINITION_LIMIT + 1),
        forms: [],
        scope: 'workspace',
        scopeId: 'w1',
        existing: [],
      }),
    ).toEqual({ ok: false, refused: 'definition-too-long' })
    expect(
      checkEntry({
        term: 't',
        definition: '## head',
        forms: [],
        scope: 'workspace',
        scopeId: 'w1',
        existing: [],
      }),
    ).toEqual({ ok: false, refused: 'heading-in-definition' })
    expect(
      checkEntry({
        term: 't',
        definition: 'd',
        forms: Array.from({ length: FORM_LIMIT + 1 }, (_, i) => `f${i}`),
        scope: 'workspace',
        scopeId: 'w1',
        existing: [],
      }),
    ).toEqual({ ok: false, refused: 'too-many-forms' })
  })

  it('refuses a term or form already owned in the same scope only', () => {
    const base = {
      definition: 'd',
      forms: [] as string[],
      scope: 'workspace' as const,
      existing: [entry({})],
    }
    expect(checkEntry({ ...base, term: 'entropy', scopeId: 'w1' })).toEqual({
      ok: false,
      refused: 'clash',
    })
    expect(checkEntry({ ...base, term: 'ENTROPIES', scopeId: 'w1' })).toEqual({
      ok: false,
      refused: 'clash',
    })
    expect(checkEntry({ ...base, term: 'entropy', scopeId: 'w2' }).ok).toBe(true)
    expect(checkEntry({ ...base, term: 'entropy', scopeId: 'w1', selfId: 'e1' }).ok).toBe(true)
  })

  it('finds terms by term or form and counts usage', () => {
    const found = findTerms('About entropy and Entropies.', [entry({})])
    expect(found.map((f) => f.matched)).toEqual(['entropies', 'Entropy'])
    expect(usageCount('e1', [{ entryId: 'e1' }, { entryId: 'e2' }])).toBe(1)
  })

  it('caches the definition for 30 days after a delete, then drops it', () => {
    expect(
      afterDelete({ deletedAt: 0, nowMs: 1, definition: 'A measure.', text: 'entropy' }),
    ).toEqual({
      state: 'plain',
      text: 'entropy',
      definition: 'A measure.',
    })
    expect(
      afterDelete({
        deletedAt: 0,
        nowMs: DEFINITION_CACHE_MS,
        definition: 'A measure.',
        text: 'entropy',
      }),
    ).toEqual({
      state: 'plain',
      text: 'entropy',
      cacheExpired: true,
    })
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
      front: 'x'.repeat(REFERENCE_FRONT_LIMIT),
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
