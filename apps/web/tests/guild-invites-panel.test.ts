/**
 * Server render of the guild invites panel plus its pure helpers: states, RTL direction, one
 * message for every bad code, and the once-only code notice.
 */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  GuildInvitesPanel,
  InviteListItem,
  joinMessage,
  tidyCode,
  type InviteRow,
} from '../src/components/GuildInvitesPanel'

const clean = (h: string) => h.replace(/<!-- -->/g, '')
const t = createTranslator('en')
const row = (over: Partial<InviteRow> = {}): InviteRow => ({
  id: 'i1',
  expiresAt: 0,
  usedCount: 1,
  maxUses: 3,
  role: 'member',
  state: 'active',
  ...over,
})

describe('joinMessage', () => {
  it('gives one message for any bad code and distinct ones for each outcome', () => {
    expect(joinMessage(t, 'not_found')).toBe('That code did not work. Check it and try again.')
    expect(joinMessage(t, { result: 'joined', guildId: 1 })).toBe('You joined the guild.')
    expect(joinMessage(t, { result: 'waiting', position: 2 })).toContain('waiting list')
    expect(joinMessage(t, { result: 'pending' })).toContain('request was sent')
  })
  it('translates to Arabic', () => {
    expect(joinMessage(createTranslator('ar'), 'not_found')).toContain('الرمز')
  })
})

describe('tidyCode', () => {
  it('drops spaces and dashes and upper cases', () => {
    expect(tidyCode(' ab-cd 23 ')).toBe('ABCD23')
  })
})

describe('GuildInvitesPanel', () => {
  it('renders the join form with a labelled input and a polite status line', () => {
    const out = clean(
      renderToString(
        React.createElement(GuildInvitesPanel, { guildId: null, alias: 'sam', canManage: false }),
      ),
    )
    expect(out).toContain('Join with a code')
    expect(out).toContain('Invite code')
    expect(out).toContain('aria-live="polite"')
    expect(out).not.toContain('Your invites')
  })
  it('shows the manage section with a loading state for a leader', () => {
    const out = clean(
      renderToString(
        React.createElement(GuildInvitesPanel, { guildId: 1, alias: 'lea', canManage: true }),
      ),
    )
    expect(out).toContain('Your invites')
    expect(out).toContain('Loading invites')
  })
  it('mirrors in Arabic', () => {
    const out = renderToString(
      React.createElement(GuildInvitesPanel, {
        guildId: null,
        alias: 'sam',
        canManage: false,
        locale: 'ar',
      }),
    )
    expect(out).toContain('dir="rtl"')
    expect(out).toContain('انضم برمز')
  })
})

describe('InviteListItem', () => {
  it('shows uses left and a revoke action only while active', () => {
    const active = clean(
      renderToString(React.createElement(InviteListItem, { row: row(), t, onRevoke: () => {} })),
    )
    expect(active).toContain('2 of 3 uses left')
    expect(active).toContain('Revoke')
    const dead = clean(
      renderToString(
        React.createElement(InviteListItem, {
          row: row({ state: 'revoked' }),
          t,
          onRevoke: () => {},
        }),
      ),
    )
    expect(dead).not.toContain('<button')
    expect(dead).toContain('Revoked')
  })
})
