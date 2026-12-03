/**
 * The speech client's three honesty rules (spec 18.71 WHS-001 to WHS-003).
 *
 * 1. The recorder terminates: stop(), the cap and the device ending all settle the same promise,
 *    which the old code never did (it waited on an 'ended' event a ScriptProcessorNode never fires).
 * 2. Nothing is fetched before the learner consents, and the consent line names the model and its
 *    size.
 * 3. The English-only model refuses another language instead of returning confident wrong text.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const pipeline = vi.fn()
const env: Record<string, unknown> = {}

vi.mock('@huggingface/transformers', () => ({
  pipeline: (...args: unknown[]) => pipeline(...(args as [])),
  env,
}))

interface FakeTrack {
  stopped: boolean
  ended: (() => void)[]
  stop(): void
  addEventListener(type: string, listener: () => void): void
  fireEnded(): void
}

interface FakeProcessor {
  onaudioprocess:
    ((event: { inputBuffer: { getChannelData(i: number): Float32Array } }) => void) | null
  disconnected: boolean
  connect(): void
  disconnect(): void
}

function fakeBrowser(
  options: { sampleRate?: number; deny?: boolean; failGetUserMedia?: boolean } = {},
) {
  const track: FakeTrack = {
    stopped: false,
    ended: [],
    stop() {
      this.stopped = true
    },
    addEventListener(type, listener) {
      if (type === 'ended') this.ended.push(listener)
    },
    fireEnded() {
      for (const listener of this.ended) listener()
    },
  }

  const processor: FakeProcessor = {
    onaudioprocess: null,
    disconnected: false,
    connect() {},
    disconnect() {
      this.disconnected = true
    },
  }

  const state = { closed: false, getUserMediaCalls: 0 }

  class FakeAudioContext {
    sampleRate = options.sampleRate ?? 48000
    destination = {}
    createMediaStreamSource() {
      return { connect() {}, disconnect() {} }
    }
    createAnalyser() {
      return {
        fftSize: 0,
        frequencyBinCount: 4,
        getByteFrequencyData(bins: Uint8Array) {
          bins.fill(255)
        },
      }
    }
    createScriptProcessor() {
      return processor
    }
    close() {
      state.closed = true
      return Promise.resolve()
    }
  }

  const mediaDevices = {
    getUserMedia: async () => {
      state.getUserMediaCalls += 1
      if (options.deny) throw new Error('Permission denied')
      return { getTracks: () => [track] }
    },
  }

  Object.defineProperty(globalThis, 'window', {
    value: { AudioContext: FakeAudioContext },
    configurable: true,
    writable: true,
  })
  Object.defineProperty(globalThis, 'navigator', {
    value: options.failGetUserMedia ? {} : { mediaDevices },
    configurable: true,
    writable: true,
  })

  return { track, processor, state }
}

function removeBrowser() {
  Object.defineProperty(globalThis, 'window', {
    value: undefined,
    configurable: true,
    writable: true,
  })
  Object.defineProperty(globalThis, 'navigator', { value: {}, configurable: true, writable: true })
}

/** One ScriptProcessor block: 4096 samples of silence. */
function block(length = 4096) {
  return { inputBuffer: { getChannelData: () => new Float32Array(length) } }
}

async function freshModule() {
  vi.resetModules()
  return import('../src/lib/stt-client')
}

beforeEach(() => {
  pipeline.mockReset()
  env.allowLocalModels = true
})

afterEach(() => {
  vi.useRealTimers()
  removeBrowser()
})

