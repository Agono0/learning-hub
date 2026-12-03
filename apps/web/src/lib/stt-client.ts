'use client'

/**
 * On-device speech-to-text (browser only): whisper-tiny.en through transformers.js.
 *
 * The engine and the recorder are honest about their limits before anything uses them:
 *
 * 1. Nothing is fetched from the network until the learner agrees. `getWhisperEngine` without
 *    `consent` returns a not-ready engine and never imports the pipeline, and `whisperDownloadFacts`
 *    is what a download dialog shows: the model id, the dtype and the bytes it will pull.
 * 2. The model is `whisper-tiny.en`, so it only transcribes English. Asking it for Arabic used to
 *    return confident wrong English; `transcribe` now refuses with a named reason before it runs,
 *    so nothing wrong lands in a capture box.
 * 3. An empty result is a failure, not a saved empty note.
 * 4. The recorder terminates: `stop()`, the duration cap and the device ending all finish the same
 *    way, so a caller always gets its audio or its error, never a promise that waits forever.
 */
import { resampleTo16k } from '@learning-hub/core/audio/index'

/**
 * What the download actually fetches. The byte count is the sum of the q8 (`_quantized`) files and
 * the tokenizer and configs the pipeline reads, read from the model's file listing on 2026-12-03:
 * encoder_model_quantized 10,124,993 + decoder_model_merged_quantized 30,718,858 +
 * tokenizer.json 2,405,679 + config, preprocessor, generation and quantize configs 14,308.
 */
export const WHISPER_MODEL = {
  id: 'onnx-community/whisper-tiny.en',
  dtype: 'q8',
  bytes: 43_263_838,
  sizeSource:
    'https://huggingface.co/api/models/onnx-community/whisper-tiny.en/tree/main?recursive=true',
} as const

/** The line a download dialog shows: what is fetched, and how big it is. */
export function whisperDownloadFacts(): {
  model: string
  dtype: string
  bytes: number
  megabytes: number
  sizeSource: string
} {
  return {
    model: WHISPER_MODEL.id,
    dtype: WHISPER_MODEL.dtype,
    bytes: WHISPER_MODEL.bytes,
    megabytes: Math.round(WHISPER_MODEL.bytes / 1_000_000),
    sizeSource: WHISPER_MODEL.sizeSource,
  }
}

export type SttResult =
  | { ok: true; text: string }
  | { ok: false; reason: 'unsupported-language' | 'engine-not-ready' | 'nothing-heard' }

export interface SttEngine {
  model: string
  ready: boolean
  /** Why it is not ready: the learner has not agreed to the download, or the load failed. */
  unavailableReason: 'consent-required' | 'load-failed' | null
  /** `lang` is required, so a caller cannot ask the English-only model for another language by omission. */
  transcribe(audio16k: Float32Array, options: { lang: string }): Promise<SttResult>
}

/** whisper-tiny.en transcribes English and nothing else; anything else is refused, not guessed. */
export function whisperSupportsLanguage(lang: string): boolean {
  return (lang || 'en').split('-')[0]!.toLowerCase() === 'en'
}

export interface WhisperLoadOptions {
  /** The learner pressed the download button. Nothing is fetched without it. */
  consent: boolean
  onProgress?: (info: { status: string; progress?: number; file?: string }) => void
}

let whisperPromise: Promise<SttEngine> | null = null

function notReady(reason: 'consent-required' | 'load-failed'): SttEngine {
  return {
    model: WHISPER_MODEL.id,
    ready: false,
    unavailableReason: reason,
    transcribe: async () => ({ ok: false, reason: 'engine-not-ready' }),
  }
}

/**
 * Loads and caches the on-device model, but only after the learner agreed to the download. A call
 * without consent touches no network and caches nothing, so the consenting call later still loads.
 */
export function getWhisperEngine(options: WhisperLoadOptions): Promise<SttEngine> {
  if (!options.consent) return Promise.resolve(notReady('consent-required'))
  if (whisperPromise) return whisperPromise

  const progress = new Set<(info: { status: string; progress?: number; file?: string }) => void>()
  if (options.onProgress) progress.add(options.onProgress)

  whisperPromise = (async () => {
    try {
      const { pipeline, env } = await import('@huggingface/transformers')
      env.allowLocalModels = false

      const transcriber = await pipeline('automatic-speech-recognition', WHISPER_MODEL.id, {
        dtype: WHISPER_MODEL.dtype,
        progress_callback: (info: { status: string; progress?: number; file?: string }) => {
          for (const listener of progress) {
            try {
              listener(info)
            } catch {
              /* a listener's own failure must not break the download */
            }
          }
        },
      })

      return {
        model: WHISPER_MODEL.id,
        ready: true,
        unavailableReason: null,
        transcribe: async (audio16k: Float32Array, transcribeOptions: { lang: string }) => {
          if (!whisperSupportsLanguage(transcribeOptions.lang))
            return { ok: false, reason: 'unsupported-language' }
          const res = (await transcriber(audio16k)) as { text?: string } | string
          const text = (typeof res === 'string' ? res : (res.text ?? '')).trim()
          if (text === '') return { ok: false, reason: 'nothing-heard' }
          return { ok: true, text }
        },
      }
    } catch {
      return notReady('load-failed')
    } finally {
      progress.clear()
    }
  })()

  return whisperPromise
}

