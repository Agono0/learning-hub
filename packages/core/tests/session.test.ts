/**
 * @file packages/core/tests/session.test.ts
 * @description The warning before a session ends (spec 16.59 TMP-002).
 *
 * The cases follow the rules in order: a warning two minutes before the end, a usable warning for a
 * short session, continuing by key, the draft kept, the announcement assertive, and the reader
 * returned to the page they were on. Every case passes its own clock, so nothing waits.
 */

import { describe, expect, it } from 'vitest'
import { createTranslator } from '../src/i18n'
import {
  MIN_WARNING_MS,
  SESSION_WARNING_MS,
  continueSession,
  expiryPlan,
  isContinueKey,
  restoreAfterSignIn,
  sessionExpiredMessage,
  sessionWarning,
  sessionWarningMessage,
  warningAtMs,
  type SessionWindow,
} from '../src/time/session'

const MINUTE = 60_000
const en = createTranslator('en')
const ar = createTranslator('ar')

/** A session that started at zero and runs for `minutes`. */
function session(minutes: number): SessionWindow {
  return { startedAtMs: 0, expiresAtMs: minutes * MINUTE }
}

describe('TMP-002 session expiry warnings', () => {
  it('warns two minutes before the session ends', () => {
    const window = session(30)
    expect(warningAtMs(window)).toBe(28 * MINUTE)
    expect(sessionWarning(window, 27 * MINUTE).show).toBe(false)
    expect(sessionWarning(window, 28 * MINUTE)).toEqual({ show: true, remainingMs: 2 * MINUTE })
  })

  it('warns half way through a short session, and from the start of one shorter than the floor', () => {
    expect(warningAtMs(session(1))).toBe(30_000)
    expect(warningAtMs(session(3))).toBe(90_000)
    const tiny = { startedAtMs: 0, expiresAtMs: 15_000 }
    expect(warningAtMs(tiny)).toBe(0)
    expect(sessionWarning(tiny, 0)).toEqual({ show: true, remainingMs: 15_000 })
    expect(MIN_WARNING_MS).toBe(20_000)
  })

  it('says nothing once the session has expired', () => {
    expect(sessionWarning(session(30), 30 * MINUTE)).toEqual({ show: false, remainingMs: 0 })
    expect(sessionWarning(session(30), 40 * MINUTE).show).toBe(false)
  })

  it('continues by key, keeping the reader where they are', () => {
    expect(isContinueKey('Enter')).toBe(true)
    expect(isContinueKey(' ')).toBe(true)
    expect(isContinueKey('Escape')).toBe(false)
    const window = session(30)
    const extended = continueSession(window, 29 * MINUTE)
    expect(extended).toEqual({ startedAtMs: 29 * MINUTE, expiresAtMs: 59 * MINUTE })
    expect(sessionWarning(extended, 29 * MINUTE).show).toBe(false)
  })

  it('lets a caller continue for a different length', () => {
    const extended = continueSession(session(30), 29 * MINUTE, 5 * MINUTE)
    expect(extended.expiresAtMs).toBe(34 * MINUTE)
  })

  it('keeps a draft and remembers the page when the session expires', () => {
    expect(expiryPlan({ draft: 'half an answer', path: '/pages/42' })).toEqual({
      keepDraft: true,
      restorePath: '/pages/42',
    })
    expect(expiryPlan({ draft: '   ', path: '/pages/42' })).toEqual({
      keepDraft: false,
      restorePath: '/pages/42',
    })
    expect(expiryPlan({ draft: null, path: null })).toEqual({ keepDraft: false, restorePath: null })
  })

  it('returns the reader to the same place after signing in', () => {
    expect(restoreAfterSignIn('/pages/42')).toBe('/pages/42')
    expect(restoreAfterSignIn(null)).toBe('/')
    expect(restoreAfterSignIn('  ')).toBe('/')
    expect(restoreAfterSignIn('https://example.test/steal')).toBe('/')
  })

  it('announces the warning assertively, in the reader language', () => {
    const warning = sessionWarningMessage(2 * MINUTE, en)
    expect(warning.politeness).toBe('assertive')
    expect(warning.text).toBe('Your session ends in 2 minutes. Continue to stay signed in.')
    expect(sessionWarningMessage(MINUTE, en).text).toBe(
      'Your session ends in 1 minute. Continue to stay signed in.',
    )
    const arabic = sessionWarningMessage(2 * MINUTE, ar)
    expect(arabic.text.startsWith('تنتهي جلستك')).toBe(true)
    expect(arabic.text).toContain('دقيقتين')
  })

  it('rounds a part minute up, so a warning never says zero minutes', () => {
    expect(sessionWarningMessage(1, en).text).toContain('1 minute')
    expect(sessionWarningMessage(61_000, en).text).toContain('2 minutes')
    expect(SESSION_WARNING_MS).toBe(2 * MINUTE)
  })

  it('tells the reader the draft was kept after an expiry', () => {
    const expired = sessionExpiredMessage(en)
    expect(expired.text).toBe('You were signed out. Your draft was kept.')
    expect(expired.politeness).toBe('assertive')
    expect(sessionExpiredMessage(ar).text).toContain('مسودتك')
  })
})
