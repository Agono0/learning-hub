/** Server render and helpers for the leave panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { ClosureNotice, GuildLeavePanel, leavingErrorKey } from '../src/components/GuildLeavePanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')

describe('leavingErrorKey', () => {
  it('maps each refusal and falls back plainly', () => {
    expect(leavingErrorKey('leaderless')).toBe('l9.leaving.err.leaderless')
    expect(leavingErrorKey('confirm_required')).toBe('l9.leaving.err.confirm')
    expect(leavingErrorKey('not_leader')).toBe('l9.leaving.err.notLeader')
    expect(leavingErrorKey(undefined)).toBe('l9.leaving.err.generic')
  })
})

describe('ClosureNotice', () => {
  it('states the member count and the window', () => {
    const out = html(
      React.createElement(ClosureNotice, {
        closure: {
          closedAt: Date.UTC(2026, 11, 1),
          noticeSentAt: Date.UTC(2026, 11, 1),
          memberCount: 4,
        },
        t,
      }),
    )
    expect(out).toContain('4')
    expect(out).toContain('30 days')
  })
})

describe('GuildLeavePanel', () => {
  it('renders nothing without a guild or without the right to act', () => {
    expect(
      html(
        React.createElement(GuildLeavePanel, { guildId: null, alias: 'lea', canModerate: true }),
      ),
    ).toBe('')
    expect(
      html(React.createElement(GuildLeavePanel, { guildId: 1, alias: 'ann', canModerate: false })),
    ).toBe('')
  })

  it('shows the confirmation before anything closes, and mirrors in Arabic', () => {
    const en = html(
      React.createElement(GuildLeavePanel, { guildId: 1, alias: 'lea', canModerate: true }),
    )
    expect(en).toContain(t.t('l9.leaving.title'))
    expect(en).toContain(t.t('l9.leaving.loading'))
    const ar = html(
      React.createElement(GuildLeavePanel, {
        guildId: 1,
        alias: 'lea',
        canModerate: true,
        locale: 'ar',
      }),
    )
    expect(ar).toContain('dir="rtl"')
  })
})
