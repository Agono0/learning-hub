/**
 * Spec 08 ambient focus, part 3: proof for apps/web/src/lib/audio-graph.ts.
 *
 * The graph is browser code, so the test runs in the node project with a fake window and a fake
 * AudioContext. Each test loads a fresh copy of the module so the shared graph starts empty.
 *
 * Proven here (code paths, not sound): the master gain is built at the app ceiling (0.7) with a
 * limiter in front of the output; volume requests are held under the ceiling and the ramp is capped
 * at one second; a ducking event ramps the master down and the restore never goes above the user's
 * gain; a transient or permanent event pauses; a device change that needs a choice stops playback
 * and a headphones connect does not; a suspended context is resumed and counted, and the rebuild
 * gives up after three failures.
 *
 * Found and not fixed here: a duck restores to the ducked gain, not the user's gain, because the
 * duck ramp overwrites the remembered user gain (audio-graph.ts:140). That is an it.todo below.
 *
 * Not proven here: any sound, the limiter's real curve in a browser, autoplay, a real device list,
 * or the spec claims that name this file but describe other behaviour (listed as it.todo below).
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { OUTPUT_CEILING, RAMP_MS } from '@learning-hub/core/audio/volume-safety'

type AudioGraph = typeof import('../src/lib/audio-graph')

class FakeParam {
  value = 1
  setValueAtTime = vi.fn()
  cancelScheduledValues = vi.fn()
  linearRampToValueAtTime = vi.fn()
}

class FakeGainNode {
  gain = new FakeParam()
  connect = vi.fn()
}

class FakeLimiter {
  threshold = new FakeParam()
  knee = new FakeParam()
  ratio = new FakeParam()
  attack = new FakeParam()
  release = new FakeParam()
  connect = vi.fn()
}

const made: { ctx: FakeAudioContext | null; gains: FakeGainNode[]; limiters: FakeLimiter[] } = {
  ctx: null,
  gains: [],
  limiters: [],
}

class FakeAudioContext {
  state: 'running' | 'suspended' | 'closed' = 'running'
  currentTime = 0
  destination = { id: 'destination' }
  resume = vi.fn(async () => {
    this.state = 'running'
  })
  constructor() {
    made.ctx = this
  }
  createGain(): FakeGainNode {
    const g = new FakeGainNode()
    made.gains.push(g)
    return g
  }
  createDynamicsCompressor(): FakeLimiter {
    const l = new FakeLimiter()
    made.limiters.push(l)
    return l
  }
}

let graph: AudioGraph

async function freshGraph(): Promise<AudioGraph> {
  vi.resetModules()
  return (await import('../src/lib/audio-graph')) as AudioGraph
}

function masterRamps(): Array<[number, number]> {
  const master = made.gains[0]
  return (master?.gain.linearRampToValueAtTime.mock.calls ?? []).map(
    (c) => [c[0] as number, c[1] as number] as [number, number],
  )
}

beforeEach(async () => {
  made.ctx = null
  made.gains = []
  made.limiters = []
  vi.stubGlobal('window', { AudioContext: FakeAudioContext })
  graph = await freshGraph()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('the shared output chain and the app ceiling (AMB-2400)', () => {
  it('refuses to run outside a browser', async () => {
    vi.unstubAllGlobals()
    vi.stubGlobal('window', undefined)
    graph = await freshGraph()
    await expect(graph.getSharedAudioContext()).rejects.toThrow(/only supported in browser/)
  })

  it('builds the master gain at the app ceiling and sends it through the limiter to the output', async () => {
    await graph.getSharedAudioContext()
    const master = made.gains[0]!
    expect(master.gain.setValueAtTime).toHaveBeenCalledWith(OUTPUT_CEILING.masterGain, 0)
    const limiter = made.limiters[0]!
    expect(master.connect).toHaveBeenCalledWith(limiter)
    expect(limiter.connect).toHaveBeenCalledWith(made.ctx!.destination)
  })

  it('sets the limiter threshold at the knee in decibels, with the knee to the peak', async () => {
    await graph.getSharedAudioContext()
    const limiter = made.limiters[0]!
    const kneeDb = 20 * Math.log10(OUTPUT_CEILING.limiterKnee)
    const peakDb = 20 * Math.log10(OUTPUT_CEILING.limiterPeak)
    expect(limiter.threshold.setValueAtTime.mock.calls[0]![0]).toBeCloseTo(kneeDb, 5)
    expect(limiter.knee.setValueAtTime.mock.calls[0]![0]).toBeCloseTo(peakDb - kneeDb, 5)
    expect(limiter.ratio.setValueAtTime.mock.calls[0]![0]).toBe(20)
  })

  it('returns the same context on every call', async () => {
    const a = await graph.getSharedAudioContext()
    const b = await graph.getSharedAudioContext()
    expect(a).toBe(b)
    expect(made.gains).toHaveLength(1)
  })

  it('holds a requested volume under the ceiling and never above it', async () => {
    await graph.setMasterVolume(1)
    expect(masterRamps()[0]![0]).toBe(OUTPUT_CEILING.masterGain)
  })

  it('reads a negative or non-number volume as silence', async () => {
    await graph.setMasterVolume(-0.4)
    await graph.setMasterVolume(Number.NaN)
    const targets = masterRamps().map((r) => r[0])
    expect(targets).toEqual([0, 0])
  })

  it('uses the slider ramp by default and never ramps longer than one second', async () => {
    const ctxNow = 0
    await graph.setMasterVolume(0.3)
    await graph.setMasterVolume(0.3, 5000)
    const [, sliderEnd] = masterRamps()[0]!
    const [, capEnd] = masterRamps()[1]!
    expect(sliderEnd).toBeCloseTo(ctxNow + RAMP_MS.slider / 1000, 5)
    expect(capEnd).toBeCloseTo(ctxNow + RAMP_MS.max / 1000, 5)
  })

  it('cancels the running ramp and starts again from the gain playing now', async () => {
    await graph.setMasterVolume(0.3)
    const master = made.gains[0]!
    expect(master.gain.cancelScheduledValues).toHaveBeenCalled()
    expect(master.gain.setValueAtTime).toHaveBeenCalledWith(master.gain.value, 0)
  })
})

describe('stopping every source', () => {
  it('calls each registered stop once and resets the master to the ceiling', async () => {
    await graph.getSharedAudioContext()
    const stopA = vi.fn()
    const stopB = vi.fn()
    graph.registerAudioSource(stopA)
    graph.registerAudioSource(stopB)
    graph.stopAllAudio()
    expect(stopA).toHaveBeenCalledTimes(1)
    expect(stopB).toHaveBeenCalledTimes(1)
    expect(made.gains[0]!.gain.setValueAtTime).toHaveBeenLastCalledWith(OUTPUT_CEILING.masterGain, 0)
  })

  it('does not stop a source after its cleanup has run', async () => {
    const stop = vi.fn()
    const unregister = graph.registerAudioSource(stop)
    unregister()
    graph.stopAllAudio()
    expect(stop).not.toHaveBeenCalled()
  })

  it('keeps going when one stop throws', async () => {
    const bad = vi.fn(() => {
      throw new Error('already stopped')
    })
    const good = vi.fn()
    graph.registerAudioSource(bad)
    graph.registerAudioSource(good)
    expect(() => graph.stopAllAudio()).not.toThrow()
    expect(good).toHaveBeenCalledTimes(1)
  })
})

describe('audio focus events (AMB-2000)', () => {
  it('ducks the master on a ducking event and never lifts it above the user gain when the duck ends', async () => {
    await graph.setMasterVolume(0.5)
    const paused = await graph.applyAudioInterruption({ kind: 'duck', atMs: 0 })
    expect(paused).toBe(false)
    const ducked = masterRamps().at(-1)![0]
    expect(ducked).toBeLessThan(0.5)
    expect(ducked).toBeGreaterThan(0)

    const resumed = await graph.applyAudioInterruption({ kind: 'ended', atMs: 10_000 })
    expect(resumed).toBe(false)
    expect(masterRamps().at(-1)![0]).toBeLessThanOrEqual(0.5)
  })

  it.todo(
    'a duck restores to the user gain, not the ducked gain: audio-graph.ts:140 overwrites userGain with the ducked value, so the restore lands at the ducked level (source fix not made in this lane)',
  )

  it('pauses on a transient event and resumes at the user gain when it ends', async () => {
    await graph.setMasterVolume(0.5)
    const paused = await graph.applyAudioInterruption({ kind: 'transient', atMs: 0, durationMs: 5000 })
    expect(paused).toBe(true)
    expect(graph.audioInterruptionState().active).toBe('transient')
    const resumed = await graph.applyAudioInterruption({ kind: 'ended', atMs: 20_000 })
    expect(resumed).toBe(false)
    expect(masterRamps().at(-1)![0]).toBe(0.5)
  })

  it('stays paused on a permanent event, even after it reports ended', async () => {
    const first = await graph.applyAudioInterruption({ kind: 'permanent', atMs: 0 })
    expect(first).toBe(true)
    expect(graph.audioInterruptionState().active).toBe('permanent')
    const second = await graph.applyAudioInterruption({ kind: 'ended', atMs: 60_000 })
    expect(second).toBe(true)
  })

  it('ignores a second event that arrives inside the debounce window', async () => {
    await graph.applyAudioInterruption({ kind: 'transient', atMs: 10_000, durationMs: 5000 })
    await graph.applyAudioInterruption({ kind: 'ended', atMs: 10_500 })
    expect(graph.audioInterruptionState().active).toBe('transient')
  })
})

describe('output device changes (AMB-2001)', () => {
  it('pauses and reports no device when the output is removed, and stops the sources', async () => {
    const stop = vi.fn()
    graph.registerAudioSource(stop)
    const result = graph.applyAudioDeviceChange(null)
    expect(result).toEqual({ paused: true, device: null })
    expect(stop).toHaveBeenCalledTimes(1)
  })

  it('lets headphones take over without asking', () => {
    const headphones = { id: 'hp-1', kind: 'headphones' as const, label: 'Headphones' }
    const result = graph.applyAudioDeviceChange(headphones)
    expect(result.paused).toBe(false)
    expect(result.device).toEqual(headphones)
  })

  it('never uses a new speaker silently: it pauses until the user answers', () => {
    const stop = vi.fn()
    graph.registerAudioSource(stop)
    const speaker = { id: 'spk-1', kind: 'speakers' as const, label: 'Kitchen speaker' }
    const result = graph.applyAudioDeviceChange(speaker)
    expect(result).toEqual({ paused: true, device: null })
    expect(stop).toHaveBeenCalledTimes(1)
  })
})

describe('context recovery (AMB-2002)', () => {
  it('resumes a suspended context and counts the rebuild', async () => {
    await graph.getSharedAudioContext()
    made.ctx!.state = 'suspended'
    await graph.getSharedAudioContext()
    expect(made.ctx!.resume).toHaveBeenCalledTimes(1)
    expect(graph.audioRebuildCount()).toBe(1)
  })

  it('stops retrying after three failed rebuilds', async () => {
    await graph.getSharedAudioContext()
    made.ctx!.state = 'suspended'
    made.ctx!.resume.mockRejectedValue(new Error('blocked'))
    await graph.getSharedAudioContext()
    await graph.getSharedAudioContext()
    await graph.getSharedAudioContext()
    await expect(graph.getSharedAudioContext()).rejects.toMatchObject({
      name: 'AudioRecoveryStoppedError',
    })
    expect(made.ctx!.resume).toHaveBeenCalledTimes(3)
  })
})

describe('recovery listeners', () => {
  it('returns a cleanup function even where no device list exists', () => {
    const cleanup = graph.installAudioRecoveryListeners()
    expect(typeof cleanup).toBe('function')
    expect(() => cleanup()).not.toThrow()
  })
})

describe('spec 08 pages in this lane that name audio-graph.ts but describe other behaviour (not proven)', () => {
  it.todo('08.299 a scene whose own layers the user puts in a different order: layer order is not in audio-graph')
  it.todo('08.335 a session the user plays on a speaker: only the device switch is covered, not sound routing')
  it.todo('08.342 a sound the user balances between their ears: no per-ear balance in audio-graph')
  it.todo('08.363 a volume remembered for each pair of earphones: no per-device volume memory in audio-graph')
})
