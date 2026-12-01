/** Ducking for chimes and speech (AMB-203). */
import { describe, expect, it } from 'vitest'
import {
  CHIME_DUCK_DB,
  CHIME_RELEASE_MS,
  SPEECH_DUCK_DB,
  appliedGain,
  duck,
  ducksOtherAudio,
  measuredByPackTest,
  overlap,
} from '../src/audio/layering/ducking'

describe('AMB-203 ducking', () => {
  it('ducks 9 dB for a chime and 12 dB for speech', () => {
    expect(duck('chime')).toMatchObject({ depthDb: CHIME_DUCK_DB, releaseMs: CHIME_RELEASE_MS })
    expect(duck('speech')).toMatchObject({ depthDb: SPEECH_DUCK_DB, holdsUntilSpeechEnds: true })
  })

  it('never ducks to silence', () => {
    expect(appliedGain(0.5, CHIME_DUCK_DB)).toBeGreaterThan(0)
    expect(appliedGain(0.02, SPEECH_DUCK_DB)).toBeGreaterThan(0)
  })

  it('takes the deeper duck when two prompts overlap', () => {
    expect(overlap(['chime', 'speech'])).toEqual({
      depthDb: SPEECH_DUCK_DB,
      releaseWhenAllFinished: true,
    })
    expect(overlap([]).depthDb).toBe(0)
  })

  it('never ducks a recording or another app', () => {
    expect(ducksOtherAudio()).toBe(false)
  })

  it('is measured by the pack test', () => {
    expect(measuredByPackTest()).toBe(true)
  })
})
