'use client'

/**
 * A dictation session over the browser's speech recognition (spec 18.71 WHS-001, WHS-003).
 *
 * The capture box uses this so a learner can speak a note instead of typing it. The transcript is
 * handed back as text for the field and never saved here: the caller puts it in the box and the
 * learner presses Capture. Every failure reports a reason, and none of them clears the field.
 *
 * The recogniser constructor is injectable so the whole session can be exercised without a browser.
 */
import {
  applyTranscript,
  dictationFailure,
  failureFromErrorCode,
  type DictationFailure,
} from '@learning-hub/core/capture/dictation'

/** The subset of the Web Speech API used here (it is not in TypeScript's DOM lib). */
export interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  onresult: ((event: SpeechResultEventLike) => void) | null
  onerror: ((event: { error?: string }) => void) | null
  onend: (() => void) | null
  start(): void
  stop(): void
  abort(): void
}

export interface SpeechResultEventLike {
  resultIndex: number
  results: ArrayLike<ArrayLike<{ transcript: string }>>
}

export type SpeechRecognitionCtor = new () => SpeechRecognitionLike

/** The standard or WebKit-prefixed recogniser constructor, if the browser has one. */
export function speechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor
    webkitSpeechRecognition?: SpeechRecognitionCtor
  }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export interface DictationHandlers {
  /** The whole capture field after this transcript, for the caller to set. */
  onText: (next: { text: string; inserted: string; removedChars: number }) => void
  /** True while the microphone is open. */
  onListening: (listening: boolean) => void
  onFailure: (failure: DictationFailure) => void
  /** What is in the field right now, so a transcript appends instead of replacing it. */
  currentText: () => string
}

export interface DictationSession {
  readonly supported: boolean
  start(): void
  stop(): void
}

export function createDictation(options: {
  lang: string
  handlers: DictationHandlers
  /**
   * Read at every start, not once: a learner who revoked the microphone must not be able to open
   * it again by pressing the button that was already there.
   */
  hasConsent: () => boolean
  maxChars?: number
  ctor?: SpeechRecognitionCtor | null
}): DictationSession {
  const { handlers } = options
  const ctor = options.ctor === undefined ? speechRecognitionCtor() : options.ctor
  const supported = ctor !== null

  let recognition: SpeechRecognitionLike | null = null
  let listening = false
  /** The field as this session has built it, so a second result chunk does not read stale state. */
  let composed = ''
  let heardAnything = false
  let failed = false
  let stopRequested = false

  const finish = () => {
    listening = false
    handlers.onListening(false)
    if (!heardAnything && !failed) handlers.onFailure(dictationFailure('nothing-heard'))
  }

  const start = () => {
    // The gate is here, before a recogniser exists, so no engine opens the microphone without it.
    if (!options.hasConsent()) {
      handlers.onFailure(dictationFailure('consent-required'))
      return
    }
    if (!ctor) {
      handlers.onFailure(dictationFailure('unsupported'))
      return
    }
    if (listening) return

    composed = handlers.currentText()
    heardAnything = false
    failed = false
    stopRequested = false

    const next = new ctor()
    next.lang = options.lang
    next.continuous = true
    next.interimResults = false

    next.onresult = (event) => {
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i]?.[0]?.transcript ?? ''
        const result = applyTranscript(composed, transcript, options.maxChars)
        if (result.nothingHeard) continue
        heardAnything = true
        composed = result.text
        handlers.onText({
          text: result.text,
          inserted: result.inserted,
          removedChars: result.removedChars,
        })
      }
    }

    next.onerror = (event) => {
      const failure = failureFromErrorCode(event.error ?? '')
      if (failure === null) return
      failed = true
      listening = false
      handlers.onListening(false)
      handlers.onFailure(failure)
    }

    next.onend = () => {
      recognition = null
      finish()
    }

    try {
      next.start()
    } catch {
      failed = true
      handlers.onFailure(dictationFailure('no-service'))
      return
    }

    recognition = next
    listening = true
    handlers.onListening(true)
  }

  const stop = () => {
    if (!recognition || stopRequested) return
    stopRequested = true
    // `stop` delivers the results it already has; the session ends on `onend`.
    recognition.stop()
  }

  return { supported, start, stop }
}
