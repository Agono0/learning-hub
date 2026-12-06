import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { stripIsolates } from '@learning-hub/core/i18n/isolate'
import { findInBlocks } from '@learning-hub/core/search/page-find'
import { PageFindBar } from '../src/components/search/PageFindBar'
import { copy } from './support/copy'

// The app's own translator, not a stub that replaces `{name}`: the count line is a plural block in
// Arabic, and a stub that cannot select a form renders the ICU text itself onto the screen.
const make = (locale: 'en' | 'ar') => createTranslator(locale).t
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
    expect(html).toContain(copy('collab.find.countCollapsed', { count: 3 }))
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
    // Three matches in a page with collapsed blocks: the few form, then the collapsed note. The
    // isolates around the number are the product's, so they come off before the words are compared.
    const html = stripIsolates(render('plan', { locale: 'ar' }))
    expect(html).toContain('3 نتائج في هذه الصفحة، بما فيها الكتل المطوية')
    expect(html).not.toMatch(/\{[a-zA-Z]+\s*,/)
  })
})
