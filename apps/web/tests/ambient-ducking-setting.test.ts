/**
 * `ambient.ducking` is the switch AMB-106 rule 4 promises: the person can stop
 * cues from ducking the ambient bed. The setting was written by the sound
 * controls and read by nothing, so ducking always happened.
 *
 * The controller is platform-neutral by design, so this drives it with a fake
 * gain adapter: with ducking off nothing ramps down, with it on the bus ducks by
 * the spec depth. `duckingEnabled` is the setting-to-behaviour mapping and is
 * checked separately, including the case that matters: a missing value must not
 * silently switch the behaviour off.
 */
import { describe, expect, it } from 'vitest'
import { DUCK_SPEC, DuckController, dbToGain, duckingEnabled } from '../src/lib/audio-duck'

function fakeGain() {
  const ramps: { target: number; ms: number }[] = []
  return { ramps, adapter: { rampTo: (target: number, ms: number) => ramps.push({ target, ms }) } }
}

describe('duckingEnabled', () => {
  it('ducks unless the person turned it off', () => {
    expect(duckingEnabled(true)).toBe(true)
    expect(duckingEnabled(undefined)).toBe(true)
    expect(duckingEnabled(null)).toBe(true)
    expect(duckingEnabled(false)).toBe(false)
  })
})

describe('DuckController with the setting', () => {
  it('ducks the bus by the spec depth when enabled', () => {
    const { ramps, adapter } = fakeGain()
    const duck = new DuckController(adapter, { enabled: duckingEnabled(true) })
    duck.beginDuck()
    expect(ramps).toEqual([{ target: dbToGain(DUCK_SPEC.depthDb), ms: DUCK_SPEC.attackMs }])
  })

  it('leaves the bus alone when the person turned ducking off', () => {
    const { ramps, adapter } = fakeGain()
    const duck = new DuckController(adapter, { enabled: duckingEnabled(false) })
    const release = duck.beginDuck()
    expect(ramps.filter((r) => r.target !== 1)).toEqual([])
    release()
    expect(ramps.at(-1)).toEqual({ target: 1, ms: DUCK_SPEC.releaseMs })
  })

  it('follows a change to the setting mid-speech without leaving the bus down', () => {
    const { ramps, adapter } = fakeGain()
    const duck = new DuckController(adapter, { enabled: true })
    duck.beginDuck()
    duck.setEnabled(false)
    expect(ramps.at(-1)).toEqual({ target: 1, ms: DUCK_SPEC.releaseMs })
  })
})
