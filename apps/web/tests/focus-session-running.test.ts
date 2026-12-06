/**
 * Which timer phases count as "a block is running" (AMB-2900, night guard rule 1).
 *
 * The planner used to hand the night guard `sessionRunning={false}`, so the guard's own rule could
 * never fire and it could interrupt a session. These are the phases that rule has to answer for.
 */
import { describe, expect, it } from 'vitest'
import { idleTimerState, type FocusTimerState } from '@learning-hub/core/focus-timer'
import { focusBlockRunning } from '../src/lib/focus-session-running'

const state = (
  phase: FocusTimerState['phase'],
  extra: Partial<FocusTimerState> = {},
): FocusTimerState => ({ ...idleTimerState(), phase, ...extra })

describe('a focus block is running', () => {
  it('counts the focusing phase', () => {
    expect(focusBlockRunning(state('focusing'))).toBe(true)
  })

  it('counts a paused block in both of its phases', () => {
    expect(focusBlockRunning(state('paused', { pausedPhaseWasBreak: false }))).toBe(true)
    expect(focusBlockRunning(state('paused', { pausedPhaseWasBreak: true }))).toBe(true)
  })

  it('counts the break that belongs to the block', () => {
    expect(focusBlockRunning(state('breaking'))).toBe(true)
  })

  it('does not count idle, or the moment the block has ended and the break is still a question', () => {
    expect(focusBlockRunning(state('idle'))).toBe(false)
    expect(focusBlockRunning(state('awaiting_break'))).toBe(false)
  })
})
