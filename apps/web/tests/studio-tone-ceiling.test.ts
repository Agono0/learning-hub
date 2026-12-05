/**
 * Studio tones go through the shared output chain (spec 39.08 APT-809).
 *
 * Both studios used to connect their oscillator straight to `ctx.destination`, which skips the
 * master gain, the soft limiter and `stopAllAudio`. This pins the helper they now share: the tone
 * reaches the master gain node and nothing else, it registers a stop function, and it unregisters
 * when it ends.
 */
import { beforeEach, describe, expect, it, vi } from 'vitest'

const state: {
  destination: { id: string }
  masterGain: { id: string; connect: ReturnType<typeof vi.fn> }
  gainConnect: ReturnType<typeof vi.fn>
  oscStart: ReturnType<typeof vi.fn>
  oscStop: ReturnType<typeof vi.fn>
  oscOnEnded: (() => void) | null
  registered: Array<() => void>
  unregisterCalls: number
} = {
  destination: { id: 'destination' },
  masterGain: { id: 'master', connect: vi.fn() },
  gainConnect: vi.fn(),
  oscStart: vi.fn(),
  oscStop: vi.fn(),
  oscOnEnded: null,
  registered: [],
  unregisterCalls: 0,
}

let sharedContextAvailable = true

vi.mock('../src/lib/audio-graph', () => ({
  getSharedAudioContext: async () => {
    if (!sharedContextAvailable) return null
    return {
      currentTime: 0,
      destination: state.destination,
      createOscillator: () => {
        const osc = {
          type: 'sine',
          frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
          connect: vi.fn(),
          start: state.oscStart,
          stop: state.oscStop,
          onended: null as null | (() => void),
        }
        // Record the handler the helper assigns, so the test can fire it.
        Object.defineProperty(osc, 'onended', {
          get: () => state.oscOnEnded,
          set: (fn: (() => void) | null) => {
            state.oscOnEnded = fn
          },
        })
        return osc
      },
      createGain: () => ({
        gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
        connect: state.gainConnect,
      }),
    }
  },
  getMasterGain: async () => state.masterGain,
  registerAudioSource: (stopFn: () => void) => {
    state.registered.push(stopFn)
    return () => {
      state.unregisterCalls += 1
    }
  },
}))

describe('studio tone output path', () => {
  beforeEach(() => {
    state.gainConnect.mockClear()
    state.oscStart.mockClear()
    state.oscStop.mockClear()
    state.registered = []
    state.unregisterCalls = 0
    state.oscOnEnded = null
    sharedContextAvailable = true
  })

  it('connects the tone to the master gain, never to the destination', async () => {
    const { playStudioTone } = await import('../src/lib/studio-tone')
    await playStudioTone({ frequency: 523.25, gain: 0.12, durationSeconds: 0.3 })

    expect(state.gainConnect).toHaveBeenCalledTimes(1)
    expect(state.gainConnect).toHaveBeenCalledWith(state.masterGain)
    expect(state.gainConnect).not.toHaveBeenCalledWith(state.destination)
  })

  it('registers a stop function and unregisters it when the tone ends', async () => {
    const { playStudioTone } = await import('../src/lib/studio-tone')
    await playStudioTone({ frequency: 440, gain: 0.15, durationSeconds: 0.35 })

    expect(state.registered).toHaveLength(1)
    expect(state.unregisterCalls).toBe(0)

    state.oscOnEnded?.()
    expect(state.unregisterCalls).toBe(1)
  })

  it('a global stopAllAudio stops the registered tone', async () => {
    const { playStudioTone } = await import('../src/lib/studio-tone')
    await playStudioTone({ frequency: 329.63, gain: 0.12, durationSeconds: 0.25 })

    state.oscStop.mockClear()
    for (const stop of state.registered) stop()
    expect(state.oscStop).toHaveBeenCalled()
  })

  it('stays silent instead of throwing when no audio context is available', async () => {
    sharedContextAvailable = false
    const { playStudioTone } = await import('../src/lib/studio-tone')
    await expect(
      playStudioTone({ frequency: 440, gain: 0.1, durationSeconds: 0.2 }),
    ).resolves.toBeUndefined()
    expect(state.oscStart).not.toHaveBeenCalled()
  })
})
