'use client'

/**
 * Read aloud (spec 18/24 CIT-005, 18/07 RAX-005).
 *
 * Only the device's own voices are used, so nothing leaves the machine and there is no voice service to
 * configure. The text is split once, with each sentence keeping its offsets in the string the voice was
 * given, so the highlight follows the spoken character offset back to the sentence the reader is
 * hearing instead of guessing from the scroll position. Annotations are not read: the voice reads the
 * page, not the reader's marginalia, and the control says so. A device with no voice for the text's
 * language says that out loud rather than sitting in silence.
 *
 * The text comes from the page in front of the reader (`[data-reader-page]`), which the reader screen
 * marks; with no reader open, a passage can be pasted here and read the same way.
 */
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { formatAppNumber } from '@/lib/format'
import { readDeviceStorage, writeDeviceStorage } from '@/lib/device-storage'
import { Button, Panel, SelectField, TextArea } from '@/ui'
import {
  SPEECH_CONTROLS,
  annotationsSpeech,
  speechRate,
  speechText,
  spokenHighlight,
  type SpokenHighlight,
} from '@learning-hub/core/reading/speech'
import {
  SPEED_STEPS,
  clampSpeed,
  languageFor,
  onBackground,
  pause,
  resume,
  setSpeed,
  skipSentence,
  spokenText,
  start,
  voiceAvailable,
  type ReadBlock,
  type TtsState,
} from '@learning-hub/core/reading/tts'
import { useReadingTranslator } from '@/components/reading/reading-locale'
import '../reading-lane-catalogs'

const RATE_KEY = 'reading.studio.rate'

/** The page in front of the reader, one block per paragraph, heading or list item. */
export function pageBlocks(): ReadBlock[] {
  if (typeof document === 'undefined') return []
  const root = document.querySelector('[data-reader-page]')
  if (root === null) return []
  const nodes = [...root.querySelectorAll('p, h1, h2, h3, li')]
  const blocks = nodes
    .map((node) => (node.textContent ?? '').replace(/\s+/g, ' ').trim())
    .filter((text) => text !== '')
  if (blocks.length > 0) return blocks.map((text) => ({ text }))
  const flat = (root.textContent ?? '').trim()
  return flat === '' ? [] : [{ text: flat }]
}

