/**
 * @file packages/core/tests/toasts.test.ts
 * @description How long a toast stays, and when it waits (spec 16.59 TMP-003).
 *
 * The cases follow the rules in order: the time scales with the text, focus and hover hold it, the
 * dismiss key is one key, an error persists, and a reader who asked for longer gets longer. Every case
 * passes its own elapsed time, so nothing waits.
 */

import { describe, expect, it } from 'vitest'
import {
  LONGER_FACTOR,
  READING_CHARS_PER_SECOND,
  TOAST_BASE_MS,
  TOAST_MAX_MS,
  TOAST_MIN_MS,
  elapseToast,
  isDismissKey,
  isHeld,
  pauseToast,
  readTimeMs,
  resumeToast,
  startToast,
  toastTiming,
} from '../src/time/toasts'

describe('TMP-003 toast and banner timing', () => {
  it('scales the time with how much there is to read', () => {
    const short = readTimeMs({ title: 'Saved' })
    const long = readTimeMs({ title: 'Saved', description: 'Your page was saved to the shelf.' })
    expect(short).toBeLessThan(long)
    expect(short).toBeGreaterThanOrEqual(TOAST_BASE_MS)
    expect(READING_CHARS_PER_SECOND).toBe(17)
  })

  it('never flashes past or camps on the screen', () => {
    const tiny = toastTiming({ title: 'Ok' })
    expect(tiny).toEqual({ durationMs: TOAST_MIN_MS, persistent: false })
    const huge = toastTiming({ title: 'x'.repeat(4_000) })
    expect(huge.durationMs).toBe(TOAST_MAX_MS)
  })

  it('gives a reader who asked for longer times a longer toast', () => {
    const text = { title: 'Saved', description: 'Your page was saved to the shelf.' }
    const normal = toastTiming(text)
    const longer = toastTiming(text, { longer: true })
    expect(longer.durationMs).toBe(Math.round(normal.durationMs * LONGER_FACTOR))
    expect(LONGER_FACTOR).toBe(1.5)
  })

  it('persists an error instead of timing it out', () => {
    expect(toastTiming({ title: 'Could not save' }, { tone: 'danger' })).toEqual({
      durationMs: 0,
      persistent: true,
    })
    expect(toastTiming({ title: 'Could not save' }, { tone: 'warning' }).persistent).toBe(false)
  })

  it('holds the toast while focus or hover is on it, and ages it otherwise', () => {
    const clock = startToast(toastTiming({ title: 'Saved' }))
    const held = pauseToast(clock)
    expect(isHeld(held)).toBe(true)
    const stillHeld = elapseToast(held, 60_000)
    expect(stillHeld.expired).toBe(false)
    expect(stillHeld.clock.remainingMs).toBe(clock.remainingMs)
    const released = resumeToast(held)
    expect(isHeld(released)).toBe(false)
    expect(elapseToast(released, 1_000).clock.remainingMs).toBe(clock.remainingMs - 1_000)
  })

  it('does not restart the clock when one hold ends while another is still on', () => {
    const clock = startToast({ durationMs: 5_000, persistent: false })
    const focused = pauseToast(clock)
    const focusedAndHovered = pauseToast(focused)
    const hoverEnded = resumeToast(focusedAndHovered)
    expect(isHeld(hoverEnded)).toBe(true)
    expect(elapseToast(hoverEnded, 5_000).expired).toBe(false)
    expect(isHeld(resumeToast(hoverEnded))).toBe(false)
  })

  it('expires once its time is up, and not before', () => {
    const clock = startToast({ durationMs: 5_000, persistent: false })
    expect(elapseToast(clock, 4_999)).toEqual({
      clock: { remainingMs: 1, holds: 0, persistent: false },
      expired: false,
    })
    expect(elapseToast(clock, 5_000).expired).toBe(true)
    expect(elapseToast(clock, 9_000).clock.remainingMs).toBe(0)
  })

  it('never expires a persistent toast, even when nothing holds it', () => {
    const clock = startToast({ durationMs: 0, persistent: true })
    expect(isHeld(clock)).toBe(true)
    expect(elapseToast(clock, 600_000)).toEqual({ clock, expired: false })
  })

  it('dismisses on one key', () => {
    expect(isDismissKey('Escape')).toBe(true)
    expect(isDismissKey('Enter')).toBe(false)
  })
})
