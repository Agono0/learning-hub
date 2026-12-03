import { describe, expect, it } from 'vitest'
import {
  normalizeSitePath,
  planRename,
  resolveRedirect,
  robotsTxt,
  searchEnabled,
  searchSite,
  SEARCH_MIN_PAGES,
  SiteError,
} from '../src/sites/index'

const at = 1_780_000_000_000

describe('slug redirects (NAV-003)', () => {
  it('creates a redirect on rename, and a second rename keeps one hop', () => {
    const first = planRename([], { fromPath: 'old', toPath: 'middle', now: at })
    expect(first).toHaveLength(1)
    expect(resolveRedirect(first, 'old')).toBe('middle')

    const second = planRename(first, { fromPath: 'middle', toPath: 'final', now: at + 1 })
    // One row, retargeted: no chain.
    expect(second).toHaveLength(1)
    expect(resolveRedirect(second, 'old')).toBe('final')
    expect(resolveRedirect(second, 'middle')).toBeNull()
  })

  it('refuses a loop and names both paths', () => {
    const redirects = planRename([], { fromPath: 'a', toPath: 'b', now: at })
    let error: SiteError | null = null
    try {
      planRename(redirects, { fromPath: 'b', toPath: 'a', now: at })
    } catch (e) {
      error = e as SiteError
    }
    expect(error?.code).toBe('redirect_loop')
    expect(error?.message).toContain('b')
    expect(error?.message).toContain('a')
  })

  it('stores site-relative paths so a custom domain does not break the redirect', () => {
    expect(normalizeSitePath('/old/path/')).toBe('old/path')
    const redirects = planRename([], { fromPath: '/old/', toPath: '/new/', now: at })
    expect(redirects[0]).toMatchObject({ fromPath: 'old', toPath: 'new' })
  })
})

describe('site search (NAV-002)', () => {
  const docs = [
    { slug: 'intro', title: 'Intro', body: 'A short introduction.', accessRule: null },
    { slug: 'prayer', title: 'الصلاة', body: 'سَلَامٌ عَلَيْكُمْ في الصلاة', accessRule: null },
    { slug: 'secret', title: 'Members', body: 'the word prayer appears here', accessRule: 'r1' },
  ]

  it('matches Arabic with and without diacritics, and states the scope', () => {
    const result = searchSite(docs, 'صلاة')
    expect(result.scope).toBe('site')
    expect(result.results.map((r) => r.slug)).toContain('prayer')
    const marked = searchSite(docs, 'سلام')
    expect(marked.results[0]?.snippet.highlights.length).toBe(1)
  })

  it('filters a page behind an access rule per requester', () => {
    const open = searchSite(docs, 'prayer')
    expect(open.results.map((r) => r.slug)).toEqual(['secret'])
    const denied = searchSite(docs, 'prayer', { canAccess: (rule) => rule !== 'r1' })
    expect(denied.results).toHaveLength(0)
  })

  it('refuses a short query and turns search on only past the page count', () => {
    expect(() => searchSite(docs, 'a')).toThrowError(SiteError)
    try {
      searchSite(docs, 'a')
    } catch (error) {
      expect((error as SiteError).code).toBe('query_short')
    }
    expect(searchEnabled(SEARCH_MIN_PAGES - 1)).toBe(false)
    expect(searchEnabled(SEARCH_MIN_PAGES)).toBe(true)
  })
})

describe('robots rules (NAV-005)', () => {
  it('states the sitemap address and keeps the private surfaces out', () => {
    const text = robotsTxt({ origin: 'https://example.test', publicId: 'abc', indexable: true })
    expect(text).toContain('Sitemap: https://example.test/s/abc/sitemap.xml')
    expect(text).toContain('Disallow: /s/abc/search')
    expect(text).toContain('Disallow: /s/abc/api')
  })

  it('disallows everything when the owner turned indexing off', () => {
    const text = robotsTxt({ origin: 'https://example.test', publicId: 'abc', indexable: false })
    expect(text).toContain('Disallow: /')
    expect(text).not.toContain('Sitemap:')
  })
})
