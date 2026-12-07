/**
 * Live timer notification — the payload the OS counts down with.
 *
 * The property under test is the one the feature rests on: the notification is derived from an
 * absolute end instant, so it keeps counting while the webview is paused, throttled or killed, and
 * a reload, a pause or a resume moves that instant rather than restarting a tick.
 */
import { describe, expect, it } from 'vitest'
import {
  advance,
  applyLiveTimerAction,
  cancelTimer,
  deserializeTimerState,
  extendFocus,
  idleTimerState,
  liveTimerNotificationKey,
  liveTimerPayload,
  parseLiveTimerAction,
  pauseTimer,
  resumeTimer,
  serializeTimerState,
  setTimerTask,
  startBreak,
  startFocus,
  type FocusTimerState,
} from '../src/focus-timer'

const T0 = new Date('2026-03-02T09:00:00.000Z')
const at = (minutes: number, seconds = 0) =>
  new Date(T0.getTime() + minutes * 60_000 + seconds * 1000)

function started(plannedMinutes = 25): FocusTimerState {
  return startFocus(idleTimerState(), { plannedMinutes, type: 'pomodoro', task: 'Read ch. 4' }, T0)
}

describe('live timer payload', () => {
  it('is null when there is nothing to count down', () => {
    expect(liveTimerPayload(idleTimerState(), T0)).toBeNull()
    // `awaiting_break` is a decision, not a countdown: autoBreak off parks here.
    const parked = startFocus(idleTimerState(), { plannedMinutes: 25, autoBreak: false }, T0)
    const settled = advance(parked, at(26)).state
    expect(settled.phase).toBe('awaiting_break')
    expect(liveTimerPayload(settled, at(26))).toBeNull()
  })

  it('carries the absolute end instant, not a remaining count', () => {
    const state = started()
    const first = liveTimerPayload(state, T0)
    const later = liveTimerPayload(state, at(10))
    expect(first?.endsAtMs).toBe(T0.getTime() + 25 * 60_000)
    // Ten minutes of wall clock later the deadline is the same instant: the OS needs no update.
    expect(later?.endsAtMs).toBe(first?.endsAtMs)
    expect(first?.pausedRemainingSeconds).toBeNull()
  })

  it('reports progress from the deadline, so it is right after a long pause in the webview', () => {
    const state = started()
    expect(liveTimerPayload(state, T0)?.progress).toBeCloseTo(0, 5)
    expect(liveTimerPayload(state, at(12.5))?.progress).toBeCloseTo(0.5, 5)
    expect(liveTimerPayload(state, at(25))?.progress).toBeCloseTo(1, 5)
  })

  it('names the phase for shells without their own string table', () => {
    expect(liveTimerPayload(started(), T0)?.label).toBe('Focus 1')
    const breaking = startBreak(
      advance(started(), at(25)).state.phase === 'breaking'
        ? advance(started(), at(25)).state
        : started(),
      at(25),
    )
    expect(liveTimerPayload(breaking, at(25))?.label).toBe('Break')
  })
})

describe('surviving a restart of the webview', () => {
  it('rebuilds the same deadline from persisted state', () => {
    const state = started()
    // The webview is torn down and rebuilt: all that survives is what was written to storage.
    const restored = deserializeTimerState(JSON.parse(JSON.stringify(serializeTimerState(state))))
    expect(restored).not.toBeNull()
    const before = liveTimerPayload(state, at(7))
    const after = liveTimerPayload(restored as FocusTimerState, at(7))
    expect(after).toEqual(before)
    expect(after?.endsAtMs).toBe(T0.getTime() + 25 * 60_000)
  })

  it('still ends the block at the right instant after a restart', () => {
    const restored = deserializeTimerState(
      JSON.parse(JSON.stringify(serializeTimerState(started()))),
    ) as FocusTimerState
    // Just before the deadline the block is still running; just after, it completes exactly once.
    expect(liveTimerPayload(restored, at(24, 59))?.phase).toBe('focusing')
    const after = advance(restored, at(25))
    expect(after.events).toEqual(['focus_complete'])
  })
})

