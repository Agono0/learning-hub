import { describe, expect, it } from 'vitest'
import {
  FORBIDDEN_MOTION,
  MOTION_KINDS,
  MOTION_LIMITS,
  MOTION_PROPERTIES,
  driftDirection,
  isMotionProperty,
  motionDecision,
} from '../src/ambient/motion'
import type { MotionRequest } from '../src/ambient/motion'

const base: MotionRequest = {
  kind: 'fade',
  durationMs: 1_200,
  reducedMotion: false,
  hidden: false,
  lowBattery: false,
  animatedElements: 0,
}

describe('ambient motion limits (AMB-1101)', () => {
  it('allows the three motions at their documented speeds', () => {
    expect(MOTION_KINDS).toEqual(['fade', 'pulse', 'drift'])
    expect(motionDecision(base)).toEqual({
      animate: true,
      kind: 'fade',
      durationMs: 1_200,
      properties: MOTION_PROPERTIES,
    })
    expect(motionDecision({ ...base, kind: 'pulse', durationMs: 6_000 }).animate).toBe(true)
    expect(motionDecision({ ...base, kind: 'drift', durationMs: 45_000 }).animate).toBe(true)
  })

  it('refuses motion faster than the floors', () => {
    expect(motionDecision({ ...base, durationMs: MOTION_LIMITS.fadeMinMs - 1 })).toEqual({
      animate: false,
      reason: 'too-fast',
    })
    expect(motionDecision({ ...base, kind: 'pulse', durationMs: 3_000 })).toEqual({
      animate: false,
      reason: 'too-fast',
    })
    expect(motionDecision({ ...base, kind: 'pulse', durationMs: 9_000 })).toEqual({
      animate: false,
      reason: 'too-fast',
    })
    expect(motionDecision({ ...base, kind: 'drift', durationMs: 30_000 })).toEqual({
      animate: false,
      reason: 'too-fast',
    })
  })

  it('keeps only short fades under reduced motion', () => {
    const fade = motionDecision({ ...base, reducedMotion: true, durationMs: 1_200 })
    expect(fade).toEqual({
      animate: true,
      kind: 'fade',
      durationMs: MOTION_LIMITS.reducedFadeMaxMs,
      properties: MOTION_PROPERTIES,
    })
    expect(
      motionDecision({ ...base, reducedMotion: true, kind: 'pulse', durationMs: 6_000 }),
    ).toEqual({
      animate: false,
      reason: 'reduced-motion',
    })
    expect(
      motionDecision({ ...base, reducedMotion: true, kind: 'drift', durationMs: 45_000 }),
    ).toEqual({
      animate: false,
      reason: 'reduced-motion',
    })
  })

  it('stops when hidden, on low battery, or when something already moves', () => {
    expect(motionDecision({ ...base, hidden: true })).toEqual({ animate: false, reason: 'hidden' })
    expect(motionDecision({ ...base, lowBattery: true })).toEqual({
      animate: false,
      reason: 'low-battery',
    })
    expect(motionDecision({ ...base, animatedElements: 1 })).toEqual({
      animate: false,
      reason: 'already-animating',
    })
  })

  it('names the motion it never uses and the properties it may animate', () => {
    expect(FORBIDDEN_MOTION).toContain('parallax')
    expect(FORBIDDEN_MOTION).toContain('audio-reactive')
    expect(MOTION_PROPERTIES).toEqual(['transform', 'opacity'])
    expect(isMotionProperty('transform')).toBe(true)
    expect(isMotionProperty('width')).toBe(false)
    expect(motionDecision({ ...base, kind: 'parallax' as MotionRequest['kind'] })).toEqual({
      animate: false,
      reason: 'forbidden',
    })
  })

  it('mirrors the drift direction for right-to-left screens', () => {
    expect(driftDirection('ltr')).toBe(1)
    expect(driftDirection('rtl')).toBe(-1)
  })
})
