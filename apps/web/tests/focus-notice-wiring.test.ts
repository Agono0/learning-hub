/**
 * The focus screen asks the core notification modules, and no longer answers for itself.
 *
 * This is the test that fails on the old inline version: it asserts each core rule module is the
 * thing being consulted, which the inline code never did, and it reads `FocusLifecycle.tsx` to
 * prove the screen goes through the gate instead of calling the older helpers directly.
 */
import { describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const WEB = resolve(dirname(fileURLToPath(import.meta.url)), '..')

const calls = {
  duringSession: vi.fn(() => ({ shown: 'normal' as const })),
  isQuiet: vi.fn(() => false),
  onDue: vi.fn(() => ({ shown: 'now' as const })),
  onReturn: vi.fn(() => ({ shown: true, text: 'x', actions: [], push: false as const })),
  duringBreak: vi.fn(() => ({ shown: true, heldUntilBreakEnds: false })),
  sessionEndNotice: vi.fn(() => true),
  defaultDnd: vi.fn(() => false as const),
}

vi.mock('@learning-hub/core/notifications/dnd', () => ({
  defaultDnd: calls.defaultDnd,
  duringSession: calls.duringSession,
}))
vi.mock('@learning-hub/core/notifications/quiet-hours', () => ({
  isQuiet: calls.isQuiet,
  onDue: calls.onDue,
}))
vi.mock('@learning-hub/core/notifications/away-notice', () => ({ onReturn: calls.onReturn }))
vi.mock('@learning-hub/core/notifications/break-notices', () => ({
  duringBreak: calls.duringBreak,
}))
vi.mock('@learning-hub/core/notifications/catalogue', () => ({
  sessionEndNotice: calls.sessionEndNotice,
}))

const { noticeOnReturn, breakEndShown, cueAllowed, dndOn, dueNow, recordsSessionEnd } =
  await import('../src/lib/focus-notice-decisions')

const window = { enabled: true, startMin: 22 * 60, endMin: 7 * 60 }

describe('the gate consults the rule modules', () => {
  it('asks dnd.ts whether a chime is quieted, in its own shape', () => {
    cueAllowed({ dnd: true, window, minute: 600 })
    expect(calls.duringSession).toHaveBeenCalledWith({
      dnd: true,
      kind: 'chime',
      suppressBreakReminders: false,
    })
    expect(dndOn(undefined)).toBe(false)
    expect(calls.defaultDnd).toHaveBeenCalled()
  })

  it('asks quiet-hours.ts for the window and the timing, in its own shape', () => {
    dueNow({ kind: 'session-end', window, minute: 600, stillRelevant: true })
    expect(calls.isQuiet).toHaveBeenCalledWith(
      { enabled: true, startMinute: 22 * 60, endMinute: 7 * 60 },
      600,
    )
    expect(calls.onDue).toHaveBeenCalledWith({
      kind: 'session-end',
      quiet: false,
      stillRelevant: true,
    })
  })

  it('asks break-notices.ts whether the break end line is allowed', () => {
    breakEndShown({ breakEndEnabled: true, window, minute: 600 })
    expect(calls.duringBreak).toHaveBeenCalledWith({ kind: 'break-end', breakEndEnabled: true })
  })

  it('asks away-notice.ts whether the return notice exists', () => {
    noticeOnReturn({
      viewVisibleAtEnd: false,
      endedByUser: false,
      discarded: false,
      alreadyShown: false,
      sharedDevice: false,
      focusedMinutes: 10,
    })
    expect(calls.onReturn).toHaveBeenCalledWith({
      endedWhileAway: true,
      endedByUser: false,
      discarded: false,
      sharedDevice: false,
      minutes: 10,
    })
  })

  it('asks catalogue.ts whether a session end notice is recorded', () => {
    recordsSessionEnd({ viewVisible: false, alreadySent: false })
    expect(calls.sessionEndNotice).toHaveBeenCalledWith({
      viewVisible: false,
      alreadySent: false,
    })
  })
})

describe('the screen goes through the gate', () => {
  const source = readFileSync(
    join(WEB, 'src', 'components', 'focus', 'FocusLifecycle.tsx'),
    'utf8',
  )

  it('calls the gate for each decision', () => {
    for (const name of [
      'cueAllowed(',
      'dueNow(',
      'breakEndShown(',
      'noticeOnReturn(',
      'recordsSessionEnd(',
      'dndOn(',
    ]) {
      expect(source, name).toContain(name)
    }
  })

  it('no longer answers them with the older helpers', () => {
    for (const name of [
      'dndSuppresses(',
      'inNoticeQuietWindow(',
      'noticeDueNow(',
      'sessionEndAwayNotice(',
    ]) {
      expect(source, name).not.toContain(name)
    }
  })
})
