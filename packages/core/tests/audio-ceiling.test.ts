/** A ceiling on the app's own output (AMB-2400). */
import { describe, expect, it } from 'vitest'
import {
  LIMITER_THRESHOLD,
  MASTER_GAIN_CAP,
  afterMix,
  checkedAgainstCap,
  controlsSystemVolume,
  limit,
  normalise,
  userGain,
} from '../src/audio/volume-safety/ceiling'

describe('AMB-2400 ceiling', () => {
  it('caps after mixing, so four loud layers cannot pass it', () => {
    expect(afterMix([0.4, 0.4, 0.4, 0.4])).toEqual({ mixedGain: 1.6, capped: MASTER_GAIN_CAP })
    expect(afterMix([0.1, 0.2]).capped).toBeCloseTo(0.3)
  })

  it('limits softly rather than clipping', () => {
    expect(limit(0.5)).toBe(0.5)
    const loud = limit(2)
    expect(loud).toBeGreaterThan(MASTER_GAIN_CAP)
    expect(loud).toBeLessThan(LIMITER_THRESHOLD)
  })

  it('never lets the user go above the cap', () => {
    expect(userGain(1)).toBe(MASTER_GAIN_CAP)
    expect(userGain(0.2)).toBe(0.2)
    expect(userGain(-1)).toBe(0)
  })

  it('normalises a generated soundscape before the cap', () => {
    expect(normalise(2, 0.9)).toBeCloseTo(0.45)
    expect(normalise(0, 0.9)).toBe(0)
  })

  it('never touches the system volume', () => {
    expect(controlsSystemVolume()).toBe(false)
  })

  it('checks every pack against the limiter', () => {
    expect(checkedAgainstCap(0.8)).toBe(true)
    expect(checkedAgainstCap(4)).toBe(true)
  })
})
