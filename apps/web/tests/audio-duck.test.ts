import { describe, expect, it } from 'vitest'
import { DUCK_SPEC, DuckController, dbToGain, type DuckGainAdapter } from '../src/lib/audio-duck'

/** Fake gain surface: records every ramp the controller asks for. */
function fakeAdapter() {
  const ramps: Array<{ target: number; rampMs: number }> = []
  const adapter: DuckGainAdapter = {
    rampTo: (target, rampMs) => {
      ramps.push({ target, rampMs })
    },
  }
  return { adapter, ramps }
}

describe('duck controller (AMB-106)', () => {
  it('ducks by 12 dB over 300 ms and restores over 400 ms (rule 1)', () => {
    const { adapter, ramps } = fakeAdapter()
    const duck = new DuckController(adapter)
    const release = duck.beginDuck()
    expect(ramps[0]).toEqual({ target: dbToGain(-12), rampMs: DUCK_SPEC.attackMs })
    expect(dbToGain(-12)).toBeCloseTo(0.251, 2)
    release()
    expect(ramps[1]).toEqual({ target: 1, rampMs: DUCK_SPEC.releaseMs })
  })

  it('overlapping speech keeps the bus ducked until the last source ends (rule 3)', () => {
    const { adapter, ramps } = fakeAdapter()
    const duck = new DuckController(adapter)
    const a = duck.beginDuck()
    const b = duck.beginDuck()
    a()
    // First release while another hold is open: no restore ramp.
    expect(ramps).toHaveLength(1)
    expect(duck.ducked).toBe(true)
    b()
    expect(ramps).toHaveLength(2)
    expect(ramps[1]?.target).toBe(1)
    expect(duck.ducked).toBe(false)
  })

  it('release is idempotent, so error paths and finally blocks can both call it', () => {
    const { adapter, ramps } = fakeAdapter()
    const duck = new DuckController(adapter)
    const release = duck.beginDuck()
    release()
    release()
    expect(ramps).toHaveLength(2) // one duck, one restore
    expect(duck.ducked).toBe(false)
  })

  it('disabled ducking never lowers the bus, but still restores cleanly (rule 4)', () => {
    const { adapter, ramps } = fakeAdapter()
    const duck = new DuckController(adapter, { enabled: false })
    const release = duck.beginDuck()
    expect(ramps).toHaveLength(0)
    release()
    expect(ramps).toEqual([{ target: 1, rampMs: DUCK_SPEC.releaseMs }])
  })

  it('toggling the setting mid-speech restores and re-applies the duck', () => {
    const { adapter, ramps } = fakeAdapter()
    const duck = new DuckController(adapter)
    duck.beginDuck()
    duck.setEnabled(false)
    expect(ramps.at(-1)).toEqual({ target: 1, rampMs: DUCK_SPEC.releaseMs })
    duck.setEnabled(true)
    expect(ramps.at(-1)).toEqual({
      target: dbToGain(DUCK_SPEC.depthDb),
      rampMs: DUCK_SPEC.attackMs,
    })
  })

  it('emits audio.duck.start on the first hold and audio.duck.end on the last release', () => {
    const { adapter } = fakeAdapter()
    const events: string[] = []
    const duck = new DuckController(adapter, { onEvent: (e) => events.push(e) })
    const a = duck.beginDuck()
    const b = duck.beginDuck()
    a()
    b()
    expect(events).toEqual(['audio.duck.start', 'audio.duck.end'])
  })
})
