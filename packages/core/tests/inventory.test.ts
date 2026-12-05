/**
 * @file packages/core/tests/inventory.test.ts
 * @description Every timeout in one table (spec 16.59 TMP-001).
 *
 * The cases follow the rules in order: the table covers the limits the spec names, each row says what
 * the reader can do about it, no warning is closer than twenty seconds, and the adjustable ones are
 * the ones a settings screen lists.
 */

import { describe, expect, it } from 'vitest'
import {
  MIN_WARNING_MS,
  TIMEOUTS,
  adjustableTimeouts,
  readerHasChoice,
  shortWarningIds,
  timeoutFor,
  warningTooShort,
} from '../src/time/inventory'

describe('TMP-001 time limit inventory', () => {
  it('covers the limits the spec names', () => {
    for (const id of ['session', 'toast', 'undo', 'authCode', 'autoLock']) {
      expect(timeoutFor(id)).not.toBeNull()
    }
    expect(timeoutFor('nope')).toBeNull()
  })

  it('says what the reader can do about each limit', () => {
    expect(readerHasChoice(TIMEOUTS.session!)).toBe(true)
    expect(readerHasChoice(TIMEOUTS.undo!)).toBe(false)
    expect(TIMEOUTS.session!.canTurnOff).toBe(false)
    expect(TIMEOUTS.toast!.canTurnOff).toBe(true)
  })

  it('keeps every warning at or above the twenty second floor', () => {
    expect(MIN_WARNING_MS).toBe(20_000)
    expect(shortWarningIds()).toEqual([])
    expect(warningTooShort({ ...TIMEOUTS.session!, warningMs: 5_000 })).toBe(true)
    expect(warningTooShort({ ...TIMEOUTS.toast!, warningMs: 0 })).toBe(false)
  })

  it('lists the adjustable limits for a settings screen, in order', () => {
    const ids = adjustableTimeouts().map((entry) => entry.id)
    expect(ids).toEqual(['authCode', 'autoLock', 'session', 'toast'])
  })
})
