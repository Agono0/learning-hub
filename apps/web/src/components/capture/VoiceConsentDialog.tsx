'use client'

/**
 * The microphone question, for whichever engine is in play (spec 18.71 WHS-002).
 *
 * One dialog, two true sentences: the browser's recogniser may send the voice to the browser's
 * speech service, while the on-device model is a one-time download of whisper-tiny.en at about
 * 43 MB. The model name and the size stay in Latin script in both locales. Answering Not now
 * downloads nothing and opens no microphone.
 */
import React from 'react'
import { Mic } from 'lucide-react'
import { useStoredSetting } from '@/lib/settings-store'
import { consentBodyKey, engineLabelKey, type SpeechEngine } from '@/lib/speech-engine-ui'
import { whisperDownloadFacts } from '@/lib/stt-client'
import { useAppTranslator } from '@/lib/use-app-translator'
import './capture-lane-catalogs'

export interface VoiceConsentDialogProps {
  engine: SpeechEngine
  /** The learner's answer. `granted` lets this press start; `declined` closes and asks again later. */
  onAnswer: (answer: 'granted' | 'declined') => void
}

export function VoiceConsentDialog({ engine, onAnswer }: VoiceConsentDialogProps) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  // The size in the sentence is the size of what would actually be fetched, not a number typed
  // into the copy: whisperDownloadFacts() sums the model's own file listing.
  const facts = whisperDownloadFacts()

  // Inline, not modal: the question renders in the panel that asked it and the rest of the page
  // stays usable, so the modal attribute was a claim about the page that was not true.
  return (
    <div
      role="dialog"
      aria-label={t('capture.dictation.consentTitle')}
      className="space-y-3 rounded-xl border border-neutral-200 bg-white p-4 text-start dark:border-(--hub-border) dark:bg-(--hub-panel)"
    >
      <div className="flex items-center gap-2 text-sm font-medium text-strong">
        <Mic className="h-4 w-4 text-ac-text" />
        <span>{t('capture.dictation.consentTitle')}</span>
      </div>
      <p className="text-xs text-tertiary">{t(engineLabelKey(engine))}</p>
      <p className="text-sm text-tertiary">
        {t(consentBodyKey(engine), {
          model: facts.model,
          sizeMb: Math.round(facts.bytes / 1_000_000),
        })}
      </p>
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className="rounded-md bg-indigo-600 px-3 py-1.5 text-sm text-white"
          onClick={() => onAnswer('granted')}
        >
          {t('capture.dictation.consentAllow')}
        </button>
        <button
          type="button"
          className="rounded-md border border-neutral-300 px-3 py-1.5 text-sm dark:border-(--hub-border)"
          onClick={() => onAnswer('declined')}
        >
          {t('capture.dictation.consentDeny')}
        </button>
      </div>
    </div>
  )
}
