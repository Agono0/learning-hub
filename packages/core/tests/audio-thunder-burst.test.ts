/**
 * A thunder burst starts and ends at silence (AMB-101).
 *
 * `addImpulseEvents` renders each impulse from full amplitude (`exp(0) = 1`) down to a few percent
 * above zero (`exp(-4 * wobble)`), so a burst edge is a step: a click. The module this generator
 * replaced shaped every burst with an envelope that was zero at the first and last sample, and that
 * rule was dropped when the generator was rebuilt. A loop-seam crossfade cannot fix it, because the
 * edges are inside the loop, not at the seam.
 *
 * The assertions are on the samples themselves. "No NaN" or "the render returned a buffer" would
 * pass on exactly the bug being fixed, so the test builds one impulse at sample 0 and checks the
 * two ends, then checks the same call without the window to prove the edges were the problem.
 */
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { addImpulseEvents } from '../src/audio/generators/synthesis'

const SAMPLE_RATE = 8000
const DECAY_MS = 1800
const DECAY_SAMPLES = Math.max(8, Math.floor((SAMPLE_RATE * DECAY_MS) / 1000))

/**
 * One impulse at sample 0 and nothing after it: the first draw fires the event, the next three
 * shape it (amplitude, sign, wobble), and every later draw is 1, which is above the event rate.
 */
function singleBurst(window: boolean): Float32Array {
  const out = new Float32Array(DECAY_SAMPLES * 3)
  let call = 0
  const rand = (): number => {
    call += 1
    if (call === 1) return 0
    if (call <= 4) return 0.2
    return 1
  }
  addImpulseEvents(out, rand, SAMPLE_RATE, 1, DECAY_MS, 1, { window })
  return out
}

const peakOf = (samples: Float32Array): number =>
  samples.reduce((peak, value) => Math.max(peak, Math.abs(value)), 0)

describe('a thunder burst is silent at both edges', () => {
  it('starts and ends its impulse at exactly zero', () => {
    const burst = singleBurst(true)
    expect(burst[0]).toBe(0)
    expect(burst[DECAY_SAMPLES - 1]).toBe(0)
  })

  it('keeps the impulse character in the middle', () => {
    const burst = singleBurst(true)
    expect(peakOf(burst)).toBeGreaterThan(0.05)
    // The ramp is an edge effect, not a volume control: the middle is still the exponential.
    expect(Math.abs(burst[Math.floor(DECAY_SAMPLES / 2)]!)).toBeGreaterThan(0)
  })

  it('is the edge the unwindowed impulse leaves behind', () => {
    const unwindowed = singleBurst(false)
    expect(unwindowed[0]).not.toBe(0)
    expect(Math.abs(unwindowed[DECAY_SAMPLES - 1]!)).toBeGreaterThan(0)
  })

  it('is what the thunder generator asks for, and rain does not', () => {
    const source = readFileSync(
      new URL('../src/audio/generators/textures.ts', import.meta.url),
      'utf8',
    )
    const thunder = source.slice(source.indexOf("'thunder_storm'"), source.indexOf("'waves'"))
    expect(thunder).toContain('window: true')
    const rain = source.slice(source.indexOf("'rain_ambience'"), source.indexOf("'thunder_storm'"))
    expect(rain).not.toContain('window: true')
  })
})