export type MicFailureReason = 'consent-required' | 'unsupported' | 'permission-denied' | 'no-audio'

/** A recording failure the caller can act on, rather than a bare string. */
export class MicRecorderError extends Error {
  readonly reason: MicFailureReason

  constructor(reason: MicFailureReason) {
    super(
      reason === 'consent-required'
        ? 'The microphone is off for dictation.'
        : reason === 'unsupported'
          ? 'Microphone recording not supported on this platform.'
          : reason === 'permission-denied'
            ? 'Microphone access is off.'
            : 'The microphone stopped before any audio arrived.',
    )
    this.name = 'MicRecorderError'
    this.reason = reason
  }
}

export interface MicRecording {
  /** The audio as 16 kHz mono, or the reason it never arrived. Settles once, on every path. */
  result: Promise<Float32Array>
  /** Ends the recording and resolves `result` with what was captured so far. */
  stop(): void
}

/**
 * Records from the microphone and always terminates: the caller's `stop()`, the duration cap, and
 * the device ending the track all resolve the same promise with the audio captured so far.
 */
export function recordMicAudio(
  maxDurationMs: number,
  onAudioLevel: ((level: number) => void) | undefined,
  /**
   * The speech consent, read here on every call. Required, so no caller can open the microphone
   * without asking the setting first; called again for each recording, so a revoke stops the next
   * one rather than only the next page load.
   */
  hasConsent: () => boolean,
): MicRecording {
  let settled = false
  let resolveResult!: (audio: Float32Array) => void
  let rejectResult!: (error: unknown) => void
  const result = new Promise<Float32Array>((resolve, reject) => {
    resolveResult = resolve
    rejectResult = reject
  })

  let chunks: Float32Array[] = []
  let totalSamples = 0
  let sampleRate = 0
  let timer: ReturnType<typeof setTimeout> | null = null
  let release: (() => void) | null = null

  const buildAudio = (): Float32Array => {
    const full = new Float32Array(totalSamples)
    let offset = 0
    for (const chunk of chunks) {
      full.set(chunk, offset)
      offset += chunk.length
    }
    return resampleTo16k(full, sampleRate)
  }

  const settle = (error?: unknown) => {
    if (settled) return
    settled = true
    if (timer !== null) {
      clearTimeout(timer)
      timer = null
    }
    const audio = error ? null : buildAudio()
    release?.()
    release = null
    chunks = []
    totalSamples = 0
    if (error) rejectResult(error)
    else resolveResult(audio ?? new Float32Array(0))
  }

  const start = async () => {
    // Before getUserMedia: the browser's microphone prompt must not appear for a learner who said no.
    if (!hasConsent()) throw new MicRecorderError('consent-required')

    if (typeof window === 'undefined' || !navigator.mediaDevices?.getUserMedia)
      throw new MicRecorderError('unsupported')

    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: 1,
          sampleRate: 48000,
          echoCancellation: true,
          noiseSuppression: true,
        },
      })
    } catch {
      throw new MicRecorderError('permission-denied')
    }

    // The caller may have pressed stop while the permission prompt was open.
    if (settled) {
      for (const track of stream.getTracks()) track.stop()
      return
    }

    const audioCtx = new (
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    )()
    sampleRate = audioCtx.sampleRate

    const source = audioCtx.createMediaStreamSource(stream)
    const analyser = audioCtx.createAnalyser()
    analyser.fftSize = 256
    source.connect(analyser)

    const processor = audioCtx.createScriptProcessor(4096, 1, 1)
    source.connect(processor)
    processor.connect(audioCtx.destination)

    const tracks = stream.getTracks()
    for (const track of tracks) track.addEventListener('ended', () => settle())

    release = () => {
      processor.onaudioprocess = null
      processor.disconnect()
      source.disconnect()
      for (const track of tracks) track.stop()
      void audioCtx.close()
    }

    processor.onaudioprocess = (event) => {
      if (settled) return
      const channel = event.inputBuffer.getChannelData(0)
      chunks.push(new Float32Array(channel))
      totalSamples += channel.length

      if (onAudioLevel) {
        const bins = new Uint8Array(analyser.frequencyBinCount)
        analyser.getByteFrequencyData(bins)
        let sum = 0
        for (const value of bins) sum += value
        onAudioLevel(bins.length === 0 ? 0 : sum / bins.length / 255)
      }
    }

    if (settled) return
    timer = setTimeout(() => settle(), maxDurationMs)
  }

  void start().catch((error) => settle(error))

  return { result, stop: () => settle() }
}

/**
 * Which engine a screen should use, in the documented order: the on-device model when it is
 * loaded, the browser's own recognition, and otherwise the text field.
 */
export function getAvailableSpeechMode(
  options: { whisperReady?: boolean } = {},
): 'whisper' | 'webspeech' | 'text' {
  if (typeof window === 'undefined') return 'text'
  if (options.whisperReady === true) return 'whisper'

  const hasWebSpeech = 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window
  return hasWebSpeech ? 'webspeech' : 'text'
}