describe('consent gate', () => {
  it('fetches nothing and reports consent-required when the learner has not agreed', async () => {
    const { getWhisperEngine } = await freshModule()
    const engine = await getWhisperEngine({ consent: false })

    expect(engine.ready).toBe(false)
    expect(engine.unavailableReason).toBe('consent-required')
    expect(pipeline).not.toHaveBeenCalled()
    await expect(engine.transcribe(new Float32Array(10), { lang: 'en' })).resolves.toEqual({
      ok: false,
      reason: 'engine-not-ready',
    })
  })

  it('names the model, the dtype and the bytes a download dialog shows', async () => {
    const { whisperDownloadFacts } = await freshModule()
    const facts = whisperDownloadFacts()

    expect(facts.model).toBe('onnx-community/whisper-tiny.en')
    expect(facts.dtype).toBe('q8')
    expect(facts.bytes).toBe(43_263_838)
    expect(facts.megabytes).toBe(43)
    expect(facts.sizeSource).toContain('huggingface.co/api/models/onnx-community/whisper-tiny.en')
  })

  it('loads once for two callers once consent is given', async () => {
    const transcriber = vi.fn(async () => ({ text: ' hello ' }))
    pipeline.mockResolvedValue(transcriber)
    const { getWhisperEngine } = await freshModule()

    const [first, second] = await Promise.all([
      getWhisperEngine({ consent: true }),
      getWhisperEngine({ consent: true }),
    ])

    expect(pipeline).toHaveBeenCalledTimes(1)
    expect(pipeline).toHaveBeenCalledWith(
      'automatic-speech-recognition',
      'onnx-community/whisper-tiny.en',
      expect.objectContaining({ dtype: 'q8' }),
    )
    expect(env.allowLocalModels).toBe(false)
    expect(first.ready).toBe(true)
    expect(second).toBe(first)
    await expect(first.transcribe(new Float32Array(8), { lang: 'en-US' })).resolves.toEqual({
      ok: true,
      text: 'hello',
    })
  })

  it('reports a failed load instead of a silently empty transcript', async () => {
    pipeline.mockRejectedValue(new Error('no WebGPU'))
    const { getWhisperEngine } = await freshModule()

    const engine = await getWhisperEngine({ consent: true })

    expect(engine.ready).toBe(false)
    expect(engine.unavailableReason).toBe('load-failed')
  })
})

describe('language honesty', () => {
  it('refuses a non-English language instead of transcribing it', async () => {
    const transcriber = vi.fn(async () => ({ text: 'wrong english words' }))
    pipeline.mockResolvedValue(transcriber)
    const { getWhisperEngine } = await freshModule()

    const engine = await getWhisperEngine({ consent: true })
    await expect(engine.transcribe(new Float32Array(8), { lang: 'ar-EG' })).resolves.toEqual({
      ok: false,
      reason: 'unsupported-language',
    })
    expect(transcriber).not.toHaveBeenCalled()
  })

  it('treats an empty transcript as nothing heard, never as success', async () => {
    pipeline.mockResolvedValue(vi.fn(async () => ({ text: '   ' })))
    const { getWhisperEngine } = await freshModule()

    const engine = await getWhisperEngine({ consent: true })
    await expect(engine.transcribe(new Float32Array(8), { lang: 'en' })).resolves.toEqual({
      ok: false,
      reason: 'nothing-heard',
    })
  })

  it('knows which languages the tiny English model covers', async () => {
    const { whisperSupportsLanguage } = await freshModule()
    expect(whisperSupportsLanguage('en')).toBe(true)
    expect(whisperSupportsLanguage('en-GB')).toBe(true)
    expect(whisperSupportsLanguage('ar-EG')).toBe(false)
    expect(whisperSupportsLanguage('')).toBe(true)
  })
})

describe('speech mode probe', () => {
  it('returns whisper when the model is loaded', async () => {
    fakeBrowser()
    const { getAvailableSpeechMode } = await freshModule()
    expect(getAvailableSpeechMode({ whisperReady: true })).toBe('whisper')
  })

  it('falls back to browser speech, then to text', async () => {
    fakeBrowser()
    const { getAvailableSpeechMode } = await freshModule()
    expect(getAvailableSpeechMode()).toBe('text')

    Object.defineProperty(globalThis, 'window', {
      value: { AudioContext: class {}, SpeechRecognition: class {} },
      configurable: true,
      writable: true,
    })
    expect(getAvailableSpeechMode()).toBe('webspeech')
  })
})

