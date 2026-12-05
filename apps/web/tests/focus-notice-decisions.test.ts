/**
 * The notice decisions the focus screen asks for, against the real core modules.
 *
 * AMB-3200 to AMB-3205. Each case here is a question `FocusLifecycle` used to answer inline; the
 * answers must not change when they come from `packages/core/src/notifications/*`. The two edge
 * cases worth naming: a notice that stopped being relevant is dropped even outside the quiet
 * window (which `onDue` alone does not say), and a shared device gets the away notice without the
 * session length.
 */
import { describe, expect, it } from 'vitest'
import {
  noticeOnReturn,
  breakEndShown,
  cueAllowed,
  dndOn,
  dueNow,
  recordsSessionEnd,
} from '../src/lib/focus-notice-decisions'

const window = (enabled: boolean, startMin = 22 * 60, endMin = 7 * 60) => ({
  enabled,
  startMin,
  endMin,
})

describe('do not disturb', () => {
  it('is off unless the session turned it on', () => {
    expect(dndOn(undefined)).toBe(false)
    expect(dndOn(false)).toBe(false)
    expect(dndOn(true)).toBe(true)
  })
})

describe('a cue', () => {
  it('plays when nothing stops it', () => {
    expect(cueAllowed({ dnd: false, window: window(false), minute: 600 })).toBe(true)
  })

  it('is quieted by do not disturb', () => {
    expect(cueAllowed({ dnd: true, window: window(false), minute: 600 })).toBe(false)
  })

  it('is dropped inside the quiet window, not held', () => {
    expect(cueAllowed({ dnd: false, window: window(true), minute: 23 * 60 })).toBe(false)
    // The window wraps midnight: 02:00 is inside, 12:00 is not.
    expect(cueAllowed({ dnd: false, window: window(true), minute: 2 * 60 })).toBe(false)
    expect(cueAllowed({ dnd: false, window: window(true), minute: 12 * 60 })).toBe(true)
  })
})

describe('a notice that is due', () => {
  it('shows now outside the window', () => {
    expect(
      dueNow({ kind: 'session-end', window: window(true), minute: 12 * 60, stillRelevant: true }),
    ).toBe('now')
  })

  it('is held inside the window while it still matters', () => {
    expect(
      dueNow({ kind: 'session-end', window: window(true), minute: 23 * 60, stillRelevant: true }),
    ).toBe('held')
  })

  it('is dropped once it stopped mattering, window or no window', () => {
    expect(
      dueNow({ kind: 'session-end', window: window(false), minute: 12 * 60, stillRelevant: false }),
    ).toBe('dropped')
    expect(
      dueNow({ kind: 'session-end', window: window(true), minute: 23 * 60, stillRelevant: false }),
    ).toBe('dropped')
  })

  it('never holds a security notice', () => {
    expect(
      dueNow({ kind: 'security', window: window(true), minute: 23 * 60, stillRelevant: true }),
    ).toBe('now')
  })
})

describe('the break end line', () => {
  it('shows when break end is on and the window is closed', () => {
    expect(breakEndShown({ breakEndEnabled: true, window: window(false), minute: 600 })).toBe(true)
  })

  it('does not show when the user switched break end off', () => {
    expect(breakEndShown({ breakEndEnabled: false, window: window(false), minute: 600 })).toBe(
      false,
    )
  })

  it('is held inside the quiet window', () => {
    expect(breakEndShown({ breakEndEnabled: true, window: window(true), minute: 23 * 60 })).toBe(
      false,
    )
  })
})

describe('the notice on return', () => {
  const away = {
    viewVisibleAtEnd: false,
    endedByUser: false,
    discarded: false,
    alreadyShown: false,
    sharedDevice: false,
    focusedMinutes: 24.6,
  }

  it('names the length, rounded', () => {
    expect(noticeOnReturn(away)).toEqual({ minutes: 25 })
  })

  it('carries no length on a shared device', () => {
    expect(noticeOnReturn({ ...away, sharedDevice: true })).toEqual({ minutes: null })
  })

  it('is absent when the view was visible, the user ended it, or it was a discard', () => {
    expect(noticeOnReturn({ ...away, viewVisibleAtEnd: true })).toBeNull()
    expect(noticeOnReturn({ ...away, endedByUser: true })).toBeNull()
    expect(noticeOnReturn({ ...away, discarded: true })).toBeNull()
  })

  it('never shows twice', () => {
    expect(noticeOnReturn({ ...away, alreadyShown: true })).toBeNull()
  })
})

describe('recording a session end', () => {
  it('only when the view is not visible, and only once', () => {
    expect(recordsSessionEnd({ viewVisible: false, alreadySent: false })).toBe(true)
    expect(recordsSessionEnd({ viewVisible: true, alreadySent: false })).toBe(false)
    expect(recordsSessionEnd({ viewVisible: false, alreadySent: true })).toBe(false)
  })
})
