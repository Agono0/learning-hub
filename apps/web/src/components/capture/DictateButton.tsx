'use client'

/**
 * The Dictate entry point, for every surface where capture happens (spec 18.71 WHS-003).
 *
 * One component so a second capture box cannot get a weaker version of the gate: the stored
 * answer is read at each press, the question is shown before any recogniser exists, and every
 * refusal becomes a sentence with something to do next. The transcript lands in the caller's
 * text and is never submitted by this component.
 *
 * Two engines, two real paths: the browser's own recogniser when it exists, and the on-device
 * model when it does not - downloaded only after the learner allowed it, recorded through the
 * consent-gated recorder, and transcribed with the language named so an English-only model
 * refuses Arabic instead of guessing.
 */
import React, { useCallback, useRef, useState } from 'react'
import { Mic, Square } from 'lucide-react'
import {
  applyTranscript,
  DICTATION_MAX_CHARS,
  dictationLang,
} from '@learning-hub/core/capture/dictation'
import { createDictation, type DictationSession } from '@/lib/dictation'
import {
  getWhisperEngine,
  recordMicAudio,
  type MicRecording,
  type SttEngine,
} from '@/lib/stt-client'
import { readStoredSetting, useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import {
  consentBodyKey,
  engineLabelKey,
  parseConsent,
  pickEngine,
  refusalFromDictation,
  refusalMessageKey,
  type SpeechRefusal,
} from '@/lib/speech-engine-ui'
import { VoiceConsentDialog } from './VoiceConsentDialog'
import { formatAppPercent } from '@/lib/format'
import { useAppTranslator } from '@/lib/use-app-translator'
import './capture-lane-catalogs'

const CONSENT_SETTING = 'voice.speech-consent'
/** A dictated capture is a thought, not a lecture; the model gets half a minute at most. */
const WHISPER_MAX_MS = 30_000

function browserSpeechAvailable(): boolean {
  if (typeof window === 'undefined') return false
  const w = window as unknown as {
    SpeechRecognition?: unknown
    webkitSpeechRecognition?: unknown
  }
  // `typeof … === 'function'`, not `in`: a test or a polyfill can leave the key defined and empty.
  return (
    typeof w.SpeechRecognition === 'function' || typeof w.webkitSpeechRecognition === 'function'
  )
}

function micRefusal(error: unknown): SpeechRefusal {
  const reason = (error as { reason?: string })?.reason
  if (reason === 'consent-required') return 'consent-required'
  if (reason === 'permission-denied') return 'permission-denied'
  if (reason === 'unsupported') return 'no-microphone'
  return 'nothing-heard'
}

export interface DictateButtonProps {
  /** The current text of the field this button dictates into. */
  value: string
  /** Receives the text with the transcript appended; never called with the field cleared. */
  onChange: (next: string) => void
}

export function DictateButton({ value, onChange }: DictateButtonProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const storedConsent = useStoredSetting<string>(CONSENT_SETTING)

  const [whisperReady, setWhisperReady] = useState(false)
  const [downloading, setDownloading] = useState<number | null>(null)
  // A load that failed on this device. It is what separates "not downloaded yet" - still the
  // download, still offered - from "cannot be downloaded here", which is the one case with no
  // engine left.
  const [whisperUnavailable, setWhisperUnavailable] = useState(false)
  const engine = pickEngine({
    whisperReady,
    browserSpeechAvailable: browserSpeechAvailable(),
    whisperUnavailable,
    downloadInFlight: downloading !== null,
  })

  const [listening, setListening] = useState(false)
  const [asking, setAsking] = useState(false)
  const [refusal, setRefusal] = useState<SpeechRefusal | null>(null)
  const sessionRef = useRef<DictationSession | null>(null)
  const recordingRef = useRef<MicRecording | null>(null)
  const engineRef = useRef<SttEngine | null>(null)
  const valueRef = useRef(value)
  valueRef.current = value

  const append = useCallback(
    (transcript: string) => {
      const applied = applyTranscript(valueRef.current, transcript, DICTATION_MAX_CHARS)
      if (applied.nothingHeard) {
        setRefusal('nothing-heard')
        return
      }
      valueRef.current = applied.text
      onChange(applied.text)
    },
    [onChange],
  )

  const startBrowser = useCallback(() => {
    const session = createDictation({
      lang: dictationLang(locale, typeof navigator === 'undefined' ? 'en' : navigator.language),
      // Read at every start, so a revoke anywhere stops the very next press.
      hasConsent: () => readStoredSetting<string>(CONSENT_SETTING) === 'granted',
      maxChars: DICTATION_MAX_CHARS,
      handlers: {
        currentText: () => valueRef.current,
        onText: ({ text }) => {
          valueRef.current = text
          onChange(text)
        },
        onListening: (next) => setListening(next),
        onFailure: (failure) => {
          setRefusal(refusalFromDictation(failure.reason))
          setListening(false)
        },
      },
    })
    sessionRef.current = session
    setRefusal(null)
    session.start()
  }, [locale, onChange])

  /** Download (once, with consent), record, transcribe. Nothing is fetched before the yes. */
  const startWhisper = useCallback(async () => {
    const consent = () => readStoredSetting<string>(CONSENT_SETTING) === 'granted'
    setRefusal(null)

    if (!engineRef.current?.ready) {
      let loaded: SttEngine
      try {
        loaded = await getWhisperEngine({
          consent: consent(),
          onProgress: (info) => setDownloading(info.progress ?? null),
        })
      } catch {
        setDownloading(null)
        setWhisperUnavailable(true)
        setRefusal('engine-not-ready')
        return
      }
      setDownloading(null)
      if (!loaded.ready) {
        // A missing yes is not a failure: the download is still on offer next time.
        if (loaded.unavailableReason !== 'consent-required') setWhisperUnavailable(true)
        setRefusal(
          loaded.unavailableReason === 'consent-required' ? 'consent-required' : 'engine-not-ready',
        )
        return
      }
      engineRef.current = loaded
      setWhisperReady(true)
    }

    const recording = recordMicAudio(WHISPER_MAX_MS, undefined, consent)
    recordingRef.current = recording
    setListening(true)

    let audio: Float32Array
    try {
      audio = await recording.result
    } catch (error) {
      setListening(false)
      setRefusal(micRefusal(error))
      return
    }
    setListening(false)

    const result = await engineRef.current!.transcribe(audio, { lang: locale })
    if (!result.ok) {
      setRefusal(result.reason)
      return
    }
    append(result.text)
  }, [append, locale])

  const press = useCallback(() => {
    if (listening) {
      sessionRef.current?.stop()
      recordingRef.current?.stop()
      return
    }
    if (parseConsent(readStoredSetting<string>(CONSENT_SETTING)) !== 'granted') {
      setAsking(true)
      return
    }
    if (engine === 'whisper') void startWhisper()
    else if (engine === 'webspeech') startBrowser()
    else setRefusal('unsupported')
  }, [engine, listening, startBrowser, startWhisper])

  const answer = useCallback(
    (reply: 'granted' | 'declined') => {
      setAsking(false)
      if (reply === 'declined') {
        // The no is remembered too: the settings row shows Off rather than Not answered.
        writeStoredSetting(CONSENT_SETTING, 'declined')
        setRefusal('consent-required')
        return
      }
      writeStoredSetting(CONSENT_SETTING, 'granted')
      if (engine === 'whisper') void startWhisper()
      else if (engine === 'webspeech') startBrowser()
    },
    [engine, startBrowser, startWhisper],
  )

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-pressed={listening}
          // Disabled, not hidden: a control that vanishes tells the person nothing about why,
          // and "this device cannot" has to be readable from "this app is broken".
          disabled={engine === 'none'}
          className="inline-flex items-center gap-1.5 rounded-md border border-neutral-300 px-3 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-50 dark:border-(--hub-border)"
          onClick={press}
        >
          {listening ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
          {listening ? t('capture.dictation.consentRevoke') : t('capture.dictation.start')}
        </button>
        <span className="text-xs text-tertiary">{t(engineLabelKey(engine))}</span>
      </div>
      {asking && <VoiceConsentDialog engine={engine} onAnswer={answer} />}
      {downloading !== null && (
        <p className="text-xs text-tertiary">
          {/* A percentage is the formatter's job, not the template's (#6951): the sign follows the
              reader's numerals setting and stays in one isolated run with its digits. */}
          {t('capture.speech.downloading', { percent: formatAppPercent(downloading) })}
        </p>
      )}
      {!asking && parseConsent(storedConsent) === 'declined' && (
        <p className="text-xs text-tertiary">{t(consentBodyKey(engine))}</p>
      )}
      {refusal && (
        <p role="status" className="text-xs text-warning">
          {t(refusalMessageKey(refusal))}
        </p>
      )}
    </div>
  )
}
