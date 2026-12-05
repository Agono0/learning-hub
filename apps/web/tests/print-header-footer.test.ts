/**
 * The printout's header and footer lines (spec 06: DSG-14202.1-.5 and DSG-14602.1-.5), rendered
 * from the real PrintSheets component with the real core views, surface 'print'.
 *
 * The rules are proven by handing values to the component directly. That a stored footer and
 * header day reach the sheets is proven in page-footer-header-date-api.test.ts, which prints what
 * the page route returned.
 */
import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PrintSheets, type Loaded } from '../src/components/pages/PrintSheets'

const sheet = (id: string, title: string, extra: Partial<Loaded> = {}): Loaded => ({
  id,
  title,
  markdown: `body of ${id}`,
  ...extra,
})
const html = (pages: Loaded[], locale = 'en') =>
  renderToStaticMarkup(
    React.createElement(PrintSheets, {
      pages,
      locale,
      renderBody: (p: Loaded) => React.createElement('p', null, p.markdown),
    }),
  )
const count = (h: string, needle: string) => h.split(needle).length - 1
const three = (extra: Partial<Loaded> = {}) => [
  sheet('a', 'Handbook', extra),
  sheet('b', 'Chapter one'),
  sheet('c', 'Chapter two'),
]

describe('header line in a printout (DSG-14202)', () => {
  it('.1 prints once, on the first sheet, never on every sheet', () => {
    const h = html(three())
    expect(count(h, '<header')).toBe(1)
    const sheets = h.split('data-testid="print-sheet"').slice(1)
    expect(sheets[0]).toContain('data-page-header')
    expect(sheets[1]).not.toContain('data-page-header')
    expect(sheets[2]).not.toContain('data-page-header')
    expect(h).toContain('data-surface="print"')
  })

  it('.5 an unnamed page prints no header line and no placeholder', () => {
    const h = html([sheet('a', ''), sheet('b', '   ')])
    expect(h).not.toContain('data-page-header')
    // Printed words only: the editor's aria-label may say Untitled, paper never does.
    expect(h.replace(/<[^>]+>/g, ' ')).not.toContain('Untitled')
    expect(h).not.toContain('<h2')
  })

  it('.2 is never larger than the page text', () => {
    const h = html(three())
    const title = h.match(/<h1[^>]*data-page-header-title[^>]*>/)![0]
    expect(title).toContain('text-base')
    expect(title).not.toMatch(/text-(xl|2xl|3xl|4xl)/)
  })

  it('.3 prints the date under the name, and never the date alone', () => {
    const named = html(three({ headerDate: '2026-12-03' }))
    expect(named).toContain('data-page-header-date')
    expect(named.indexOf('data-page-header-title')).toBeLessThan(
      named.indexOf('data-page-header-date'),
    )
    const unnamed = html([sheet('a', '', { headerDate: '2026-12-03' })])
    expect(unnamed).not.toContain('data-page-header-date')
    expect(unnamed).not.toContain('data-page-header')
  })

  it('.4 prints no control that changes the name', () => {
    const header = html(three()).match(/<header[\s\S]*?<\/header>/)![0]
    expect(header).not.toMatch(/<(input|button|textarea|select)\b/)
    expect(header).not.toContain('contenteditable')
  })

  it('names a sub-page by its own heading only when it has a name', () => {
    const h = html([sheet('a', 'Root'), sheet('b', ''), sheet('c', 'Named sub')])
    expect(count(h, '<h2')).toBe(1)
    expect(h).toContain('Named sub')
    expect(h.match(/<h2[^>]*>/)![0]).toMatch(/text-base font-semibold/)
  })
})

describe('footer line in a printout (DSG-14602)', () => {
  it('.1 prints once, at the end of the last sheet only', () => {
    const h = html(three({ footer: 'Closing note' }))
    expect(count(h, 'Closing note')).toBe(1)
    const sheets = h.split('data-testid="print-sheet"').slice(1)
    expect(sheets[0]).not.toContain('data-page-footer')
    expect(sheets[1]).not.toContain('data-page-footer')
    expect(sheets[2]).toContain('data-page-footer')
    expect(sheets[2]!.indexOf('body of c')).toBeLessThan(sheets[2]!.indexOf('Closing note'))
  })

  it('.2 is in the sheet body, not in a margin or fixed position', () => {
    const f = html(three({ footer: 'Closing note' })).match(/<footer[^>]*>/)![0]
    expect(f).not.toMatch(/fixed|absolute|sticky|print:fixed|margin/)
  })

  it('.3 a page with no footer prints nothing at the end', () => {
    for (const footer of [undefined, null, '', '   ']) {
      const h = html(three({ footer }))
      expect(h).not.toContain('<footer')
      expect(h.trimEnd().endsWith('</article></div>')).toBe(true)
      expect(h).not.toContain('<hr')
    }
  })

  it('.4 adds no app name beside the footer', () => {
    const h = html(three({ footer: 'Closing note' }))
    const f = h.match(/<footer[\s\S]*?<\/footer>/)![0]
    expect(f.replace(/<[^>]+>/g, '')).toBe('Closing note')
  })

  it('.5 is printed at the page text size, not smaller', () => {
    const f = html(three({ footer: 'Closing note' })).match(/<footer[^>]*>/)![0]
    expect(f).toContain('text-base')
    expect(f).not.toMatch(/text-(xs|sm)/)
  })
})

describe('a page whose body opens with its own title (DSG-2803 rule 5 with DSG-14202.1)', () => {
  const withBody = (markdown: string) => [
    { id: 'a', title: 'Handbook', markdown, headerDate: '2026-12-03' } as Loaded,
  ]
  it('prints only the day above a body that opens with a heading of the same name', () => {
    const h = html(withBody('# Handbook\n\nText'))
    expect(h).toContain('data-page-header-date')
    expect(h).not.toContain('data-page-header-title')
    // The name comes from the body, so the header element itself does not carry it.
    expect(/<header[\s\S]*?<\/header>/.exec(h)![0]).not.toContain('Handbook')
  })
  it('prints name and day as before when the body opens with a paragraph', () => {
    const h = html(withBody('Intro text\n\n# Handbook'))
    expect(h).toContain('data-page-header-title')
    expect(h).toContain('data-page-header-date')
  })
  it('keeps the name when the opening heading is a different title', () => {
    expect(html(withBody('# Other'))).toContain('data-page-header-title')
  })
  it('prints nothing at the top when the heading matches and no day is set', () => {
    const h = html([{ id: 'a', title: 'Handbook', markdown: '## handbook  ##' } as Loaded])
    expect(h).not.toContain('data-page-header')
  })
})
