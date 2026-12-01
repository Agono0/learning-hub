/** The visitor's search box, results and not-found page, server-rendered (NAV-002, NAV-004). */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { SiteMenuLinks, menuHref } from '../src/components/sites/SiteMenuLinks'
import { SiteNotFound } from '../src/components/sites/SiteNotFound'
import { SiteSearch, snippetParts } from '../src/components/sites/SiteSearch'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const tr = createTranslator('en')
const t = tr.t

const menu = [
  {
    id: 'n1',
    kind: 'page' as const,
    label: 'Install guide',
    href: 'install-guide',
    hidden: false,
    children: [],
  },
  {
    id: 'n2',
    kind: 'external' as const,
    label: 'Atlas',
    href: 'https://example.org/atlas',
    hidden: false,
    children: [],
  },
  { id: 'n3', kind: 'page' as const, label: 'Draft', href: null, hidden: true, children: [] },
]

describe('snippetParts', () => {
  it('splits the snippet at the server offsets so the marks are the server\u2019s', () => {
    const parts = snippetParts({
      text: 'Run the installer now',
      highlights: [{ start: 8, end: 17 }],
    })
    expect(parts).toEqual([
      { text: 'Run the ', hit: false },
      { text: 'installer', hit: true },
      { text: ' now', hit: false },
    ])
  })

  it('keeps a snippet with no match whole', () => {
    expect(snippetParts({ text: 'Nothing', highlights: [] })).toEqual([
      { text: 'Nothing', hit: false },
    ])
  })
})

describe('SiteMenuLinks', () => {
  it('links a page inside the site, an address outside it, and drops an unpublished item', () => {
    expect(menuHref('s_1', menu[0]!)).toBe('/s/s_1/install-guide')
    expect(menuHref('s_1', menu[1]!)).toBe('https://example.org/atlas')
    expect(menuHref('s_1', menu[2]!)).toBeNull()
    const out = html(React.createElement(SiteMenuLinks, { publicId: 's_1', items: menu }))
    expect(out).toContain('/s/s_1/install-guide')
    expect(out).toContain('https://example.org/atlas')
    expect(out).not.toContain('Draft')
  })

  it('draws nothing at all for a site with no items', () => {
    expect(html(React.createElement(SiteMenuLinks, { publicId: 's_1', items: [] }))).toBe('')
  })
})

describe('SiteSearch', () => {
  it('offers the box with a label and a submit', () => {
    const out = html(React.createElement(SiteSearch, { t, publicId: 's_1', menu }))
    expect(out).toContain(tr.t('l7.search.label'))
    expect(out).toContain(tr.t('l7.search.submit'))
    expect(out).toContain('role="search"')
  })
})

describe('SiteNotFound', () => {
  it('shows the owner\u2019s text and the menu', () => {
    const out = html(
      React.createElement(SiteNotFound, {
        t,
        publicId: 's_1',
        text: 'Nothing here. Try the menu.',
        menu,
      }),
    )
    expect(out).toContain(tr.t('l7.notfound.heading'))
    expect(out).toContain('Nothing here. Try the menu.')
    expect(out).toContain('/s/s_1/install-guide')
  })

  it('still renders when the site has no menu yet, without the menu heading', () => {
    const out = html(
      React.createElement(SiteNotFound, { t, publicId: 's_1', text: 'Nothing here.', menu: [] }),
    )
    expect(out).toContain('Nothing here.')
    expect(out).not.toContain(tr.t('l7.notfound.menu'))
  })
})
