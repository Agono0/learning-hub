import { describe, expect, it } from 'vitest'
import {
  CONTEXT_LIMIT,
  LINK_TYPES,
  checkContext,
  countByType,
  countsAsRelation,
  filterByTypes,
  inverseLabel,
  readLinkType,
  relationCount,
  showsAddContext,
} from '../src/knowledge-graph/link-types'
import { ALIAS_LIMIT, conversionAt, parseWikiLinks, sameTarget } from '../src/links/wiki-grammar'
import { ALIAS_MAX, addAlias, matchAlias, removeAlias } from '../src/links/aliases'
import {
  NO_ACCESS_LABEL,
  backlinkRow,
  copyText,
  discloseLink,
  readableLinkCount,
  searchSnippet,
  suggestable,
} from '../src/links/disclosure'

describe('link types (KNW-180)', () => {
  it('accepts the six and refuses anything else', () => {
    expect(LINK_TYPES).toHaveLength(6)
    for (const t of LINK_TYPES)
      expect(readLinkType(t)).toEqual({ ok: true, type: t, defaulted: false })
    expect(readLinkType('cites')).toEqual({ ok: false, refused: 'unknown-type', value: 'cites' })
    expect(readLinkType(7)).toEqual({ ok: false, refused: 'unknown-type', value: '7' })
  })

  it('defaults a link with no type to related and marks it defaulted', () => {
    expect(readLinkType(undefined)).toEqual({ ok: true, type: 'related', defaulted: true })
    expect(readLinkType(null)).toEqual({ ok: true, type: 'related', defaulted: true })
    expect(readLinkType('')).toEqual({ ok: true, type: 'related', defaulted: true })
  })

  it('shows the inverse label on the target side', () => {
    expect(inverseLabel('supports')).toBe('supported by')
    expect(inverseLabel('parent-of')).toBe('child of')
    expect(inverseLabel('prereq')).toBe('required by')
    expect(inverseLabel('related')).toBe('related')
    for (const t of LINK_TYPES) expect(inverseLabel(t)).not.toBe('')
  })

  it('keeps prereq out of the related count', () => {
    expect(countsAsRelation('prereq')).toBe(false)
    expect(relationCount(['prereq', 'related', 'supports', 'prereq'])).toBe(2)
  })

  it('counts per type in vocabulary order and filters a multi select', () => {
    expect(countByType(['related', 'prereq', 'related']).map((c) => c.count)).toEqual([
      2, 0, 0, 0, 0, 1,
    ])
    expect(filterByTypes(['related', 'supports', 'prereq'], ['prereq', 'supports'])).toEqual([
      'supports',
      'prereq',
    ])
    expect(filterByTypes(['related'], ['nope'])).toEqual([])
  })

  it('caps context at 280 grapheme clusters without splitting a joined letter', () => {
    expect(checkContext('x'.repeat(CONTEXT_LIMIT))).toEqual({
      ok: true,
      text: 'x'.repeat(CONTEXT_LIMIT),
      empty: false,
    })
    expect(checkContext('x'.repeat(CONTEXT_LIMIT + 1))).toEqual({
      ok: false,
      refused: 'too-long',
      limit: CONTEXT_LIMIT,
    })
    expect(checkContext('لا'.repeat(200)).ok).toBe(false)
    expect(checkContext('  why  it\nmatters ')).toEqual({
      ok: true,
      text: 'why it matters',
      empty: false,
    })
    expect(showsAddContext('  ')).toBe(true)
    expect(showsAddContext('why')).toBe(false)
  })
})

describe('wiki link grammar (KNW-281)', () => {
  it('parses all five forms', () => {
    const r = parseWikiLinks('[[Alpha]] [[Alpha|shown]] [[Alpha#Intro]] [[Alpha#^b1]] [[#Intro]]')
    expect(r.links.map((l) => l.form)).toEqual([
      'page',
      'alias',
      'heading',
      'block',
      'same-page-heading',
    ])
    expect(r.links[1]!.alias).toBe('shown')
    expect(r.links[2]!.section).toBe('Intro')
    expect(r.links[3]!.blockId).toBe('b1')
    expect(r.links[4]!.target).toBe('')
    expect(r.links[4]!.display).toBe('#Intro')
  })

  it('takes the first # after the title and keeps inner spaces', () => {
    const r = parseWikiLinks('[[A B#C#D]]')
    expect(r.links[0]).toMatchObject({ target: 'A B', section: 'C#D' })
  })

  it('refuses empty, nested and forbidden bodies', () => {
    expect(parseWikiLinks('[[]]').links).toEqual([])
    expect(parseWikiLinks('[[]]').skipped[0]!.reason).toBe('empty')
    expect(parseWikiLinks('[[A [[B]] C]]').links).toEqual([])
    expect(parseWikiLinks('[[A|b|c]]').links).toEqual([])
    expect(parseWikiLinks('[[A\nB]]').links).toEqual([])
  })

  it('caps the alias at 120 characters', () => {
    expect(parseWikiLinks(`[[A|${'x'.repeat(ALIAS_LIMIT)}]]`).links).toHaveLength(1)
    expect(parseWikiLinks(`[[A|${'x'.repeat(ALIAS_LIMIT + 1)}]]`).links).toHaveLength(0)
  })

  it('never converts inside a code span or fence', () => {
    expect(parseWikiLinks('a `[[A]]` b').links).toEqual([])
    expect(parseWikiLinks('```\n[[A]]\n```').links).toEqual([])
    expect(parseWikiLinks('`x` [[A]]').links).toHaveLength(1)
  })

  it('converts on the closing bracket and compares by the normalized form', () => {
    expect(conversionAt('see [[Alpha]]', 13)).toMatchObject({ form: 'page', target: 'Alpha' })
    expect(conversionAt('see [[Alpha]]', 12)).toBeNull()
    expect(conversionAt('[[ ]]', 5)).toBeNull()
    expect(sameTarget('Alpha  Beta', 'alpha beta')).toBe(true)
    expect(sameTarget('ألف', 'الف')).toBe(true)
  })
})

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

describe('no access disclosure (KNW-330)', () => {
  const secret = { pageId: 'p9', title: 'Secret Plan', readable: false }

  it('gives a missing page and an unreadable page the same value', () => {
    expect(discloseLink(secret)).toEqual({
      kind: 'no-access',
      label: NO_ACCESS_LABEL,
      glyph: 'lock',
    })
    expect(discloseLink(null)).toEqual(discloseLink(secret))
    expect(discloseLink({ pageId: 'p1', title: 'Alpha', readable: true })).toEqual({
      kind: 'readable',
      pageId: 'p1',
      title: 'Alpha',
    })
  })

  it('never leaks the title through search, copy, suggestions or counts', () => {
    const d = discloseLink(secret)
    expect(searchSnippet('see [[Secret Plan]]', d)).toBe('see [[No access]]')
    expect(copyText('[[Secret Plan]]', 'p9', d)).toBe('[[p9|No access]]')
    expect(suggestable([secret, { pageId: 'p1', title: 'Alpha', readable: true }])).toHaveLength(1)
    expect(readableLinkCount([secret, { pageId: 'p1', title: 'Alpha', readable: true }])).toBe(1)
    expect(backlinkRow(d, 'supports')).toEqual({
      label: 'No access',
      type: 'supports',
      locked: true,
    })
    expect(JSON.stringify(d)).not.toContain('Secret')
  })
})