describe('recordMicAudio', () => {
  it('resolves with 16 kHz audio when the caller stops it', async () => {
    const { processor } = fakeBrowser()
    const { recordMicAudio } = await freshModule()

    const recording = recordMicAudio(15000, undefined, () => true)
    await Promise.resolve()
    await Promise.resolve()

    processor.onaudioprocess?.(block(4096))
    recording.stop()

    // The old implementation never settled; a 2 s race is the assertion that it does.
    const audio = await Promise.race([
      recording.result,
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error('recording hung')), 2000),
      ),
    ])

    expect(audio.length).toBe(1365)
  })

  it('resolves at the duration cap without anyone calling stop', async () => {
    vi.useFakeTimers()
    const { processor } = fakeBrowser()
    const { recordMicAudio } = await freshModule()

    const recording = recordMicAudio(15000, undefined, () => true)
    await vi.advanceTimersByTimeAsync(0)
    processor.onaudioprocess?.(block(2048))
    await vi.advanceTimersByTimeAsync(15000)

    const audio = await recording.result
    expect(audio.length).toBe(683)
  })

  it('resolves when the device ends the track', async () => {
    const { track, processor } = fakeBrowser()
    const { recordMicAudio } = await freshModule()

    const recording = recordMicAudio(15000, undefined, () => true)
    await Promise.resolve()
    await Promise.resolve()
    processor.onaudioprocess?.(block(1024))
    track.fireEnded()

    const audio = await recording.result
    expect(audio.length).toBe(341)
  })

  it('stops the tracks and closes the context so the microphone light goes off', async () => {
    const { track, processor, state } = fakeBrowser()
    const { recordMicAudio } = await freshModule()

    const recording = recordMicAudio(15000, undefined, () => true)
    await Promise.resolve()
    await Promise.resolve()
    recording.stop()
    await recording.result

    expect(track.stopped).toBe(true)
    expect(state.closed).toBe(true)
    expect(processor.disconnected).toBe(true)
    expect(processor.onaudioprocess).toBeNull()
  })

  it('reports a denied microphone as a permission failure, not a hang', async () => {
    fakeBrowser({ deny: true })
    const { recordMicAudio, MicRecorderError } = await freshModule()

    const recording = recordMicAudio(15000, undefined, () => true)
    await expect(recording.result).rejects.toBeInstanceOf(MicRecorderError)
    await expect(recording.result).rejects.toMatchObject({ reason: 'permission-denied' })
  })

  it('refuses to ask for the microphone without consent, before getUserMedia', async () => {
    fakeBrowser()
    const gum = vi.spyOn(navigator.mediaDevices, 'getUserMedia')
    const { recordMicAudio } = await freshModule()

    const recording = recordMicAudio(15000, undefined, () => false)

    await expect(recording.result).rejects.toMatchObject({ reason: 'consent-required' })
    expect(gum).not.toHaveBeenCalled()
  })

  it('reads the consent on every recording, so a revoke stops the next one', async () => {
    fakeBrowser()
    const { recordMicAudio } = await freshModule()
    let granted = true

    const first = recordMicAudio(15000, undefined, () => granted)
    await Promise.resolve()
    await Promise.resolve()
    first.stop()
    await first.result

    granted = false
    await expect(recordMicAudio(15000, undefined, () => granted).result).rejects.toMatchObject({
      reason: 'consent-required',
    })
  })

  it('reports a platform without a microphone as unsupported', async () => {
    removeBrowser()
    const { recordMicAudio } = await freshModule()

    await expect(recordMicAudio(15000, undefined, () => true).result).rejects.toMatchObject({
      reason: 'unsupported',
    })
  })

  it('reports the level meter between 0 and 1', async () => {
    const { processor } = fakeBrowser()
    const { recordMicAudio } = await freshModule()
    const levels: number[] = []

    const recording = recordMicAudio(
      15000,
      (level) => levels.push(level),
      () => true,
    )
    await Promise.resolve()
    await Promise.resolve()
    processor.onaudioprocess?.(block(512))
    recording.stop()
    await recording.result

    expect(levels).toHaveLength(1)
    expect(levels[0]).toBeGreaterThanOrEqual(0)
    expect(levels[0]).toBeLessThanOrEqual(1)
  })

  it('settles once even when stop is pressed twice', async () => {
    const { processor } = fakeBrowser()
    const { recordMicAudio } = await freshModule()

    const recording = recordMicAudio(15000, undefined, () => true)
    await Promise.resolve()
    await Promise.resolve()
    processor.onaudioprocess?.(block(4096))
    recording.stop()
    recording.stop()

    const audio = await recording.result
    expect(audio.length).toBe(1365)
  })
})
