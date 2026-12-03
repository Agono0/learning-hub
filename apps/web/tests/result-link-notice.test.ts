import React from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { CATALOGS } from '@learning-hub/core/i18n/index'
import {
  ResultLinkNotice,
  type ResultLinkOutcomeView,
} from '../src/components/search/ResultLinkNotice'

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
    expect(withheld).toContain('You no longer have access to')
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
    expect(markup).toContain('That part of the page was removed')
    expect(markup).toContain('href="/pages/pg-1"')
  })
})
