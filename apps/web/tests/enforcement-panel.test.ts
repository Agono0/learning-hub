/** Server render and helpers for the enforcement panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  ActionRow,
  EnforcementPanel,
  enforceErrorKey,
  irreversibleNote,
  type ActionView,
} from '../src/components/EnforcementPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')
const action: ActionView = {
  id: 'en_1',
  target: 'ann',
  kind: 'suspend',
  reason: 'repeat',
  appliedBy: 'lea',
  expiresAt: Date.UTC(2026, 11, 2, 9, 0),
  appealState: 'none',
  liftedAt: null,
  createdAt: Date.UTC(2026, 11, 1, 9, 0),
  state: 'active',
  appealBody: null,
}

describe('enforceErrorKey', () => {
  it('maps each refusal and falls back plainly', () => {
    expect(enforceErrorKey('self_review')).toBe('l9.enforce.err.selfReview')
    expect(enforceErrorKey('irreversible')).toBe('l9.enforce.err.irreversible')
    expect(enforceErrorKey('expiry_required')).toBe('l9.enforce.err.expiry')
    expect(enforceErrorKey('already_appealed')).toBe('l9.enforce.err.alreadyAppealed')
    expect(enforceErrorKey(undefined)).toBe('l9.enforce.err.generic')
  })
})

describe('irreversibleNote', () => {
  it('speaks only for a removal', () => {
    expect(irreversibleNote('remove_content')).toBe('l9.enforce.irreversible')
    expect(irreversibleNote('warn')).toBeNull()
  })
})

describe('ActionRow', () => {
  it('states the expiry, the reason, and offers an appeal with its form', () => {
    const out = html(
      React.createElement(ActionRow, {
        action,
        t,
        canAppealHere: true,
        busy: false,
        onAppeal: () => {},
      }),
    )
    expect(out).toContain(t.t('l9.enforce.kind.suspend'))
    expect(out).toContain(t.t('l9.enforce.endsAt'))
    expect(out).toContain('repeat')
    expect(out).toContain(t.t('l9.enforce.appeal'))
  })

  it('offers no appeal on a warning', () => {
    const out = html(
      React.createElement(ActionRow, {
        action: { ...action, kind: 'warn', expiresAt: null },
        t,
        canAppealHere: true,
        busy: false,
        onAppeal: () => {},
      }),
    )
    expect(out).toContain(t.t('l9.enforce.noEnd'))
    expect(out).not.toContain(t.t('l9.enforce.appealBody'))
  })
})

describe('EnforcementPanel', () => {
  it('draws nothing without a group', () => {
    const out = html(
      React.createElement(EnforcementPanel, { guildId: null, alias: 'ann', canModerate: false }),
    )
    expect(out).toBe('')
  })

  it('shows a real loading state', () => {
    const out = html(
      React.createElement(EnforcementPanel, { guildId: 1, alias: 'ann', canModerate: true }),
    )
    expect(out).toContain(t.t('l9.enforce.title'))
    expect(out).toContain(t.t('l9.enforce.loading'))
  })

  it('mirrors for Arabic', () => {
    const out = html(
      React.createElement(EnforcementPanel, {
        guildId: 1,
        alias: 'ann',
        canModerate: true,
        locale: 'ar',
      }),
    )
    expect(out).toContain('dir="rtl"')
  })
})