describe('pause and resume move the deadline', () => {
  it('a pause withdraws the deadline and freezes the remainder', () => {
    const paused = pauseTimer(started(), at(10))
    const payload = liveTimerPayload(paused, at(10))
    expect(payload?.phase).toBe('paused')
    expect(payload?.endsAtMs).toBeNull()
    expect(payload?.pausedRemainingSeconds).toBe(15 * 60)
    expect(payload?.label).toBe('Paused')
  })

  it('a resume re-anchors the deadline to the moment it resumed', () => {
    const paused = pauseTimer(started(), at(10))
    const resumed = resumeTimer(paused, at(40))
    expect(liveTimerPayload(resumed, at(40))?.endsAtMs).toBe(at(40).getTime() + 15 * 60_000)
    // The 30 minutes spent paused are not spent on the block: the 10 minutes sat before the pause
    // still count, and the block has 15 of its 25 minutes left.
    expect(liveTimerPayload(resumed, at(40))?.progress).toBeCloseTo(0.4, 5)
  })

  it('an extension moves the end and leaves the elapsed time alone', () => {
    const extended = extendFocus(started(), 5, at(10))
    if ('refused' in extended) throw new Error(extended.refused)
    expect(liveTimerPayload(extended.state, at(10))?.endsAtMs).toBe(T0.getTime() + 30 * 60_000)
  })
})

describe('the push key', () => {
  it('does not change on a render tick', () => {
    const state = started()
    expect(liveTimerNotificationKey(state)).toBe(liveTimerNotificationKey(state))
    // Two payloads one second apart describe one notification: nothing to re-post.
    expect(liveTimerPayload(state, T0)).not.toEqual(liveTimerPayload(state, at(0, 1)))
    expect(liveTimerNotificationKey(state)).toBe(liveTimerNotificationKey(state))
  })

  it('changes on every transition the device has to hear about', () => {
    const running = started()
    const paused = pauseTimer(running, at(10))
    const resumed = resumeTimer(paused, at(40))
    expect(liveTimerNotificationKey(running)).not.toBe(liveTimerNotificationKey(paused))
    expect(liveTimerNotificationKey(resumed)).not.toBe(liveTimerNotificationKey(running))
    // A pause and a resume at the same instant put the deadline back where it was, so the device
    // is told the same thing twice: the notification it already has is still true.
    expect(liveTimerNotificationKey(resumeTimer(paused, at(10)))).toBe(
      liveTimerNotificationKey(running),
    )
    expect(liveTimerNotificationKey(setTimerTask(running, 'Other task'))).not.toBe(
      liveTimerNotificationKey(running),
    )
    expect(liveTimerNotificationKey(idleTimerState())).toBeNull()
  })
})

describe('actions the OS took while the webview was not running', () => {
  it('a pause from the shade lands in the same state as a pause from the page', () => {
    const fromShade = applyLiveTimerAction(started(), 'pause', at(10))
    expect(fromShade).toEqual(pauseTimer(started(), at(10)))
    expect(liveTimerPayload(fromShade, at(10))?.phase).toBe('paused')
  })

  it('a resume re-anchors the same way the page does', () => {
    const paused = pauseTimer(started(), at(10))
    expect(applyLiveTimerAction(paused, 'resume', at(33))).toEqual(resumeTimer(paused, at(33)))
  })

  it('a stop settles to idle, which withdraws the notification', () => {
    const stopped = applyLiveTimerAction(started(), 'stop', at(3))
    expect(stopped.phase).toBe('idle')
    expect(liveTimerPayload(stopped, at(3))).toBeNull()
    expect(cancelTimer(started())).toEqual(stopped)
  })

  it('an action that does not apply changes nothing instead of throwing', () => {
    const running = started()
    expect(applyLiveTimerAction(running, 'resume', at(1))).toEqual(running)
    expect(applyLiveTimerAction(idleTimerState(), 'pause', at(1)).phase).toBe('idle')
  })

  it('only known actions parse', () => {
    expect(parseLiveTimerAction('pause')).toBe('pause')
    expect(parseLiveTimerAction('stop')).toBe('stop')
    expect(parseLiveTimerAction('rm -rf')).toBeNull()
    expect(parseLiveTimerAction(null)).toBeNull()
    expect(parseLiveTimerAction(7)).toBeNull()
  })
})
