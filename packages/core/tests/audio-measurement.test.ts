/** Measuring output for the test suite (AMB-2405). */
import { describe, expect, it } from 'vitest'
import {
  MEASURE_SECONDS,
  PEAK_THRESHOLD,
  REGRESSION_DB,
  RMS_THRESHOLD,
  generatedAndChime,
  passesThresholds,
  regression,
  resultRecord,
} from '../src/audio/volume-safety/measurement'

describe('AMB-2405 measurement', () => {
  it('measures ten seconds with both thresholds', () => {
    expect(MEASURE_SECONDS).toBe(10)
    expect(passesThresholds({ pack: 'rain', peak: 0.85, rms: 0.3 }).pass).toBe(true)
  })

  it('fails a pack over either threshold and names which', () => {
    const loud = passesThresholds({ pack: 'rain', peak: PEAK_THRESHOLD, rms: 0.3 })
    expect(loud.pass).toBe(false)
    expect(loud.reasons[0]).toMatch(/peak/i)
    const dense = passesThresholds({ pack: 'storm', peak: 0.5, rms: RMS_THRESHOLD })
    expect(dense.reasons[0]).toMatch(/rms/i)
  })

  it('fails a regression larger than the budget and not one inside it', () => {
    const baseline = { pack: 'rain', peak: 0.8, rms: 0.3 }
    expect(
      regression(
        { pack: 'rain', peak: 0.8, rms: 0.3 * Math.pow(10, (REGRESSION_DB - 0.1) / 20) },
        baseline,
      ).failed,
    ).toBe(false)
    const big = regression(
      { pack: 'rain', peak: 0.8, rms: 0.3 * Math.pow(10, (REGRESSION_DB + 0.5) / 20) },
      baseline,
    )
    expect(big.failed).toBe(true)
    expect(big.deltaDb).toBeGreaterThan(REGRESSION_DB)
  })

  it('covers generated soundscapes and chimes', () => {
    expect(generatedAndChime()).toEqual({ brightestSetting: true, chimeDuckingDepth: true })
  })

  it('stores results per commit', () => {
    expect(resultRecord('abc123', [{ pack: 'rain', peak: 0.8, rms: 0.3 }])).toEqual({
      commit: 'abc123',
      count: 1,
    })
  })
})
