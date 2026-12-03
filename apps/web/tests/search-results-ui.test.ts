import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CATALOGS } from '@learning-hub/core/i18n/index'
import { SearchResultRow, type SearchResultView } from '../src/components/search/SearchResultRow'
import {
  ResultSenderNotice,
  SearchResultsToolbar,
} from '../src/components/search/SearchResultsToolbar'
import { createTranslator } from '@learning-hub/core/i18n/index'
const en = createTranslator('en').t

const t = (k: string, params?: Record<string, string | number>) => {
  const template = CATALOGS.en[k] ?? k
  if (!params) return template
  return template.replace(/\{(\w+)\}/g, (m, name: string) =>
    params[name] === undefined ? m : String(params[name]),
  )
}

const result = (over: Partial<SearchResultView> = {}): SearchResultView => ({
  pageId: 'p-1',
  blockId: 'b-7',
  title: 'Fractions',
  snippet: 'a half is one of two equal parts',
  canShare: true,
  canCopy: true,
  ...over,
})

const render = (node: React.ReactElement) => renderToStaticMarkup(node)

describe('SearchResultRow', () => {
  it('links the title to the block, not to the query', () => {
    const html = render(
      React.createElement(SearchResultRow, { result: result(), query: 'frac', t }),
    )
    expect(html).toContain('/search/result?')
    expect(html).toContain('kind=block')
    expect(html).toContain('p-1%23b-7')
  })

  it('offers copy and share when the rules allow both', () => {
    const html = render(React.createElement(SearchResultRow, { result: result(), query: 'q', t }))
    expect(html).toContain('Copy snippet')
    expect(html).toContain('Share')
  })

  it('hides share when the page may not be shared (COL-434 rule 5)', () => {
    const html = render(
      React.createElement(SearchResultRow, {
        result: result({ canShare: false }),
        query: 'q',
        t,
      }),
    )
    expect(html).not.toContain('>Share<')
    expect(html).toContain('Copy snippet')
  })

  it('hides copy when the page is gone (COL-431 rule 5)', () => {
    const html = render(
      React.createElement(SearchResultRow, {
        result: result({ canCopy: false }),
        query: 'q',
        t,
      }),
    )
    expect(html).not.toContain('Copy snippet')
    expect(html).toContain('Share')
  })

  it('keeps user text direction-safe and the targets thumb-sized', () => {
    const html = render(
      React.createElement(SearchResultRow, {
        result: result({ title: 'كسور', snippet: 'نصف' }),
        query: 'q',
        t,
      }),
    )
    expect(html).toContain('dir="auto"')
    expect(html).toContain('min-h-11')
  })
})

describe('SearchResultsToolbar', () => {
  it('shows the row count, the left-out count and the four formats', () => {
    const html = render(
      React.createElement(SearchResultsToolbar, {
        rowCount: 3,
        leftOutCount: 2,
        format: 'markdown',
        t,
      }),
    )
    expect(html).toContain('Rows: 3')
    expect(html).toContain('2 more rows are not in this file')
    for (const name of ['Markdown', 'JSON', 'HTML', 'PDF']) expect(html).toContain(name)
    expect(html).toContain('Ask about these results')
  })

  it('says nothing about left-out rows when there are none', () => {
    const html = render(
      React.createElement(SearchResultsToolbar, {
        rowCount: 2,
        leftOutCount: 0,
        format: 'json',
        t,
      }),
    )
    expect(html).not.toContain(en('collab.search.export.left-out', { count: 1 }))
  })
})

describe('ResultSenderNotice', () => {
  it('tells the sender when the recipient could not open it', () => {
    const html = render(
      React.createElement(ResultSenderNotice, {
        outcome: {
          state: 'needs-access',
          messageKey: 'collab.search.share.needs-access',
          workspaceName: 'Algebra',
          requestAccess: true,
        },
        recipientName: 'Nour',
        t,
      }),
    )
    expect(html).toContain('Nour could not open the result you shared.')
    expect(html).toContain('role="status"')
  })

  it('shows nothing when the link opened', () => {
    const html = render(
      React.createElement(ResultSenderNotice, {
        outcome: {
          state: 'opens',
          messageKey: 'collab.search.share.open',
          workspaceName: null,
          requestAccess: false,
        },
        recipientName: 'Nour',
        t,
      }),
    )
    expect(html).toBe('')
  })

  it('says the page is gone rather than blaming access', () => {
    const html = render(
      React.createElement(ResultSenderNotice, {
        outcome: {
          state: 'gone',
          messageKey: 'collab.search.share.gone',
          workspaceName: null,
          requestAccess: false,
        },
        recipientName: 'Nour',
        t,
      }),
    )
    expect(html).toContain('the page is gone')
  })
})
