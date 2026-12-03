/** Server render and helpers for the guild waiting list panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  GuildWaitlistPanel,
  WaitlistRow,
  waitlistErrorKey,
} from '../src/components/GuildWaitlistPanel'
const en = createTranslator('en').t

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')

describe('waitlistErrorKey', () => {
  it('maps each refusal and falls back plainly', () => {
    expect(waitlistErrorKey('needs_request')).toBe('l9.waitlist.err.needsRequest')
    expect(waitlistErrorKey('full')).toBe('l9.waitlist.err.full')
    expect(waitlistErrorKey('not_offered')).toBe('l9.waitlist.err.notOffered')
    expect(waitlistErrorKey('forbidden')).toBe('l9.waitlist.err.forbidden')
    expect(waitlistErrorKey('bad_limit')).toBe('l9.waitlist.err.badLimit')
    expect(waitlistErrorKey(undefined)).toBe('l9.waitlist.err.generic')
  })
})

describe('WaitlistRow', () => {
  it('numbers the place and marks an offer', () => {
    const plain = html(
      React.createElement(WaitlistRow, {
        row: { alias: 'cat', joinedAt: 1, offeredAt: null, position: 2 },
        t,
      }),
    )
    expect(plain).toContain('3. cat')
    expect(plain).not.toContain('offered')

    const offered = html(
      React.createElement(WaitlistRow, {
        row: { alias: 'dan', joinedAt: 2, offeredAt: 99, position: 0 },
        t,
      }),
    )
    expect(offered).toContain('1. dan')
    expect(offered).toContain('offered')
  })
})

describe('GuildWaitlistPanel', () => {
  it('shows its intro and a real loading state, and nothing without a guild', () => {
    const out = html(
      React.createElement(GuildWaitlistPanel, { guildId: 1, alias: 'a', canManage: false }),
    )
    expect(out).toContain(en('l9.waitlist.intro'))
    expect(out).toContain('Loading the waiting list')
    expect(
      html(
        React.createElement(GuildWaitlistPanel, { guildId: null, alias: 'a', canManage: false }),
      ),
    ).toBe('')
  })

  it('mirrors in Arabic', () => {
    const out = renderToString(
      React.createElement(GuildWaitlistPanel, {
        guildId: 1,
        alias: 'a',
        canManage: true,
        locale: 'ar',
      }),
    )
    expect(out).toContain('dir="rtl"')
    expect(out).toContain('قائمة الانتظار')
  })
})
