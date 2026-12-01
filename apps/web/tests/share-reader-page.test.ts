/**
 * The share reader (spec 11 PRM-100): what a visitor holding a link sees. It is a reader, not
 * an editor: the page as text, where it came from, the page's own direction, and sign-in as the
 * only path to a comment. Nothing on it offers an anonymous comment box (rule 3).
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  ShareReaderMissing,
  ShareReaderPage,
  type ShareReaderView,
} from '../src/components/pages/ShareReader'

const t = createTranslator('en')
const ar = createTranslator('ar')
const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')

const view: ShareReaderView = {
  title: 'Handbook',
  workspaceName: 'Studio',
  text: ['First line', 'Second line'],
  direction: 'ltr',
  role: 'viewer',
  capabilities: ['page.read'],
}

describe('ShareReaderPage', () => {
  it('shows the title, the workspace it came from, and the page as text', () => {
    const out = html(React.createElement(ShareReaderPage, { view, t }))
    expect(out).toContain('Handbook')
    expect(out).toContain('Shared from Studio')
    expect(out).toContain('First line')
    expect(out).toContain('You can read this page. Nothing you do here is saved.')
    expect(out).toContain('data-motion="pages.share-reader"')
  })

  it('offers sign-in only for a link shared with comments, and never a comment box', () => {
    const viewer = html(React.createElement(ShareReaderPage, { view, t }))
    expect(viewer).not.toContain('Sign in to comment')
    const commenter = html(
      React.createElement(ShareReaderPage, { view: { ...view, role: 'commenter' }, t }),
    )
    expect(commenter).toContain('Sign in to comment')
    expect(commenter).toContain('href="/pair"')
    expect(commenter.toLowerCase()).not.toContain('textarea')
  })

  it('takes direction from the page language, not the visitor', () => {
    const rtlPage = html(
      React.createElement(ShareReaderPage, { view: { ...view, direction: 'rtl' }, t }),
    )
    expect(rtlPage).toContain('dir="rtl"')
    const arabic = html(
      React.createElement(ShareReaderPage, { view: { ...view, direction: 'rtl' }, t: ar }),
    )
    expect(arabic).toContain('dir="rtl"')
    expect(arabic).toContain('مشتركة من')
  })

  it('carries no sidebar, search field or breadcrumb', () => {
    const out = html(React.createElement(ShareReaderPage, { view, t }))
    expect(out).not.toContain('placeholder="Search')
    expect(out).not.toContain('aria-label="Breadcrumb')
  })

  it('says the page is empty rather than rendering nothing', () => {
    const out = html(React.createElement(ShareReaderPage, { view: { ...view, text: [] }, t }))
    expect(out).toContain('This page has no content yet.')
  })
})

describe('ShareReaderMissing', () => {
  it('answers one shape, and never says whether the page exists (rule 5)', () => {
    const out = html(React.createElement(ShareReaderMissing, { t }))
    expect(out).toContain('This link does not open a page')
    expect(out).toContain('turned off')
    expect(out).not.toContain('revoked')
  })
})
