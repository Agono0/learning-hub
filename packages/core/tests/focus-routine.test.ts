/** A routine that chains a few sessions (spec 08 file 33, AMB-402). */
import { describe, expect, it } from 'vitest'
import {
  MAX_ROUTINE_STEPS,
  ROUTINE_ABANDON_HOURS,
  abandoned,
  completionPercentage,
  endedEarly,
  nextStep,
  routineValid,
  skipStep,
} from '../src/focus/habit-link/routine'

const step = (minutes: number) => ({ minutes, sceneId: null, soundId: null })

describe('a routine', () => {
  it('has at most three steps, each with a length', () => {
    expect(MAX_ROUTINE_STEPS).toBe(3)
    expect(routineValid([step(10), step(15), step(20)])).toEqual([])
    expect(routineValid([step(10), step(15), step(20), step(25)])).toHaveLength(1)
    expect(routineValid([step(0)])).toHaveLength(1)
  })

  it('waits for the user at each step and never starts by itself', () => {
    const steps = [step(10), step(15)]
    expect(nextStep(steps, 0)).toEqual({ step: steps[0], autoStart: false })
    expect(nextStep(steps, 2)).toEqual({ step: null, autoStart: false })
  })

  it('skips without recording a reason', () => {
    expect(skipStep()).toEqual({ reason: null })
  })

  it('keeps finished sessions when ended early', () => {
    expect(endedEarly(2)).toEqual({ keptSessions: 2 })
  })

  it('closes after six hours and has no score', () => {
    expect(ROUTINE_ABANDON_HOURS).toBe(6)
    expect(abandoned(5)).toBe(false)
    expect(abandoned(6)).toBe(true)
    expect(completionPercentage()).toBeNull()
  })
})
