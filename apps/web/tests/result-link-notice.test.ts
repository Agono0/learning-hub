import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CATALOGS } from '@learning-hub/core/i18n/index'
import {
  ResultLinkNotice,
  type ResultLinkOutcomeView,
} from '../src/components/search/ResultLinkNotice'
import { createTranslator } from '@learning-hub/core/i18n/index'
const en = createTranslator('en').t

const t = (key: string, params: Record<string, string | number> = {}) =>
  Object.entries(params).reduce(
    (text, [name, value]) => text.replaceAll(`{${name}}`, String(value)),
    CATALOGS.en[key] ?? key,
  )

const base: ResultLinkOutcomeView = {
  state: 'gone',
  messageKey: 'collab.search.link.gone',
  openPath: null,
  showTitle: false,
  requestAccess: false,
  prefilledQuery: 'خطة الربع',
}

const html = (outcome: ResultLinkOutcomeView, title?: string, onRequestAccess?: () => void) =>
  renderToStaticMarkup(
    React.createElement(ResultLinkNotice, { outcome, title, t, onRequestAccess }),
  )

describe('what a dead link shows', () => {
  it('says the result is gone and offers the query back', () => {
    const markup = html(base)
    expect(markup).toContain('This result no longer exists.')
    expect(markup).toContain(`/search?q=${encodeURIComponent('خطة الربع')}`)
    expect(markup).toContain('dir="auto"')
  })

  it('names the title only when the server says the reader may see it', () => {
    const revoked = { ...base, state: 'revoked' as const, messageKey: 'collab.search.link.revoked' }
    expect(html({ ...revoked, showTitle: true }, 'Quarterly plan')).toContain('Quarterly plan')
    // Same state, no permission to name it: the message still shows, the title does not.
    const withheld = html(revoked, 'Quarterly plan')
    expect(withheld).not.toContain('Quarterly plan')
    const revokedHead = en('collab.search.link.revoked', { title: 'X' })
      .split('X')[0]
      .replace(/["“”]/g, '')
      .trim()
    expect(withheld).toContain(revokedHead)
  })

  it('shows no request button without a handler, even when the answer allows one', () => {
    const revoked = {
      ...base,
      state: 'revoked' as const,
      messageKey: 'collab.search.link.revoked',
      requestAccess: true,
    }
    expect(html(revoked, 'Quarterly plan')).not.toContain('Request access')
    expect(html(revoked, 'Quarterly plan', () => {})).toContain('Request access')
  })

  it('opens the page when the block moved', () => {
    const moved = {
      ...base,
      state: 'open-page' as const,
      messageKey: 'collab.search.link.block-gone',
      openPath: '/pages/pg-1',
    }
    const markup = html(moved)
    expect(markup).toContain(en('collab.search.link.block-gone'))
    expect(markup).toContain('href="/pages/pg-1"')
  })

  it('draws the notice with the app kit, not class names no stylesheet defines', () => {
    const revoked = {
      ...base,
      state: 'revoked' as const,
      messageKey: 'collab.search.link.revoked',
      requestAccess: true,
      openPath: '/pages/pg-1',
    }
    for (const outcome of [base, revoked]) {
      const markup = html(outcome, 'Quarterly plan', () => {})
      expect(markup).not.toContain('result-link-notice')
      expect(markup).toContain('role="status"')
    }
    // The actions are kit buttons: the gone state's link and the revoked state's request button.
    expect(html(base)).toMatch(/<a [^>]*class="[^"]*\S[^"]*"[^>]*href="\/search\?q=/)
    expect(html(revoked, 'Quarterly plan', () => {})).toMatch(/<button [^>]*class="[^"]*\S/)
  })
})
