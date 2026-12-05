/** Server render and helpers for the safeguarding panel. */
import React from 'react'
import { renderToString } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { createTranslator } from '@learning-hub/core/i18n/index'
import { SafeguardingPanel, checkState, checkStateKey } from '../src/components/SafeguardingPanel'
const en = createTranslator('en').t

const html = (el: React.ReactElement) => renderToString(el).replace(/<!-- -->/g, '')

describe('checkState', () => {
  it('reads done, expired and missing and maps each to its line', () => {
    expect(checkState(undefined, 1_000)).toBe('missing')
    expect(checkState({ completedAt: 500, expiresAt: null }, 1_000)).toBe('done')
    expect(checkState({ completedAt: 500, expiresAt: 2_000 }, 1_000)).toBe('done')
    expect(checkState({ completedAt: 500, expiresAt: 900 }, 1_000)).toBe('expired')
    expect(checkStateKey('done')).toBe('l9.safety.checkDone')
    expect(checkStateKey('expired')).toBe('l9.safety.checkExpired')
    expect(checkStateKey('missing')).toBe('l9.safety.checkMissing')
  })
})

describe('SafeguardingPanel', () => {
  it('says age is not verified and shows a real loading state', () => {
    const out = html(React.createElement(SafeguardingPanel, { alias: 'tutor' }))
    expect(out).toContain(en('l9.safety.age'))
    expect(out).toContain('Loading safeguarding')
  })

  it('mirrors in Arabic', () => {
    const t = createTranslator('ar')
    const out = renderToString(
      React.createElement(SafeguardingPanel, { alias: 'tutor', locale: 'ar' }),
    )
    expect(out).toContain('dir="rtl"')
    expect(out).toContain(t.t('l9.safety.title'))
  })
})
