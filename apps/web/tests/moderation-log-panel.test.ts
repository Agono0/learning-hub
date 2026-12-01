/** Server render and helpers for the moderation log panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  LogEntryRow,
  ModerationLogPanel,
  logErrorKey,
  type LogRow,
} from '../src/components/ModerationLogPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')
const row: LogRow = {
  id: 'ml_1',
  actorId: 'lea',
  actorRole: 'senior_moderator',
  targetKind: 'member',
  targetId: 'ann',
  kind: 'warn',
  reason: 'off topic',
  at: Date.UTC(2026, 11, 1, 9, 0),
}

describe('logErrorKey', () => {
  it('maps the refusal and falls back plainly', () => {
    expect(logErrorKey('not_moderator')).toBe('l9.modlog.err.notModerator')
    expect(logErrorKey(undefined)).toBe('l9.modlog.err.generic')
  })
})

describe('LogEntryRow', () => {
  it('words the action, names the actor and target, and keeps the reason', () => {
    const out = html(React.createElement(LogEntryRow, { row, t }))
    expect(out).toContain(t.t('l9.modlog.kind.warn'))
    expect(out).toContain('lea')
    expect(out).toContain('ann')
    expect(out).toContain('off topic')
  })
})

describe('ModerationLogPanel', () => {
  it('draws nothing without a group', () => {
    const out = html(React.createElement(ModerationLogPanel, { guildId: null, alias: 'ann' }))
    expect(out).toBe('')
  })

  it('states the boundary and shows no log while the server cannot verify a reader', () => {
    const out = html(React.createElement(ModerationLogPanel, { guildId: 1, alias: 'ann' }))
    expect(out).toContain(t.t('l9.modlog.title'))
    expect(out).toContain(t.t('l9.modlog.noAuthority'))
    expect(out).not.toContain(t.t('l9.modlog.loading'))
    expect(out).not.toContain(t.t('l9.modlog.snapshotRead'))
  })

  it('mirrors for Arabic', () => {
    const out = html(
      React.createElement(ModerationLogPanel, { guildId: 1, alias: 'ann', locale: 'ar' }),
    )
    expect(out).toContain('dir="rtl"')
  })
})
