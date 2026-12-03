import { describe, expect, it } from 'vitest'
import {
  FOCUS_HIDDEN,
  affectsOtherApps,
  exitFocus,
  isExitKey,
  onNotification,
  startFocus,
  timerElapsed,
} from '../src/reading/focus'

describe('reading focus mode (PRG-006)', () => {
  it('starting hides the chrome', () => {
    const state = startFocus({ startedAt: '2026-12-02T01:00:00.000Z' })
    expect(state.active).toBe(true)
    expect(state.hidden).toEqual([...FOCUS_HIDDEN])
  })

  it('notifications queue instead of disappearing', () => {
    const state = onNotification(startFocus({ startedAt: '2026-12-02T01:00:00.000Z' }), 'n1')
    expect(state.queued).toEqual(['n1'])
    expect(onNotification(state, 'n2').queued).toEqual(['n1', 'n2'])
  })

  it('leaving restores everything and delivers what was held', () => {
    const state = onNotification(startFocus({ startedAt: '2026-12-02T01:00:00.000Z' }), 'n1')
    const result = exitFocus(state)
    expect(result.restored).toEqual([...FOCUS_HIDDEN])
    expect(result.deliver).toEqual(['n1'])
    expect(result.countKey).toBe('l6.focus.held')
    expect(result.state.active).toBe(false)
    expect(exitFocus(startFocus({ startedAt: '2026-12-02T01:00:00.000Z' })).countKey).toBeNull()
  })

  it('the exit is always reachable', () => {
    expect(isExitKey('Escape')).toBe(true)
    expect(isExitKey('e')).toBe(false)
  })

  it('the timer is optional and never touches another app', () => {
    const timed = startFocus({ timerMinutes: 25, startedAt: '2026-12-02T01:00:00.000Z' })
    expect(timerElapsed(timed, '2026-12-02T01:24:00.000Z')).toBe(false)
    expect(timerElapsed(timed, '2026-12-02T01:25:00.000Z')).toBe(true)
    expect(
      timerElapsed(
        startFocus({ startedAt: '2026-12-02T01:00:00.000Z' }),
        '2027-01-01T00:00:00.000Z',
      ),
    ).toBe(false)
    expect(affectsOtherApps()).toBe(false)
  })
})
