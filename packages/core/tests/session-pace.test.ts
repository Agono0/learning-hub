import { describe, expect, it } from 'vitest'
import { PACE_RESET_RATIO, estimateRemaining, medianWpm, paceChanged } from '../src/sessions/pace'

const samples = [
  { words: 200, activeMs: 60_000 },
  { words: 400, activeMs: 120_000 },
]

describe('reading pace (FCL-005)', () => {
  it('takes the median of the reader own sessions', () => {
    expect(medianWpm(samples)).toBe(200)
  })

  it('shows a range, not a single number', () => {
    const estimate = estimateRemaining(1000, samples, { enabled: true })
    expect(estimate.slowMinutes).toBeLessThan(estimate.fastMinutes)
    expect(estimate.key).toBe('l7b.sessions.pace')
  })

  it('gives nothing for an ink page or when turned off', () => {
    expect(estimateRemaining(1000, samples, { enabled: true, inkPage: true }).key).toBeNull()
    expect(estimateRemaining(1000, samples, { enabled: false }).key).toBeNull()
  })

  it('gives nothing when there is no pace to use yet', () => {
    expect(medianWpm([])).toBeNull()
    expect(estimateRemaining(1000, [], { enabled: true }).key).toBeNull()
  })

  it('starts over when the pace moved by more than the reset share', () => {
    expect(paceChanged(200, 200 * (1 + PACE_RESET_RATIO) + 1)).toBe(true)
    expect(paceChanged(200, 220)).toBe(false)
    expect(paceChanged(0, 200)).toBe(false)
  })
})
