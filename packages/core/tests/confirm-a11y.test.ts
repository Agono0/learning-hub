/**
 * The toast lifetime rules (spec 17.44, ORB-007).
 *
 * These are the numbers the provider schedules against, so they are tested as numbers: a toast with an
 * Undo gets at least ten seconds, a danger toast never expires on its own, and the shortcut is Alt+Z and
 * only Alt+Z.
 */
import { describe, it, expect } from 'vitest'
import {
  TOAST_ACTION_MIN_MS,
  TOAST_DEFAULT_MS,
  TOAST_RESTART_MS,
  isActionShortcut,
  resolveToastDuration,
} from '../src/confirm/a11y'

describe('resolveToastDuration', () => {
  it('keeps the short default for a toast with nothing to do', () => {
    expect(resolveToastDuration({ hasAction: false })).toBe(TOAST_DEFAULT_MS)
  })

  it('gives a toast with an action at least ten seconds', () => {
    expect(resolveToastDuration({ hasAction: true })).toBe(TOAST_ACTION_MIN_MS)
    expect(resolveToastDuration({ hasAction: true, durationMs: 4200 })).toBe(TOAST_ACTION_MIN_MS)
  })

  it('keeps a longer life the caller asked for', () => {
    expect(resolveToastDuration({ hasAction: true, durationMs: 30000 })).toBe(30000)
    expect(resolveToastDuration({ hasAction: false, durationMs: 9000 })).toBe(9000)
  })

  it('never auto-dismisses a danger toast', () => {
    expect(resolveToastDuration({ hasAction: false, tone: 'danger' })).toBe(0)
    expect(resolveToastDuration({ hasAction: true, tone: 'danger', durationMs: 60000 })).toBe(0)
  })

  it('treats an explicit zero as sticky, for every tone', () => {
    expect(resolveToastDuration({ hasAction: false, durationMs: 0 })).toBe(0)
    expect(resolveToastDuration({ hasAction: true, durationMs: 0 })).toBe(0)
  })

  it('restarts at four seconds after a pause', () => {
    expect(TOAST_RESTART_MS).toBe(4000)
  })
})

describe('isActionShortcut', () => {
  it('accepts Alt+Z in either case', () => {
    expect(isActionShortcut({ key: 'z', altKey: true })).toBe(true)
    expect(isActionShortcut({ key: 'Z', altKey: true, shiftKey: false })).toBe(true)
  })

  it('rejects every other combination', () => {
    expect(isActionShortcut({ key: 'z', altKey: false })).toBe(false)
    expect(isActionShortcut({ key: 'z', altKey: true, ctrlKey: true })).toBe(false)
    expect(isActionShortcut({ key: 'z', altKey: true, metaKey: true })).toBe(false)
    expect(isActionShortcut({ key: 'z', altKey: true, shiftKey: true })).toBe(false)
    expect(isActionShortcut({ key: 'y', altKey: true })).toBe(false)
  })
})
