/**
 * Breathing + grounding core tests (AMB-2100..2105): the three shipped
 * patterns only, custom limits, cycle timing, cycle-boundary pattern
 * changes, break shortening, the local grounding list, and one-action
 * stop. Nothing here touches stats: an exercise records nothing.
 */
import { describe, expect, it } from 'vitest'
import {
  BREATHING_LENGTHS_MIN,
  BREATHING_PATTERNS,
  BreathingExercise,
  DEFAULT_BREATHING_PATTERN_ID,
  GROUNDING_PROMPT_KEYS,
  buildCustomPattern,
  groundingStepKey,
  shortenToRemaining,
  validateCustomPattern,
} from '../src/ambient/breathing'

function clock(start = 1_000_000) {
  let t = start
  return {
    now: () => t,
    advance: (seconds: number) => {
      t += seconds * 1000
    },
  }
}

const EVEN = BREATHING_PATTERNS.find((p) => p.id === 'even')!

describe('patterns (AMB-2101)', () => {
  it('ships exactly three patterns, default is even breathing', () => {
    expect(BREATHING_PATTERNS).toHaveLength(3)
    expect(BREATHING_PATTERNS.map((p) => p.id)).toEqual(['even', 'long-exhale', 'box'])
    expect(DEFAULT_BREATHING_PATTERN_ID).toBe('even')
  })

  it('respects the phase limits in every shipped pattern', () => {
    for (const pattern of BREATHING_PATTERNS) {
      for (const phase of pattern.phases) {
        expect(phase.seconds).toBeGreaterThanOrEqual(2)
        expect(phase.seconds).toBeLessThanOrEqual(8)
      }
    }
  })

  it('custom: exhale never shorter than inhale, phases 2..8 s', () => {
    expect(validateCustomPattern({ inSeconds: 6, outSeconds: 4 })).not.toHaveLength(0)
    expect(validateCustomPattern({ inSeconds: 1, outSeconds: 4 })).not.toHaveLength(0)
    expect(validateCustomPattern({ inSeconds: 9, outSeconds: 9 })).not.toHaveLength(0)
    expect(validateCustomPattern({ inSeconds: 4, outSeconds: 6 })).toHaveLength(0)
    expect(
      validateCustomPattern({ inSeconds: 4, outSeconds: 6, holdAfterInSeconds: 8 }),
    ).toHaveLength(0)
    expect(
      validateCustomPattern({ inSeconds: 4, outSeconds: 6, holdAfterInSeconds: 9 }),
    ).not.toHaveLength(0)
  })

  it('builds a valid custom pattern and labels long holds', () => {
    const custom = buildCustomPattern({ inSeconds: 4, outSeconds: 6, holdAfterInSeconds: 6 })!
    expect(custom.id).toBe('custom')
    expect(custom.phases.map((p) => p.kind)).toEqual(['in', 'hold', 'out'])
    expect(custom.longHold).toBe(true)
    expect(buildCustomPattern({ inSeconds: 8, outSeconds: 2 })).toBeNull()
  })
})

describe('exercise timing (AMB-2100)', () => {
  it('only allows the four fixed lengths', () => {
    const c = clock()
    expect(() => new BreathingExercise(EVEN, 4, c.now)).toThrow()
    for (const m of BREATHING_LENGTHS_MIN) {
      expect(new BreathingExercise(EVEN, m, c.now).lengthSeconds).toBe(m * 60)
    }
  })

  it('cycles through phases with the manual clock', () => {
    const c = clock()
    const ex = new BreathingExercise(EVEN, 1, c.now)
    expect(ex.tick().phase).toBe('in')
    c.advance(4)
    expect(ex.tick().phase).toBe('out')
    c.advance(4)
    const snap = ex.tick()
    expect(snap.phase).toBe('in')
    expect(snap.cycleIndex).toBe(1)
  })

  it('finishes after the full length and reports done', () => {
    const c = clock()
    const ex = new BreathingExercise(EVEN, 1, c.now)
    c.advance(59)
    expect(ex.tick().done).toBe(false)
    c.advance(2)
    const snap = ex.tick()
    expect(snap.done).toBe(true)
    expect(snap.secondsLeft).toBe(0)
  })

  it('stops in one action with no confirmation', () => {
    const c = clock()
    const ex = new BreathingExercise(EVEN, 5, c.now)
    c.advance(3)
    ex.stop()
    const snap = ex.tick()
    expect(snap.stopped).toBe(true)
    expect(snap.done).toBe(false)
  })

  it('applies a pattern change at the cycle boundary, never mid phase', () => {
    const c = clock()
    const ex = new BreathingExercise(EVEN, 5, c.now)
    const box = BREATHING_PATTERNS.find((p) => p.id === 'box')!
    ex.setPatternNextCycle(box)
    c.advance(2) // mid 'in' phase of cycle 0
    expect(ex.tick().phase).toBe('in')
    c.advance(2) // 'out' of cycle 0, still even (4s out)
    expect(ex.tick().phase).toBe('out')
    c.advance(4) // cycle 1 starts: box applies, first phase 'in'
    const snap = ex.tick()
    expect(snap.phase).toBe('in')
    expect(snap.cycleIndex).toBe(1)
    c.advance(4) // box second phase is a hold - even breathing has none
    expect(ex.tick().phase).toBe('hold')
  })
})

describe('inside a session break (AMB-2103)', () => {
  it('shortens to the remaining break and says so', () => {
    expect(shortenToRemaining(60, 90)).toEqual({ seconds: 60, shortened: false })
    expect(shortenToRemaining(120, 45)).toEqual({ seconds: 45, shortened: true })
  })
})

describe('grounding (AMB-2104)', () => {
  it('has a short fixed local list, steppable to a done state', () => {
    expect(GROUNDING_PROMPT_KEYS.length).toBe(5)
    expect(groundingStepKey(0)).toBe('breathing.grounding.see5')
    expect(groundingStepKey(4)).toBe('breathing.grounding.taste1')
    expect(groundingStepKey(5)).toBeNull()
  })
})
