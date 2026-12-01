import { describe, expect, it } from 'vitest'
import {
  AUDIO_CONTEXT_CLASS_NAMES,
  AUDIO_SERVER_ERROR_MESSAGE,
  CUE_MAX_PAUSE_MS,
  SHARED_AUDIO_CONTEXTS,
  cancelCoversPendingTimers,
  createCueRunner,
  createStopRegistry,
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
  it('caps a pause at 4000 ms, checked at the cap and past it (rule 3, acceptance 3)', () => {
    expect(CUE_MAX_PAUSE_MS).toBe(4000)
    expect(cuePauseMs(3999)).toBe(3999)
    expect(cuePauseMs(4000)).toBe(4000)
    expect(cuePauseMs(4001)).toBe(4000)
    expect(cuePauseMs(30_000)).toBe(4000)
    expect(cuePauseMs(1200)).toBe(1200)
    expect(cuePauseMs(-50)).toBe(0)
    expect(cuePauseMs(Number.NaN)).toBe(0)
    expect(cuePauseMs(9000, 500)).toBe(500)
    expect(cuePauseMs(499, 500)).toBe(499)
    expect(cuePauseMs(500, 500)).toBe(500)
    expect(cuePauseMs(501, 500)).toBe(500)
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

function fakeSchedule() {
  const pending: Array<{ fn: () => void; ms: number; cancelled: boolean }> = []
  const schedule = (fn: () => void, ms: number) => {
    const record = { fn, ms, cancelled: false }
    pending.push(record)
    return () => {
      record.cancelled = true
    }
  }
  return { pending, schedule }
}

const flush = () => new Promise<void>((resolve) => setTimeout(resolve, 0))

describe('stop registry lifetime (PLAT-962 rule 5)', () => {
  it('empties after a sequence finishes on its own', async () => {
    const registry = createStopRegistry()
    const { pending, schedule } = fakeSchedule()
    let done = 0
    const runner = createCueRunner({
      cues: [{ text: 'one', pauseMs: 100 }],
      speak: () => {},
      onDone: () => {
        done += 1
      },
      schedule,
      registry,
    })

    runner.start()
    await flush()
    expect(runner.registrySize()).toBe(1)
    pending[0]!.fn()
    await flush()
    expect(done).toBe(1)
    expect(runner.done()).toBe(true)
    expect(runner.registrySize()).toBe(0)
  })

  it('empties after a cancel, and the pending cue never speaks', async () => {
    const registry = createStopRegistry()
    const { pending, schedule } = fakeSchedule()
    const spoken: string[] = []
    let done = 0
    const runner = createCueRunner({
      cues: [
        { text: 'one', pauseMs: 4000 },
        { text: 'two', pauseMs: 4000 },
      ],
      speak: (text) => {
        spoken.push(text)
      },
      onDone: () => {
        done += 1
      },
      schedule,
      registry,
    })

    runner.start()
    await flush()
    expect(spoken).toEqual(['one'])
    expect(runner.registrySize()).toBe(1)
    runner.stop()
    expect(runner.registrySize()).toBe(0)
    pending[0]!.fn()
    await flush()
    expect(spoken).toEqual(['one'])
    expect(done).toBe(0)
    expect(runner.registrySize()).toBe(0)
  })

  it('empties through stopAllAudio too, and runs the registered stop', async () => {
    const registry = createStopRegistry()
    const { schedule } = fakeSchedule()
    const spoken: string[] = []
    const runner = createCueRunner({
      cues: [{ text: 'one', pauseMs: 10 }],
      speak: (text) => {
        spoken.push(text)
      },
      schedule,
      registry,
    })

    runner.start()
    await flush()
    expect(registry.size()).toBe(1)
    registry.stopAll()
    expect(registry.size()).toBe(0)
    expect(spoken).toEqual(['one'])
  })
})
