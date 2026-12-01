/**
 * @file packages/core/tests/codes.test.ts
 * @description A one time code that shows its clock and can be resent (spec 16.59 TMP-005).
 *
 * The cases follow the rules in order: the countdown in text, resend after thirty seconds, a paste that
 * survives spaces and dashes, sparse screen reader updates, and the longer window.
 */

import { describe, expect, it } from 'vitest'
import {
  CODE_ANNOUNCE_EVERY_MS,
  CODE_RESEND_AFTER_MS,
  CODE_WINDOW_MS,
  LONGER_CODE_WINDOW_MS,
  canResend,
  cleanPastedCode,
  codeCountdown,
  codeRemaining,
  codeWindow,
  isCompleteCode,
  shouldAnnounceCountdown,
} from '../src/time/codes'

describe('TMP-005 timed one time codes', () => {
  it('shows the countdown as text', () => {
    expect(codeCountdown(10 * 60_000)).toBe('10m')
    expect(codeCountdown(9 * 60_000 + 30_000)).toBe('9m 30s')
    expect(codeCountdown(45_000)).toBe('45s')
    expect(codeCountdown(0)).toBe('Expired')
    expect(codeCountdown(-5)).toBe('Expired')
  })

  it('opens resend after thirty seconds', () => {
    expect(CODE_RESEND_AFTER_MS).toBe(30_000)
    expect(canResend(1_000, 1_000 + CODE_RESEND_AFTER_MS - 1)).toBe(false)
    expect(canResend(1_000, 1_000 + CODE_RESEND_AFTER_MS)).toBe(true)
  })

  it('counts down from the window it was given, and offers a longer one', () => {
    expect(codeWindow()).toBe(CODE_WINDOW_MS)
    expect(codeWindow(true)).toBe(LONGER_CODE_WINDOW_MS)
    expect(codeRemaining(0, 60_000)).toBe(CODE_WINDOW_MS - 60_000)
    expect(codeRemaining(0, CODE_WINDOW_MS + 1)).toBe(0)
  })

  it('cleans a pasted code, and says when it is complete', () => {
    expect(cleanPastedCode(' 123 456 ')).toBe('123456')
    expect(cleanPastedCode('123-456')).toBe('123456')
    expect(cleanPastedCode('your code is 123456')).toBe('123456')
    expect(isCompleteCode('123 456')).toBe(true)
    expect(isCompleteCode('12345')).toBe(false)
    expect(isCompleteCode('1234', 4)).toBe(true)
  })

  it('announces sparsely, and always in the last ten seconds', () => {
    expect(CODE_ANNOUNCE_EVERY_MS).toBe(30_000)
    expect(shouldAnnounceCountdown(null, 5 * 60_000, 0)).toBe(true)
    expect(shouldAnnounceCountdown(0, 5 * 60_000, 10_000)).toBe(false)
    expect(shouldAnnounceCountdown(0, 5 * 60_000, 30_000)).toBe(true)
    expect(shouldAnnounceCountdown(0, 9_000, 1_000)).toBe(true)
  })
})
