/**
 * Published sites and embeds without scripts (NJS-002, spec 14.122): the plain
 * markdown floor, the server-round-trip search with Arabic normalization, the
 * plain site and results pages, and the embed snippet's noscript link.
 */
import { describe, expect, it } from 'vitest'
import {
  embedSnippetHtml,
  normalizeSearchText,
  plainMarkdownToHtml,
  plainSiteHtml,
  plainSiteNavHtml,
  plainSiteSearchHtml,
  searchSitePages,
  SITE_SEARCH_MIN_QUERY,
} from '../src/sites'
import { copy } from './support/copy'

describe('the markdown floor', () => {
  it('renders headings, lists and links, and escapes a pasted tag', () => {
    const html = plainMarkdownToHtml(
      '# Welcome\n\nRead **this** first.\n\n- one\n- two\n\n[Guide](https://example.com/guide)\n\n<script>alert(1)</script>',
    )
    expect(html).toContain('<h1>Welcome</h1>')
    expect(html).toContain('<strong>this</strong>')
    expect(html).toContain('<ul><li>one</li><li>two</li></ul>')
    expect(html).toContain('<a href="https://example.com/guide"')
    // A pasted tag is text, never markup.
    expect(html).not.toContain('<script>')
    expect(html).toContain('&lt;script&gt;')
  })

  it('renders a non-web link as its label, so no script: URL ever ships', () => {
    const html = plainMarkdownToHtml('[click](javascript:alert(1))')
    expect(html).not.toContain('javascript:')
    expect(html).toContain('click')
  })
})

describe('site search as a server round trip', () => {
  const pages = [
    { slug: 'start', title: 'Getting started', markdown: 'Install the app and sign in.' },
    { slug: 'arabic', title: 'التعليم', markdown: 'تَعْلِيمُ الصِّغَارِ فِي المَدْرَسَةِ.' },
    { slug: 'other', title: 'Changelog', markdown: 'Version notes.' },
  ]

  it('finds an Arabic word written with diacritics from a query without them', () => {
    expect(normalizeSearchText('تَعْلِيم')).toBe('تعليم')
    const hits = searchSitePages(pages, 'تعليم')
    expect(hits.map((hit) => hit.slug)).toContain('arabic')
  })

  it('sorts a title match first and leaves out pages that do not match', () => {
    const hits = searchSitePages(pages, 'started')
    expect(hits[0].slug).toBe('start')
    expect(hits.map((hit) => hit.slug)).not.toContain('other')
    expect(hits[0].snippet.length).toBeGreaterThan(0)
  })

  it('refuses a query under the minimum length', () => {
    expect(SITE_SEARCH_MIN_QUERY).toBe(2)
    expect(searchSitePages(pages, 'a')).toEqual([])
  })
})

describe('the plain site page', () => {
  const words = {
    searchPlaceholder: 'Search this site',
    searchButton: 'Search',
    languageUnavailable: 'not available yet',
    languageFallback:
      'This page is not available in that language yet, so you are reading it in {language}.',
  }

  it('carries the direction of an Arabic site and keeps the menu in document order', () => {
    const html = plainSiteHtml({
      siteTitle: 'دليل',
      pageTitle: 'البداية',
      markdown: 'أهلًا بك.',
      nav: [
        {
          slug: 'start',
          title: 'البداية',
          children: [{ slug: 'next', title: 'التالي', children: [] }],
        },
      ],
      currentSlug: 'start',
      basePath: '/api/s/abc/plain',
      searchAction: '/api/s/abc/plain/search',
      language: 'ar',
      footerNote: 'وضع القراءة فقط.',
      words,
    })
    expect(html).toContain('<html lang="ar" dir="rtl">')
    expect(html).toContain('<nav')
    expect(html).toContain('/api/s/abc/plain?path=next')
    // The current page is marked, not linked.
    expect(html).toContain('aria-current="page"')
    // The search box is a real GET form.
    expect(html).toContain('method="get"')
    expect(html).toContain('action="/api/s/abc/plain/search"')
    expect(html).toContain('وضع القراءة فقط.')
    // No script anywhere.
    expect(html).not.toContain('<script>')
  })

  it('shows the fallback note when the page was served in another language', () => {
    const html = plainSiteHtml({
      siteTitle: 'Docs',
      pageTitle: 'Start',
      markdown: 'Welcome.',
      nav: [{ slug: 'start', title: 'Start', children: [] }],
      currentSlug: 'start',
      basePath: '/api/s/abc/plain',
      searchAction: '/api/s/abc/plain/search',
      language: 'en',
      languages: [
        { language: 'en', name: 'English', state: 'current', slug: 'start' },
        { language: 'ar', name: 'العربية', state: 'not_available', slug: null },
      ],
      languageFallbackName: 'English',
      footerNote: 'View only.',
      words,
    })
    expect(html).toContain('reading it in English')
    expect(html).toContain('العربية (not available yet)')
  })
})

describe('the plain results page', () => {
  const words = {
    title: 'Search',
    scope: 'Results from this site only.',
    resultsFor: 'Results for {query}',
    noResults: 'Nothing matched. The pages are listed below.',
    tooShort: 'Type at least {min} letters to search.',
    searchPlaceholder: 'Search this site',
    searchButton: 'Search',
  }
  const nav = [{ slug: 'start', title: 'Start', children: [] }]

  it('states the scope and links every hit to its page', () => {
    const html = plainSiteSearchHtml({
      siteTitle: 'Docs',
      query: 'install',
      hits: [{ slug: 'start', title: 'Getting started', snippet: 'Install the app.' }],
      tooShort: false,
      nav,
      basePath: '/api/s/abc/plain',
      searchAction: '/api/s/abc/plain/search',
      language: 'en',
      words,
    })
    expect(html).toContain('Results for install')
    expect(html).toContain('Results from this site only.')
    expect(html).toContain('/api/s/abc/plain?path=start')
  })

  it('offers the navigation when nothing matched, never an empty page', () => {
    const html = plainSiteSearchHtml({
      siteTitle: 'Docs',
      query: 'zzz',
      hits: [],
      tooShort: false,
      nav,
      basePath: '/api/s/abc/plain',
      searchAction: '/api/s/abc/plain/search',
      language: 'en',
      words,
    })
    expect(html).toContain('Nothing matched.')
    expect(html).toContain(plainSiteNavHtml(nav, null, '/api/s/abc/plain'))
  })

  it('refuses a short query with a message', () => {
    const html = plainSiteSearchHtml({
      siteTitle: 'Docs',
      query: 'a',
      hits: [],
      tooShort: true,
      nav,
      basePath: '/api/s/abc/plain',
      searchAction: '/api/s/abc/plain/search',
      language: 'en',
      words,
    })
    expect(html).toContain(copy('l7.noscript.site.search.short', { min: 2 }))
  })
})

describe('the embed snippet', () => {
  it('is one iframe with no secret, and a noscript link to the canonical page', () => {
    const snippet = embedSnippetHtml({ url: 'https://app.example/f/abc123', title: 'Survey' })
    expect(snippet).toContain('<iframe src="https://app.example/f/abc123"')
    expect(snippet).toContain('loading="lazy"')
    expect(snippet).toContain('referrerpolicy="no-referrer"')
    // NJS-002 rule 2: without scripts the embed says where it leads.
    expect(snippet).toContain('<noscript>')
    expect(snippet).toContain('<a href="https://app.example/f/abc123"')
    // EMB-002 rule 4: no key, token or secret in the snippet.
    expect(snippet).not.toMatch(/key=|token=|secret/i)
  })
})
