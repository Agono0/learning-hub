import { describe, expect, it } from 'vitest'
import {
  AUDIO_CONTEXT_CLASS_NAMES,
  AUDIO_SERVER_ERROR_MESSAGE,
  CUE_MAX_PAUSE_MS,
  SHARED_AUDIO_CONTEXTS,
  cancelCoversPendingTimers,
  cuePauseMs,
  directDestinationAllowed,
  gainChangeIsRamped,
  masterGainCeiling,
  masterGainValue,
  onDoneFires,
  routesToMasterGain,
  schedulerIsInjectable,
  startCancelsPreviousSequence,
  stopAllAudioContract,
  unlocksOnGestureOnly,
} from '../src/platform-audio'

describe('shared audio graph (PLAT-962)', () => {
  it('keeps one context and a prefixed fallback (rules 1-2)', () => {
    expect(SHARED_AUDIO_CONTEXTS).toBe(1)
    expect(AUDIO_CONTEXT_CLASS_NAMES).toEqual(['AudioContext', 'webkitAudioContext'])
  })

  it('routes everything through the capped master gain (rule 3)', () => {
    expect(routesToMasterGain()).toBe(true)
    expect(directDestinationAllowed()).toBe(false)
    expect(masterGainValue(0.2)).toBe(0.2)
    expect(masterGainValue(1)).toBe(masterGainCeiling())
    expect(masterGainCeiling()).toBe(0.7)
    expect(gainChangeIsRamped()).toBe(true)
  })

  it('unlocks on gesture and stops everything on navigation (rules 4-5)', () => {
    expect(unlocksOnGestureOnly()).toBe(true)
    expect(stopAllAudioContract()).toEqual({
      registersEverySource: true,
      invokesRegisteredStops: true,
      clearsAfterStopping: true,
    })
  })

  it('throws the fixed server message instead of a stub (rule 6)', () => {
    expect(AUDIO_SERVER_ERROR_MESSAGE).toBe('Web Audio is only supported in browser environments.')
  })
})

describe('cue sequencer cancellation (PLAT-963)', () => {
  it('caps a pause at 4000 ms (rule 3, acceptance 3)', () => {
    expect(CUE_MAX_PAUSE_MS).toBe(4000)
    expect(cuePauseMs(30_000)).toBe(4000)
    expect(cuePauseMs(1200)).toBe(1200)
    expect(cuePauseMs(-50)).toBe(0)
    expect(cuePauseMs(Number.NaN)).toBe(0)
    expect(cuePauseMs(9000, 500)).toBe(500)
  })

  it('cancels pending timers and never overlaps sequences (rules 1-2)', () => {
    expect(cancelCoversPendingTimers()).toBe(true)
    expect(startCancelsPreviousSequence()).toBe(true)
  })

  it('keeps the scheduler injectable and fires onDone only for a completed sequence (rules 4-5)', () => {
    expect(schedulerIsInjectable()).toBe(true)
    expect(onDoneFires(false)).toBe(true)
    expect(onDoneFires(true)).toBe(false)
  })
})
