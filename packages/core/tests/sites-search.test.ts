import { describe, expect, it } from 'vitest'
import {
  SEARCH_MIN_QUERY_LENGTH,
  SEARCH_OFFER_PAGE_COUNT,
  SEARCH_SCOPE_LABEL,
  SITE_INDEX_REBUILT,
  SiteError,
  buildSiteIndex,
  checkQuery,
  indexRebuiltPayload,
  normalizeForSearch,
  searchOffered,
  searchSiteIndex,
  snippetFor,
  type IndexEntry,
  type SearchablePage,
} from '../src/sites'

const page = (over: Partial<SearchablePage>): SearchablePage => ({
  pageId: 'p1',
  slug: 'intro',
  title: 'Introduction',
  markdown: 'The site starts here.',
  published: true,
  ...over,
})

const fixture: SearchablePage[] = [
  page({ pageId: 'p1', slug: 'intro', title: 'Introduction', markdown: 'The site starts here.' }),
  page({
    pageId: 'p2',
    slug: 'muqaddima',
    title: 'مُقَدِّمَة',
    markdown: 'هٰذَا نَصٌّ عَرَبِيٌّ مُشَكَّلٌ يَشْرَحُ المَوْضُوع.',
  }),
  page({
    pageId: 'p3',
    slug: 'draft',
    title: 'Draft page',
    markdown: 'Not published yet.',
    published: false,
  }),
  page({
    pageId: 'p4',
    slug: 'staff',
    title: 'Staff notes',
    markdown: 'Internal planning for the site.',
    audience: 'workspace',
  }),
]

const build = (pages: SearchablePage[] = fixture) =>
  buildSiteIndex({ siteId: 's1', pages, builtAt: 1_700_000_000_000 })

const openToAll = () => true

describe('site search normalization', () => {
  it('folds the marks a reader leaves out, so a bare query matches a vowelled word', () => {
    expect(normalizeForSearch('مُقَدِّمَة')).toBe(normalizeForSearch('مقدمة'))
    expect(normalizeForSearch('مُقَدِّمَة')).toBe('مقدمه')
  })

  it('folds alef variants, alef maqsura, tatweel and Latin case in one pass', () => {
    expect(normalizeForSearch('أَحْمَد')).toBe('احمد')
    expect(normalizeForSearch('إبراهيم')).toBe(normalizeForSearch('ابراهيم'))
    expect(normalizeForSearch('مصطفى')).toBe(normalizeForSearch('مصطفي'))
    expect(normalizeForSearch('مـقـدمة')).toBe('مقدمه')
    expect(normalizeForSearch('Introduction')).toBe('introduction')
  })
})

describe('query gate', () => {
  it('refuses a query shorter than the stated length, with the length in the message', () => {
    const refused = checkQuery(' a ')
    expect(refused.ok).toBe(false)
    if (refused.ok) return
    expect(refused.code).toBe('query_too_short')
    expect(refused.minLength).toBe(SEARCH_MIN_QUERY_LENGTH)
    expect(refused.message).toContain(String(SEARCH_MIN_QUERY_LENGTH))
  })

  it('accepts a query at the stated length and normalizes it', () => {
    const accepted = checkQuery('  مُقَدِّمَة ')
    expect(accepted.ok).toBe(true)
    if (!accepted.ok) return
    expect(accepted.normalized).toBe('مقدمه')
  })
})

describe('when search is offered', () => {
  it('is off below the stated page count and on at it', () => {
    expect(searchOffered(SEARCH_OFFER_PAGE_COUNT - 1)).toBe(false)
    expect(searchOffered(SEARCH_OFFER_PAGE_COUNT)).toBe(true)
  })
})

describe('index build', () => {
  it('indexes published pages only, so an unpublished page never enters it', () => {
    const index = build()
    expect(index.entries.map((e) => e.pageId)).toEqual(['p1', 'p2', 'p4'])
    expect(index.entries.some((e) => e.pageId === 'p3')).toBe(false)
    expect(index.pageCount).toBe(index.entries.length)
  })

  it('keeps the audience each page was published with', () => {
    const index = build()
    const staff = index.entries.find((e) => e.pageId === 'p4')
    expect(staff?.audience).toBe('workspace')
    expect(index.entries.find((e) => e.pageId === 'p1')?.audience).toBe('public')
  })
})

describe('search as a requester', () => {
  it('finds a vowelled page from a query without diacritics', () => {
    const page = searchSiteIndex(build(), 'مقدمة', openToAll)
    expect(page.results.map((r) => r.pageId)).toEqual(['p2'])
    expect(page.scope).toBe(SEARCH_SCOPE_LABEL)
  })

  it('filters per requester, so a page behind an audience rule is absent rather than redacted', () => {
    const index = build()
    const open = (entry: IndexEntry) => entry.audience === 'public'
    const page = searchSiteIndex(index, 'site', open)
    expect(page.results.some((r) => r.pageId === 'p4')).toBe(false)
    const staff = searchSiteIndex(index, 'site', () => true)
    expect(staff.results.some((r) => r.pageId === 'p4')).toBe(true)
  })

  it('states the scope and offers the navigation when nothing matches', () => {
    const page = searchSiteIndex(build(), 'zzzz', openToAll)
    expect(page.results).toEqual([])
    expect(page.offerNavigation).toBe(true)
    expect(page.scope).toBe(SEARCH_SCOPE_LABEL)
    expect(page.message).toContain('zzzz')
  })

  it('refuses a short query with the site error code rather than scanning', () => {
    expect(() => searchSiteIndex(build(), 'a', openToAll)).toThrow(SiteError)
  })

  it('ranks a title match above a body match', () => {
    const index = build([
      page({
        pageId: 'body',
        slug: 'body',
        title: 'Something else',
        markdown: 'Introduction here.',
      }),
      page({
        pageId: 'title',
        slug: 'title',
        title: 'Introduction',
        markdown: 'Nothing relevant.',
      }),
    ])
    const result = searchSiteIndex(index, 'introduction', openToAll)
    expect(result.results.map((r) => r.pageId)).toEqual(['title', 'body'])
  })
})

describe('snippet', () => {
  it('marks the matched words and returns segments, never markup', () => {
    const segments = snippetFor('The site starts here, and the site keeps going.', ['site'])
    expect(segments.some((s) => s.match)).toBe(true)
    expect(segments.filter((s) => s.match).map((s) => s.text)).toEqual(['site', 'site'])
    expect(segments.every((s) => !s.text.includes('<'))).toBe(true)
  })
})

describe('index rebuild event', () => {
  it('carries the site, the page count and the time the editor shows', () => {
    const event = indexRebuiltPayload('s1', 3, 1_700_000_000_000)
    expect(event.name).toBe(SITE_INDEX_REBUILT)
    expect(event.data).toEqual({ siteId: 's1', pageCount: 3, indexedAt: 1_700_000_000_000 })
  })
})