export function ReadAloudPanel({ className }: { className?: string }) {
  const { t } = useReadingTranslator()
  const [blocks, setBlocks] = useState<ReadBlock[]>([])
  const [paste, setPaste] = useState('')
  const [tts, setTts] = useState<TtsState | null>(null)
  const [highlight, setHighlight] = useState<SpokenHighlight | null>(null)
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([])
  const [supported, setSupported] = useState(true)
  const [rate, setRate] = useState(1)
  const [includeAnnotations] = useState(false)
  const [annotationText, setAnnotationText] = useState('')
  const from = useRef(0)

  const source = useMemo<ReadBlock[]>(() => {
    if (blocks.length > 0) return blocks
    return paste.trim() === '' ? [] : [{ text: paste.trim() }]
  }, [blocks, paste])

  const speech = useMemo(
    () =>
      speechText(
        includeAnnotations && annotationText !== ''
          ? [...source, { text: annotationText }]
          : source,
      ),
    [source, includeAnnotations, annotationText],
  )

  useEffect(() => {
    setBlocks(pageBlocks())
    // The reader's own notes on the page, read only when the reader asks for them.
    if (typeof document !== 'undefined') {
      const root = document.querySelector('[data-reader-page]')
      const notes = root === null ? [] : [...root.querySelectorAll('[data-annotation-note]')]
      setAnnotationText(
        annotationsSpeech(
          notes
            .map((node) => ({ quote: node.textContent ?? '' }))
            .filter((row) => row.quote !== ''),
        ),
      )
    }
    const stored = speechRate(readDeviceStorage(RATE_KEY))
    setRate(stored)
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      setSupported(false)
      return
    }
    const load = () => setVoices(window.speechSynthesis.getVoices())
    load()
    window.speechSynthesis.addEventListener('voiceschanged', load)
    return () => window.speechSynthesis.removeEventListener('voiceschanged', load)
  }, [])

  const language = useMemo(() => languageFor(speech.text), [speech.text])
  const hasVoice =
    supported &&
    voiceAvailable(
      language,
      voices.map((voice) => voice.lang),
    )

  const speakFrom = useCallback(
    (offset: number, nextRate: number) => {
      if (!supported || speech.text === '') return
      const body = speech.text.slice(offset)
      const utterance = new SpeechSynthesisUtterance(body)
      utterance.lang = language
      utterance.rate = nextRate
      utterance.onboundary = (event) => {
        const at = spokenHighlight(speech, offset + event.charIndex)
        if (at !== null) setHighlight(at)
      }
      utterance.onend = () => {
        setTts((current) => (current === null ? current : { ...current, status: 'idle' }))
        setHighlight(null)
      }
      window.speechSynthesis.cancel()
      window.speechSynthesis.speak(utterance)
      from.current = offset
    },
    [supported, speech, language],
  )

  const play = () => {
    const next = start(source, { speed: rate })
    setTts(next)
    speakFrom(speech.sentences[0]?.start ?? 0, next.speed)
  }

  const doPause = () => {
    setTts((current) => (current === null ? current : pause(current)))
    window.speechSynthesis.pause()
  }

  const doResume = () => {
    setTts((current) => (current === null ? current : resume(current)))
    window.speechSynthesis.resume()
  }

  const skip = () => {
    if (tts === null) return
    const next = skipSentence(tts)
    setTts(next)
    const sentence = speech.sentences[next.index]
    speakFrom(sentence?.start ?? from.current, next.speed)
  }

  const changeRate = (value: number) => {
    const clamped = clampSpeed(value)
    setRate(clamped)
    writeDeviceStorage(RATE_KEY, String(clamped))
    setTts((current) => (current === null ? current : setSpeed(current, clamped)))
    if (tts !== null && tts.status === 'playing') {
      window.speechSynthesis.cancel()
      speakFrom(from.current, clamped)
    }
  }

  // Leaving the foreground pauses unless the reader turned audio mode on.
  useEffect(() => {
    const onVisibility = () => {
      if (typeof document === 'undefined' || document.visibilityState !== 'hidden') return
      setTts((current) => {
        if (current === null) return current
        const next = onBackground(current)
        if (next.status === 'paused') window.speechSynthesis.pause()
        return next
      })
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window)
        window.speechSynthesis.cancel()
    }
  }, [])

  const status = tts?.status ?? 'idle'
  const controlLabel = (id: string) =>
    t(SPEECH_CONTROLS.find((control) => control.id === id)?.labelKey ?? 'l6.reader.tts.play')

  return (
    <Panel className={className} title={t('l6d.speak.title')} data-testid="read-aloud-panel">
      <p className="text-xs text-tertiary">{t('l6d.speak.note')}</p>

      {!supported ? (
        <p className="text-sm text-status-danger-text" role="alert">
          {t('l6d.speak.unsupported')}
        </p>
      ) : null}
      {supported && !hasVoice ? (
        <p className="text-sm text-status-danger-text" role="alert">
          {t('l6z.speak.noVoice', { lang: language })}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center gap-2">
        <Button
          onClick={play}
          disabled={!supported || source.length === 0}
          aria-label={controlLabel('play')}
        >
          {status === 'playing' ? t('l6d.speak.restart') : controlLabel('play')}
        </Button>
        <Button variant="ghost" onClick={doPause} disabled={status !== 'playing'}>
          {t('l6d.speak.pause')}
        </Button>
        <Button variant="ghost" onClick={doResume} disabled={status !== 'paused'}>
          {t('l6d.speak.resume')}
        </Button>
        <Button variant="ghost" onClick={skip} disabled={tts === null}>
          {t('l6d.speak.skip')}
        </Button>
        <Button
          variant="ghost"
          onClick={() => {
            window.speechSynthesis.cancel()
            setTts((current) => (current === null ? current : { ...current, status: 'idle' }))
            setHighlight(null)
          }}
          disabled={tts === null}
        >
          {t('l6d.speak.stop')}
        </Button>
      </div>

      <SelectField
        label={controlLabel('speed')}
        value={String(rate)}
        onChange={(event) => changeRate(Number(event.target.value))}
        className="w-32"
      >
        {SPEED_STEPS.map((step) => (
          <option key={step} value={step}>
            {formatAppNumber(step)}×
          </option>
        ))}
      </SelectField>

      <p className="text-xs text-tertiary">
        {controlLabel('voice')}: {language}
        {hasVoice ? '' : ` — ${t('l6z.speak.noVoice', { lang: language })}`}
      </p>
      <p className="text-xs text-tertiary">{t('l6d.speak.annotationsSkipped')}</p>

      {source.length === 0 ? (
        <>
          <p className="text-xs text-tertiary">{t('l6d.speak.noPage')}</p>
          <TextArea
            label={t('l6d.speak.paste')}
            value={paste}
            onChange={(event) => setPaste(event.target.value)}
            rows={4}
          />
        </>
      ) : null}

      {speech.text !== '' ? (
        <div className="space-y-1" data-testid="read-aloud-text">
          <p className="text-xs text-tertiary">
            {t('l6d.speak.sentences', { n: speech.sentences.length ?? 0 })}
          </p>
          <p className="max-h-40 overflow-y-auto text-sm" dir="auto">
            {highlight === null ? (
              spokenText(source, { includeAnnotations }).slice(0, 600)
            ) : (
              <>
                {speech.text.slice(
                  0,
                  highlight.sentence === 0 ? 0 : (speech.sentences[highlight.sentence]?.start ?? 0),
                )}
                <mark>{highlight.text}</mark>
                {speech.text.slice(
                  speech.sentences[highlight.sentence]?.end ?? 0,
                  (speech.sentences[highlight.sentence]?.end ?? 0) + 400,
                )}
              </>
            )}
          </p>
        </div>
      ) : null}
    </Panel>
  )
}
