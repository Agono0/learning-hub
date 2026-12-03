'use client'

/**
 * The Dictate entry point, for every surface where capture happens (spec 18.71 WHS-003).
 *
 * One component so a second capture box cannot get a weaker version of the gate: the stored
 * answer is read at each press, the question is shown before any recogniser exists, and every
 * refusal becomes a sentence with something to do next. The transcript lands in the caller's
 * text and is never submitted by this component.
 */
import React, { useCallback, useMemo, useRef, useState } from 'react'
import { Mic, Square } from 'lucide-react'
import { createTranslator } from '@learning-hub/core'
import { DICTATION_MAX_CHARS, dictationLang } from '@learning-hub/core/capture/dictation'
import { createDictation, type DictationSession } from '@/lib/dictation'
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

const CONSENT_SETTING = 'voice.speech-consent'

function browserSpeechAvailable(): boolean {
  if (typeof window === 'undefined') return false
  return 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window
}

export interface DictateButtonProps {
  /** The current text of the field this button dictates into. */
  value: string
  /** Receives the text with the transcript appended; never called with the field cleared. */
  onChange: (next: string) => void
}

export function DictateButton({ value, onChange }: DictateButtonProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useMemo(() => createTranslator(locale), [locale])
  const storedConsent = useStoredSetting<string>(CONSENT_SETTING)
  const engine = pickEngine({
    whisperReady: false,
    browserSpeechAvailable: browserSpeechAvailable(),
  })

  const [listening, setListening] = useState(false)
  const [asking, setAsking] = useState(false)
  const [refusal, setRefusal] = useState<SpeechRefusal | null>(null)
  const sessionRef = useRef<DictationSession | null>(null)
  const valueRef = useRef(value)
  valueRef.current = value

  const start = useCallback(() => {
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

  const press = useCallback(() => {
    if (listening) {
      sessionRef.current?.stop()
      setListening(false)
      return
    }
    if (parseConsent(readStoredSetting<string>(CONSENT_SETTING)) !== 'granted') {
      setAsking(true)
      return
    }
    start()
  }, [listening, start])

  const answer = useCallback(
    (reply: 'granted' | 'declined') => {
      setAsking(false)
      if (reply === 'declined') {
        // The no is remembered too: the settings row shows Off rather than Not answered.
        writeStoredSetting(CONSENT_SETTING, 'declined')
        setRefusal('consent-required')
        return
      }
      // The dialog's yes is written before the start, because the start reads the store.
      writeStoredSetting(CONSENT_SETTING, 'granted')
      start()
    },
    [start],
  )

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          aria-pressed={listening}
          className="inline-flex items-center gap-1.5 rounded-md border border-neutral-300 px-3 py-1.5 text-sm dark:border-(--hub-border)"
          onClick={press}
        >
          {listening ? <Square className="h-3.5 w-3.5" /> : <Mic className="h-3.5 w-3.5" />}
          {listening ? t('capture.dictation.consentRevoke') : t('capture.dictation.start')}
        </button>
        <span className="text-xs text-tertiary">{t(engineLabelKey(engine))}</span>
      </div>
      {asking && <VoiceConsentDialog engine={engine} onAnswer={answer} />}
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
