/** Server render and helpers for the limits panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import {
  LimitRow,
  SocialLimitsPanel,
  limitErrorKey,
  usedLine,
  type Counter,
} from '../src/components/SocialLimitsPanel'

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')
const t = createTranslator('en')
const counter: Counter = {
  action: 'question',
  used: 7,
  limit: 20,
  resetsAt: Date.UTC(2026, 11, 1, 10, 0),
  liftedUntil: null,
}

describe('limitErrorKey', () => {
  it('maps the refusal and falls back plainly', () => {
    expect(limitErrorKey('lift_reason_required')).toBe('l9.limits.err.reason')
    expect(limitErrorKey(undefined)).toBe('l9.limits.err.generic')
  })
})

describe('usedLine', () => {
  it('words the used count against the limit', () => {
    expect(usedLine(counter, t)).toContain('7')
    expect(usedLine(counter, t)).toContain('20')
  })
})

describe('LimitRow', () => {
  it('names the action, the count and the reset time', () => {
    const out = html(React.createElement(LimitRow, { counter, t }))
    expect(out).toContain(t.t('l9.limits.action.question'))
    expect(out).toContain(t.t('l9.limits.resets'))
  })
})

describe('SocialLimitsPanel', () => {
  it('shows a real loading state', () => {
    const out = html(
      React.createElement(SocialLimitsPanel, { guildId: 1, alias: 'ann', canModerate: false }),
    )
    expect(out).toContain(t.t('l9.limits.title'))
    expect(out).toContain(t.t('l9.limits.loading'))
  })

  it('mirrors for Arabic', () => {
    const out = html(
      React.createElement(SocialLimitsPanel, {
        guildId: 1,
        alias: 'ann',
        canModerate: true,
        locale: 'ar',
      }),
    )
    expect(out).toContain('dir="rtl"')
  })
})
