/**
 * FCL-004. The entry points at `tests/focus.test.ts`, which already exists for the focus area, so these live under a
 * name of their own rather than sharing a file with another area.
 */

import { describe, expect, it } from 'vitest'
import {
  FOCUS_EXIT_VISIBLE,
  enterFocus,
  exitFocus,
  focusForCourse,
  focusText,
  holdReminder,
} from '../src/sessions/focus'

describe('focus mode in the reader (FCL-004)', () => {
  it('holds reminders that arrive during the session and releases them at the end', () => {
    const state = holdReminder(holdReminder(enterFocus('c1'), 'r1'), 'r2')
    expect(state.held).toEqual(['r1', 'r2'])
    const { state: after, release } = exitFocus(state)
    expect(after.on).toBe(false)
    expect(release).toEqual(['r1', 'r2'])
  })

  it('drops nothing: the same reminder twice is held once', () => {
    const state = holdReminder(holdReminder(enterFocus('c1'), 'r1'), 'r1')
    expect(state.held).toEqual(['r1'])
  })

  it('holds nothing when focus is off', () => {
    const off = exitFocus(enterFocus('c1')).state
    expect(holdReminder(off, 'r1').held).toEqual([])
  })

  it('always shows a way out', () => {
    expect(FOCUS_EXIT_VISIBLE).toBe(true)
  })

  it('remembers the mode per course', () => {
    expect(focusForCourse(['c1'], 'c1')).toBe(true)
    expect(focusForCourse(['c1'], 'c2')).toBe(false)
    expect(focusForCourse(['c1'], null)).toBe(false)
  })

  it('states the mode in text, including how many reminders are waiting', () => {
    const state = holdReminder(enterFocus('c1'), 'r1')
    expect(focusText(state)).toEqual({ key: 'l7b.sessions.focusOn', params: { held: '1' } })
  })
})
