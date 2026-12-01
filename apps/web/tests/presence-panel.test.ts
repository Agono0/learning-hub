/** Server render and helpers for the presence panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { PresencePanel, PresenceStrip, presenceErrorKey } from '../src/components/PresencePanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')

describe('presenceErrorKey', () => {
  it('maps each refusal and falls back plainly', () => {
    expect(presenceErrorKey('not_found')).toBe('l9.presence.err.notFound')
    expect(presenceErrorKey('too_many_attempts')).toBe('l9.presence.err.wait')
    expect(presenceErrorKey('not_allowed')).toBe('l9.presence.err.notAllowed')
    expect(presenceErrorKey(undefined)).toBe('l9.presence.err.generic')
  })
})

describe('PresenceStrip', () => {
  it('names who is here and says how many more there are past the cap', () => {
    const out = html(
      React.createElement(PresenceStrip, {
        view: { listed: [{ alias: 'ann', hidden: false }], rest: 4, count: 5 },
        t,
      }),
    )
    expect(out).toContain('ann')
    expect(out).toContain(t.t('l9.presence.rest').replace('{n}', '4'))
    expect(out).toContain(t.t('l9.presence.count').replace('{n}', '5'))
  })

  it('says plainly when nobody else is here', () => {
    const out = html(
      React.createElement(PresenceStrip, { view: { listed: [], rest: 0, count: 0 }, t }),
    )
    expect(out).toContain(t.t('l9.presence.empty'))
  })
})

describe('PresencePanel', () => {
  it('renders nothing without a guild and its loading state with one', () => {
    expect(
      html(React.createElement(PresencePanel, { guildId: null, alias: 'ann', canModerate: false })),
    ).toBe('')
    const loading = html(
      React.createElement(PresencePanel, { guildId: 1, alias: 'ann', canModerate: false }),
    )
    expect(loading).toContain(t.t('l9.presence.title'))
    expect(loading).toContain(t.t('l9.presence.loading'))
  })

  it('mirrors in Arabic', () => {
    const ar = html(
      React.createElement(PresencePanel, {
        guildId: 1,
        alias: 'ann',
        canModerate: false,
        locale: 'ar',
      }),
    )
    expect(ar).toContain('dir="rtl"')
  })
})
