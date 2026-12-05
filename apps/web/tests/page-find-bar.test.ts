import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CATALOGS } from '@learning-hub/core/i18n/index'
import { findInBlocks } from '@learning-hub/core/search/page-find'
import { PageFindBar } from '../src/components/search/PageFindBar'

const make =
  (locale: 'en' | 'ar') =>
  (key: string, params: Record<string, string | number> = {}) =>
    Object.entries(params).reduce(
      (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
      CATALOGS[locale][key] ?? key,
    )
const noop = () => {}
const blocks = [
  { id: 'b1', text: 'plan one plan two' },
  { id: 'b2', text: 'plan three', collapsed: true },
]
const render = (
  query: string,
  opts: { loading?: boolean; locale?: 'en' | 'ar'; current?: number } = {},
) =>
  renderToStaticMarkup(
    React.createElement(PageFindBar, {
      query,
      result: findInBlocks(blocks, query, { loading: opts.loading }),
      current: opts.current ?? -1,
      ignoreDiacritics: false,
      t: make(opts.locale ?? 'en'),
      onQuery: noop,
      onNext: noop,
      onPrevious: noop,
      onToggleDiacritics: noop,
      onClose: noop,
    }),
  )

describe('the find bar', () => {
  it('states the count, the position and the collapsed note', () => {
    const html = render('plan', { current: 1 })
    expect(html).toContain('3 matches in this page, including collapsed blocks')
    expect(html).toContain('(2 / 3)')
    expect(html).toContain('dir="auto"')
  })
  it('says it is searching what is loaded while loading', () => {
    expect(render('plan', { loading: true })).toContain('Searching what is loaded so far')
  })
  it('disables next and previous with no match and says so', () => {
    const html = render('zzz')
    expect(html).toContain('No matches in this page')
    expect(html.match(/disabled=""/g)?.length).toBe(2)
  })
  it('localizes to Arabic', () => {
    expect(render('plan', { locale: 'ar' })).toContain('نتيجة في هذه الصفحة')
  })
})
