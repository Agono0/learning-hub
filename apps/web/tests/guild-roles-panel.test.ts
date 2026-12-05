/** Server render and helpers for the guild roles panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  GuildRolesPanel,
  RoleRow,
  formatMuteEnd,
  roleErrorKey,
  rowActions,
} from '../src/components/GuildRolesPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')

describe('rowActions', () => {
  const leader = ['promote', 'demote', 'mute_member']
  const officer = ['mute_member']
  it('lets a leader promote or mute a member and step an officer down', () => {
    expect(rowActions(leader, 'lea', { alias: 'm', role: 'member' })).toEqual(['promote', 'mute'])
    expect(rowActions(leader, 'lea', { alias: 'o', role: 'officer' })).toEqual(['demote'])
  })
  it('gives an officer mute only, and never actions on themselves', () => {
    expect(rowActions(officer, 'off', { alias: 'm', role: 'member' })).toEqual(['mute'])
    expect(rowActions(officer, 'off', { alias: 'off', role: 'member' })).toEqual([])
    expect(rowActions([], 'm', { alias: 'x', role: 'member' })).toEqual([])
  })
})

describe('messages', () => {
  it('names the fix for the last leader and hides detail otherwise', () => {
    expect(t.t(roleErrorKey('last_leader'))).toContain('Promote someone')
    expect(t.t(roleErrorKey('forbidden'))).not.toMatch(/officer|leader/i)
    expect(roleErrorKey(undefined)).toBe('l9.roles.err.generic')
  })
  it('formats a mute end in UTC', () => {
    expect(formatMuteEnd(Date.UTC(2026, 0, 2, 3, 4))).toBe('2026-01-02 03:04 UTC')
  })
})

describe('rendering', () => {
  it('renders a row with only the allowed buttons', () => {
    const out = html(
      React.createElement(RoleRow, {
        row: { alias: 'sam', role: 'member' },
        actions: ['mute'],
        t,
        onAct: () => {},
      }),
    )
    expect(out).toContain('Mute 1 hour')
    expect(out).not.toContain('Make officer')
  })
  it('renders loading, and nothing without a guild', () => {
    expect(html(React.createElement(GuildRolesPanel, { guildId: 1, alias: 'a' }))).toContain(
      'Loading roles',
    )
    expect(html(React.createElement(GuildRolesPanel, { guildId: null, alias: 'a' }))).toBe('')
  })
  it('mirrors in Arabic', () => {
    const out = renderToString(
      React.createElement(GuildRolesPanel, { guildId: 1, alias: 'a', locale: 'ar' }),
    )
    expect(out).toContain('dir="rtl"')
    expect(out).toContain('الأدوار')
  })
})
