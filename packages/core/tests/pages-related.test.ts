import { describe, expect, it } from 'vitest'
import {
  MAX_REASON_TAGS,
  RELATED_REASON_KEYS,
  RELATED_SECTIONS,
  RELATED_SECTION_LIMIT,
  buildRelatedPanel,
  relatedReason,
  relatedSectionHasMore,
  type RelatedCandidate,
} from '../src/pages/related'
import { en } from '../src/i18n/catalogs/lanes/l2-pages-graph'
import { ar } from '../src/i18n/catalogs/lanes/l2-pages-graph.ar'

const cand = (
  pageId: string,
  section: RelatedCandidate['section'],
  extra: Partial<RelatedCandidate> = {},
): RelatedCandidate => ({ pageId, title: `Page ${pageId}`, icon: null, section, ...extra })

describe('related panel merge (PGS-470)', () => {
  it('keeps the fixed section order', () => {
    const view = buildRelatedPanel({
      pageId: 'me',
      candidates: [
        cand('d', 'same-parent'),
        cand('c', 'same-tags', { tags: ['x'] }),
        cand('b', 'links-to'),
        cand('a', 'linked-from'),
        cand('p', 'pinned'),
      ],
    })
    expect(view.sections.map((s) => s.section)).toEqual([...RELATED_SECTIONS])
  })

  it('shows a page once, in the first section that holds it, and counts the duplicates', () => {
    const view = buildRelatedPanel({
      pageId: 'me',
      candidates: [
        cand('x', 'linked-from'),
        cand('x', 'links-to'),
        cand('x', 'same-tags', { tags: ['t'] }),
        cand('y', 'links-to'),
      ],
    })
    const ids = view.sections.flatMap((s) => s.rows.map((r) => r.pageId))
    expect(ids.sort()).toEqual(['x', 'y'])
    expect(view.sections.find((s) => s.section === 'linked-from')?.rows[0]?.pageId).toBe('x')
    const linksTo = view.sections.find((s) => s.section === 'links-to')
    expect(linksTo?.duplicates).toBe(1)
    expect(view.pageCount).toBe(2)
  })

  it('never lists the page itself and hides the empty sections', () => {
    const view = buildRelatedPanel({ pageId: 'me', candidates: [cand('me', 'links-to')] })
    expect(view.empty).toBe(true)
    expect(view.sections).toEqual([])
  })

  it('keeps every row and flags Show all above the cap of 8', () => {
    const many = Array.from({ length: 11 }, (_, i) => cand(`p${i}`, 'same-parent'))
    const view = buildRelatedPanel({ pageId: 'me', candidates: many })
    const section = view.sections[0]!
    expect(section.rows).toHaveLength(11)
    expect(section.total).toBe(11)
    expect(relatedSectionHasMore(section)).toBe(true)
    expect(RELATED_SECTION_LIMIT).toBe(8)
  })
})

describe('reasons (PGS-471)', () => {
  it('names at most two tags and then a count', () => {
    expect(MAX_REASON_TAGS).toBe(2)
    expect(relatedReason(cand('a', 'same-tags', { tags: ['a', 'b'] }))).toEqual({
      key: 'related.reason.tags',
      vars: { tags: 'a, b' },
    })
    expect(relatedReason(cand('a', 'same-tags', { tags: ['a', 'b', 'c', 'd'] }))).toEqual({
      key: 'related.reason.tags-more',
      vars: { tags: 'a, b', count: 2 },
    })
  })

  it('reasons are catalog keys and never carry page text', () => {
    const reason = relatedReason(cand('a', 'linked-from', { title: 'Secret plans' }))
    expect(JSON.stringify(reason)).not.toContain('Secret')
    expect(RELATED_REASON_KEYS).toContain(reason.key)
  })

  it('every reason, section and panel key exists in English and Arabic', () => {
    const keys = [
      ...RELATED_REASON_KEYS,
      ...RELATED_SECTIONS.map((s) => `related.section.${s}`),
      'related.title',
      'related.empty',
      'related.no-access',
    ]
    for (const key of keys) {
      expect(en[key], `en ${key}`).toBeTruthy()
      expect(ar[key], `ar ${key}`).toBeTruthy()
    }
  })
})

describe('permissions (PGS-474)', () => {
  it('drops hidden pairs everywhere', () => {
    const view = buildRelatedPanel({
      pageId: 'me',
      candidates: [cand('x', 'linked-from'), cand('y', 'links-to')],
      hidden: new Set(['x']),
    })
    expect(view.sections.flatMap((s) => s.rows.map((r) => r.pageId))).toEqual(['y'])
  })

  it('shows an unreadable pin as a generic row without a title and keeps it out of the counts', () => {
    const view = buildRelatedPanel({
      pageId: 'me',
      candidates: [
        cand('gone', 'pinned', { title: 'Do not leak', unreadable: true }),
        cand('ok', 'pinned'),
      ],
    })
    const pinned = view.sections[0]!
    const row = pinned.rows.find((r) => r.pageId === 'gone')!
    expect(row.noAccess).toBe(true)
    expect(row.title).toBe('')
    expect(row.reason.key).toBe('related.reason.no-access')
    expect(pinned.total).toBe(1)
  })

  it('drops an unreadable page from every section except its own pin', () => {
    const view = buildRelatedPanel({
      pageId: 'me',
      candidates: [cand('gone', 'linked-from', { unreadable: true })],
    })
    expect(view.empty).toBe(true)
  })
})
