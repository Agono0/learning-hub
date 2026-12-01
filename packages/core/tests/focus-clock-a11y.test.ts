/** Clock accessibility (spec 08 file 30, AMB-3005). */
import { describe, expect, it } from 'vitest'
import {
  CLOCK_CONTRAST,
  analogueTextAlternative,
  clockAccessibility,
  clockIsOnlyStateIndicator,
  clockScale,
  contrastAcrossFrames,
  contrastOk,
  readTimeOnDemand,
  secondsUpdateStyle,
} from '../src/focus/clock/clock-a11y'

describe('contrast', () => {
  it('holds 4.5 to 1', () => {
    expect(CLOCK_CONTRAST).toBe(4.5)
    expect(contrastOk(4.5)).toBe(true)
    expect(contrastOk(4.4)).toBe(false)
  })

  it('holds it at the darkest and lightest frame of a moving background', () => {
    expect(contrastAcrossFrames([4.6, 5.1, 4.8])).toBe(true)
    expect(contrastAcrossFrames([4.6, 3.9])).toBe(false)
  })
})

describe('assistive use', () => {
  it('is text with a label and announces nothing on its own', () => {
    expect(clockAccessibility('09:05')).toEqual({ role: 'text', label: 'Time 09:05', live: false })
  })

  it('can be read on demand, once', () => {
    expect(readTimeOnDemand()).toEqual({ reads: 1 })
  })

  it('is never the only way to know the state', () => {
    expect(clockIsOnlyStateIndicator()).toBe(false)
  })
})

describe('size and motion', () => {
  it('scales up to 200 percent and no further', () => {
    expect(clockScale(1.5)).toBe(1.5)
    expect(clockScale(3)).toBe(2)
    expect(clockScale(0.5)).toBe(1)
  })

  it('names the time for the analogue form', () => {
    expect(analogueTextAlternative('09:05')).toBe('Time 09:05')
  })

  it('steps rather than sweeps under reduced motion', () => {
    expect(secondsUpdateStyle(true)).toBe('step')
    expect(secondsUpdateStyle(false)).toBe('sweep')
  })
})
