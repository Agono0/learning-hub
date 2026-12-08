'use client'

import React, { useCallback, useEffect, useRef, useState } from 'react'
import { Car, Headphones, Mic, MicOff, Play, SkipForward, Square } from 'lucide-react'
import { IconButton } from '@/ui'
import { hapticLight, hapticWarning } from '../platform/haptics'
import { cx } from '../ui/cx'
import { dictationLang } from '@learning-hub/core/capture/dictation'
import { parseSpeechCommand } from '@/lib/speech-command'
import { useStoredSetting, writeStoredSetting } from '@/lib/settings-store'
import { audioLevelFor } from '@/lib/audio-engine'
import { detectSpeechLang, spokenMatchPercent } from '@/lib/speech-text'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'
import { shouldSpeak } from '@/lib/card-audio-policy'

interface SpeechRecognitionResultItem {
  transcript: string
}
interface SpeechRecognitionResultList {
  readonly length: number
  [index: number]: {
    0: SpeechRecognitionResultItem
  }
}
interface SpeechRecognitionEventLike {
  resultIndex: number
  results: SpeechRecognitionResultList
}
interface SpeechRecognitionInstanceLike {
  continuous: boolean
  interimResults: boolean
  lang: string
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}

export interface CommuteCard {
  id: number
  front: string
  back: string
  deckName?: string
  difficulty?: number
}

export interface AudioCommuteStudioProps {
  cards?: CommuteCard[]
  onGradeCard?: (cardId: number, grade: 1 | 2 | 3 | 4) => void
  onSessionFinish?: () => void
  /** Fires when a card becomes the one on screen, so the page can time the grade it carries. */
  onCardShown?: (cardId: number) => void
  /** Play state, so the page's earbud media keys work in this view too. */
  onPlayingChange?: (playing: boolean) => void
  /**
   * Hands the page this studio's own grade handler. The page's media-key handler grades through it,
   * because this studio owns its card order and the page's index does not follow it.
   */
  registerGrade?: (grade: (value: 1 | 2 | 3 | 4) => void) => void
  className?: string
}

export function AudioCommuteStudio({
  cards = [],
  onGradeCard,
  onSessionFinish,
  onCardShown,
  onPlayingChange,
  registerGrade,
  className,
}: AudioCommuteStudioProps) {
  const { t } = useAppTranslator()
  // The reader's own setting decides what the studio speaks by itself (#3871). It was stored and
  // never read, so the control changed nothing.
  const cardAudio = useStoredSetting('audio.autoplay-cards')
  const locale = useStoredSetting<string>('language.locale')
  const [currentIndex, setCurrentIndex] = useState(0)
  const [isRevealed, setIsRevealed] = useState(false)
  const [isPlaying, setIsPlaying] = useState(false)
  // The speed buttons and settings > audio and playback are one choice, not two: the local state
  // this used to hold reset to 1.0 on every mount and the setting it duplicated was read by nobody.
  const speechRate = useStoredSetting<number>('audio.playback-speed')
  const [isListening, setIsListening] = useState(false)
  const [transcript, setTranscript] = useState('')
  const [spokenMatchPct, setSpokenMatchPct] = useState<number | null>(null)
  const [gradedCardsCount, setGradedCardsCount] = useState(0)

  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null)
  const synthRef = useRef<SpeechSynthesis | null>(null)
  const nextCueTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const currentCard = cards[currentIndex]

  // The page needs the card on screen (latency, media keys) and the play state, and it needs a way
  // to grade through this component: the studio owns its own order and can skip.
  useEffect(() => {
    if (currentCard) onCardShown?.(currentCard.id)
  }, [currentCard, onCardShown])
  useEffect(() => {
    onPlayingChange?.(isPlaying)
  }, [isPlaying, onPlayingChange])

  // Initialize Speech Synthesis
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      synthRef.current = window.speechSynthesis
    }
  }, [])

  // Text-to-speech speak function
  const speakText = useCallback(
    (text: string, onEnd?: () => void) => {
      if (!synthRef.current) return
      synthRef.current.cancel()

      const cleanText = text.replace(/<[^>]*>/g, '').replace(/\{\{c\d+::(.*?)\}\}/g, '$1')
      const utterance = new SpeechSynthesisUtterance(cleanText)
      utterance.rate = speechRate
      utterance.pitch = 1.0
      utterance.lang = detectSpeechLang(cleanText)
      // A card's audio level, not the general speech level: this surface is the card player, so
      // the row that names card audio is the one that moves it, and the safety ceiling still caps it.
      utterance.volume = audioLevelFor('vlm.card-audio-volume')

      if (onEnd) utterance.onend = onEnd
      synthRef.current.speak(utterance)
    },
    [speechRate],
  )

  // A card that becomes the one on screen while no session is running reads itself aloud, which is
  // what `audio.autoplay-cards` has always promised (#3871). Opening the studio, or advancing with
  // the session stopped, used to be silent whatever the setting said. While a session runs the play
  // and next-card paths speak, and this stays out of their way (requirement 3); the id of the last
  // card whose front was spoken is remembered so neither path speaks the same card twice.
  const spokenFrontRef = useRef<number | null>(null)
  // True while a play session is running. Speech completion restarts the mic only when this is
  // set, so a pause or a finished session does not bring listening back on its own (#3871).
  const playingRef = useRef(false)
  // True between speakText and the end of the utterance that will restart the mic. The early return
  // below has to tell "a card is being read right now" from "nothing is being read", because only
  // the first one may leave the mic closed.
  const speechPendingRef = useRef(false)
  // The mic controls are defined below this component's speech helper, so the helper calls them
  // through this ref instead of closing over bindings that are not initialised yet.
  const listeningApi = useRef<{ start: () => void; stop: () => void }>({
    start: () => {},
    stop: () => {},
  })
  const speakFrontOnce = useCallback(
    (card: CommuteCard) => {
      // Already spoken in this session: if that utterance is still running it restarts listening on
      // its own end, so starting here as well would double-start the recogniser. If nothing is being
      // spoken - it already ended, or this card's front is never read - the mic starts here.
      if (spokenFrontRef.current === card.id) {
        if (playingRef.current && !speechPendingRef.current) listeningApi.current.start()
        return
      }
      spokenFrontRef.current = card.id
      // The mic must not be live while the card is read out: the recogniser hears the card and grades
      // it as the learner's answer (#3871). Listening restarts when the last utterance of this card
      // ends - the back's when `both` is on - and only while the session is still playing.
      const restart = () => {
        speechPendingRef.current = false
        if (playingRef.current) listeningApi.current.start()
      }
      if (!shouldSpeak('front', cardAudio)) {
        restart()
        return
      }
      listeningApi.current.stop()
      speechPendingRef.current = true
      // With `both`, the back follows the front and the card is revealed at the moment it is heard
      // (requirement 2), so what is on screen matches what is being read out.
      speakText(
        card.front,
        shouldSpeak('back', cardAudio)
          ? () => {
              setIsRevealed(true)
              speakText(card.back, restart)
            }
          : restart,
      )
    },
    [cardAudio, speakText],
  )

  useEffect(() => {
    if (!currentCard || isPlaying) return
    speakFrontOnce(currentCard)
  }, [currentCard, isPlaying, speakFrontOnce])

  // Web Speech API Voice Recognition for Hands-Free Answering & Commands
  const startListening = useCallback(() => {
    if (typeof window === 'undefined') return
    const win = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionInstanceLike
      webkitSpeechRecognition?: new () => SpeechRecognitionInstanceLike
    }
    const SpeechRecognition = win.SpeechRecognition || win.webkitSpeechRecognition

    if (!SpeechRecognition) return

    try {
      const recognition = new SpeechRecognition()
      recognition.continuous = true
      recognition.interimResults = true
      // Hands-free answering is spoken in the interface language, so the recogniser follows it
      // (dictationLang), not a pinned 'en-US' that heard Arabic as English.
      recognition.lang = dictationLang(
        locale,
        typeof navigator === 'undefined' ? 'en' : navigator.language,
      )

      recognition.onresult = (event: SpeechRecognitionEventLike) => {
        let currentText = ''
        for (let i = event.resultIndex; i < event.results.length; i++) {
          currentText += event.results[i][0].transcript
        }
        setTranscript(currentText.trim())

        // Voice Command Recognition: whole words at the start only, so a spoken answer
        // that contains "good" or "show" grades nothing (MTC-405).
        switch (parseSpeechCommand(currentText)) {
          case 'reveal':
            handleReveal()
            break
          case 'grade_easy':
            handleGrade(4)
            break
          case 'grade_good':
            handleGrade(3)
            break
          case 'grade_hard':
            handleGrade(2)
            break
          case 'grade_again':
            handleGrade(1)
            break
          case 'skip':
            handleNextCard()
            break
          default:
            break
        }
      }

      recognition.onerror = () => {
        setIsListening(false)
      }

      recognition.onend = () => {
        if (isListening) {
          try {
            recognition.start()
          } catch {
            // Ignored
          }
        }
      }

      recognition.start()
      recognitionRef.current = recognition
      setIsListening(true)
      void hapticLight()
    } catch {
      setIsListening(false)
    }
  }, [isListening, locale])

  const stopListening = useCallback(() => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop()
      } catch {
        // Ignored
      }
      recognitionRef.current = null
    }
    setIsListening(false)
  }, [])
  listeningApi.current = { start: startListening, stop: stopListening }

  const handleReveal = () => {
    setIsRevealed(true)
    void hapticLight()
    if (currentCard) {
      if (shouldSpeak('back', cardAudio)) speakText(currentCard.back)

      // Calculate approximate similarity between spoken answer and target back
      if (transcript) {
        const matchScore = spokenMatchPercent(currentCard.back, transcript) ?? 75
        setSpokenMatchPct(matchScore)
      }
    }
  }

  const handleGrade = (grade: 1 | 2 | 3 | 4) => {
    if (!currentCard) return
    if (grade >= 3) {
      void hapticLight()
    } else {
      void hapticWarning()
    }
    onGradeCard?.(currentCard.id, grade)
    setGradedCardsCount((c) => c + 1)
    handleNextCard()
  }

  // The page's earbud media keys grade through this component while the studio is the active view:
  // this component owns the card order, so its handler is the only one that knows which card is up.
  // No dependency list on purpose - the ref is reassigned on every render so it can never be stale.
  useEffect(() => {
    registerGrade?.(handleGrade)
  })

  const handleNextCard = () => {
    if (synthRef.current) synthRef.current.cancel()
    setIsRevealed(false)
    setTranscript('')
    setSpokenMatchPct(null)

    if (currentIndex + 1 < cards.length) {
      setCurrentIndex((i) => i + 1)
      const nextCard = cards[currentIndex + 1]
      if (nextCard && isPlaying && shouldSpeak('front', cardAudio)) {
        if (nextCueTimer.current) clearTimeout(nextCueTimer.current)
        nextCueTimer.current = setTimeout(() => speakFrontOnce(nextCard), 300)
      }
    } else {
      setIsPlaying(false)
      playingRef.current = false
      stopListening()
      onSessionFinish?.()
    }
  }

  const togglePlaySession = () => {
    if (isPlaying) {
      setIsPlaying(false)
      playingRef.current = false
      speechPendingRef.current = false
      if (nextCueTimer.current) clearTimeout(nextCueTimer.current)
      if (synthRef.current) synthRef.current.cancel()
      stopListening()
    } else {
      setIsPlaying(true)
      playingRef.current = true
      if (currentCard) speakFrontOnce(currentCard)
      else startListening()
    }
  }

  // Play ambient audio loop (pink noise or café sound)
  useEffect(() => {
    // Shared audio context handles ambient loops smoothly
    return () => {
      playingRef.current = false
      if (nextCueTimer.current) clearTimeout(nextCueTimer.current)
      if (synthRef.current) synthRef.current.cancel()
      stopListening()
    }
  }, [stopListening])

  if (!currentCard) {
    return (
      <div
        className={cx(
          'flex flex-col items-center justify-center rounded-3xl border border-neutral-200 bg-white p-12 text-center text-neutral-900 dark:border-white/10 dark:bg-slate-950 dark:text-white',
          className,
        )}
      >
        <Headphones className="h-12 w-12 text-indigo-400 mb-4 animate-bounce" />
        <h3 className="text-base font-bold">{t('s4n.commute.done')}</h3>
        <p className="text-xs text-neutral-600 dark:text-white/60 mt-1 max-w-sm">
          {t('s4n.commute.doneBody', { n: gradedCardsCount })}
        </p>
      </div>
    )
  }

  return (
    <MotionSurface
      id="studio.audio-commute"
      className={cx(
        'relative flex flex-col justify-between overflow-hidden rounded-3xl border border-neutral-200 bg-white p-6 text-neutral-900 shadow-xl dark:border-white/10 dark:bg-slate-950 dark:text-white dark:shadow-2xl backdrop-blur-2xl min-h-[580px]',
        className,
      )}
    >
      {/* Top Bar: Progress & Audio Rate */}
      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 border-b border-neutral-200 dark:border-white/10 pb-4">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-500/10 border border-indigo-500/30 text-indigo-700 dark:bg-indigo-500/20 dark:border-indigo-500/40 dark:text-indigo-400">
            <Car className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold tracking-tight flex items-center gap-2">
              {t('s4n.commute.studio')}
              <span className="rounded-full bg-emerald-500/10 border border-emerald-500/30 px-2 py-0.5 text-10 font-semibold text-status-success-text">
                {t('s4n.commute.engine')}
              </span>
            </h2>
            <p className="text-xs text-neutral-600 dark:text-white/60">{t('s4n.commute.speak')}</p>
          </div>
        </div>

        {/* Speed & Microphone Toggles */}
        <div className="flex items-center gap-2">
          {/* Rate Selector */}
          <div className="panel-inset flex items-center p-0.5 text-xs">
            {[0.85, 1.0, 1.25, 1.5].map((rate) => (
              <button
                key={rate}
                type="button"
                onClick={() => writeStoredSetting('audio.playback-speed', rate)}
                className={cx(
                  'rounded-lg px-2.5 py-1 text-11 font-semibold transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter]',
                  speechRate === rate
                    ? 'bg-ac-fill text-white'
                    : 'text-neutral-600 hover:text-neutral-900 dark:text-white/50 dark:hover:text-white',
                )}
              >
                {rate}x
              </button>
            ))}
          </div>

          {/* Voice Command Mic Indicator */}
          <IconButton
            label={isListening ? t('s4n.commute.micOn') : t('s4n.commute.micOff')}
            onClick={isListening ? stopListening : startListening}
            className={cx(
              'rounded-xl border',
              isListening
                ? 'bg-rose-500/20 border-rose-500 text-danger-text animate-pulse'
                : 'bg-neutral-100 border-neutral-200 text-neutral-600 hover:text-neutral-900 dark:bg-white/5 dark:border-white/10 dark:text-white/60 dark:hover:text-white',
            )}
          >
            {isListening ? <Mic className="h-4 w-4" /> : <MicOff className="h-4 w-4" />}
          </IconButton>
        </div>
      </div>

      {/* Main Flashcard Prompt Area */}
      <div className="relative z-10 my-auto flex flex-col items-center justify-center py-6 text-center">
        {/* Card Metadata */}
        <div className="flex items-center gap-2 mb-4">
          <span className="rounded-full bg-indigo-500/10 border border-indigo-500/30 px-2.5 py-0.5 text-11 font-semibold text-indigo-700 dark:text-indigo-400">
            {currentCard.deckName || t('s4l.audio-commute.deckFallback')}
          </span>
          <span className="text-xs text-neutral-600 dark:text-white/60">
            {t('s4l.audio-commute.cardOf', { index: currentIndex + 1, total: cards.length })}
          </span>
        </div>

        {/* Card Front Question */}
        <div className="rounded-2xl border border-neutral-200 bg-neutral-50 dark:border-white/10 dark:bg-slate-900/90 p-8 shadow-xl max-w-xl w-full">
          <p className="text-xs uppercase font-semibold text-neutral-600 dark:text-white/50 tracking-wider mb-2">
            {t('s4n.commute.front')}
          </p>
          <h3 className="text-xl sm:text-2xl font-bold text-neutral-900 dark:text-white leading-relaxed">
            {currentCard.front}
          </h3>

          {/* Spoken Answer Recognition Transcript */}
          {transcript && (
            <div className="mt-4 rounded-xl border border-indigo-500/20 bg-indigo-50 dark:bg-indigo-950/40 p-3 text-start">
              <span className="text-10 uppercase font-bold text-indigo-700 dark:text-indigo-400 tracking-wider block mb-1">
                {t('s4n.commute.heard')}
              </span>
              <p className="text-xs text-neutral-700 dark:text-slate-200 italic">
                &ldquo;{transcript}&rdquo;
              </p>
            </div>
          )}

          {/* Revealed Back Answer */}
          {isRevealed && (
            <div className="mt-6 border-t border-neutral-200 dark:border-white/10 pt-6 animate-fade-in">
              <div className="flex items-center justify-between mb-2">
                <span className="text-xs uppercase font-semibold text-status-success-text tracking-wider">
                  {t('s4n.commute.back')}
                </span>
                {spokenMatchPct !== null && (
                  <span className="rounded-md bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 text-10 font-semibold text-status-success-text">
                    {spokenMatchPct}% Spoken Recall Match
                  </span>
                )}
              </div>
              <p className="text-lg font-semibold text-status-success-text leading-relaxed">
                {currentCard.back}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Spoken Grading & Hands-Free Action Dock */}
      <div className="relative z-10 mt-4 border-t border-neutral-200 dark:border-white/10 pt-4">
        {isRevealed ? (
          <div className="grid grid-cols-4 gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => handleGrade(1)}
              className="flex flex-col items-center justify-center rounded-2xl border border-rose-500/30 bg-rose-500/10 py-3 text-xs font-bold text-danger-text hover:bg-rose-500/20 active:scale-95 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter]"
            >
              <span className="text-base font-black">{t('s4n.commute.again')}</span>
              <span className="text-10 opacity-75 mt-0.5">&quot;Again&quot;</span>
            </button>
            <button
              type="button"
              onClick={() => handleGrade(2)}
              className="flex flex-col items-center justify-center rounded-2xl border border-amber-500/30 bg-amber-500/10 py-3 text-xs font-bold text-status-warning-text hover:bg-amber-500/20 active:scale-95 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter]"
            >
              <span className="text-base font-black">{t('s4n.commute.hard')}</span>
              <span className="text-10 opacity-75 mt-0.5">&quot;Hard&quot;</span>
            </button>
            <button
              type="button"
              onClick={() => handleGrade(3)}
              className="flex flex-col items-center justify-center rounded-2xl border border-sky-500/30 bg-sky-500/10 py-3 text-xs font-bold text-status-info-text hover:bg-sky-500/20 active:scale-95 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter]"
            >
              <span className="text-base font-black">{t('s4n.commute.good')}</span>
              <span className="text-10 opacity-75 mt-0.5">&quot;Good&quot;</span>
            </button>
            <button
              type="button"
              onClick={() => handleGrade(4)}
              className="flex flex-col items-center justify-center rounded-2xl border border-emerald-500/30 bg-emerald-500/10 py-3 text-xs font-bold text-status-success-text hover:bg-emerald-500/20 active:scale-95 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter]"
            >
              <span className="text-base font-black">{t('s4n.commute.easy')}</span>
              <span className="text-10 opacity-75 mt-0.5">&quot;Easy&quot;</span>
            </button>
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
            <button
              type="button"
              onClick={handleReveal}
              className="w-full sm:w-auto flex-1 flex items-center justify-center gap-2 rounded-2xl bg-ac-fill px-6 py-4 text-sm font-bold text-white shadow-lg shadow-indigo-600/30 hover:bg-ac-fill-hover active:scale-95 transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter]"
            >
              <span>{t('s4n.commute.reveal')}</span>
            </button>

            <button
              type="button"
              onClick={handleNextCard}
              className="flex items-center gap-1.5 rounded-xl border border-neutral-200 bg-neutral-100 dark:border-white/10 dark:bg-white/5 px-4 py-3 text-xs font-semibold text-secondary hover:bg-neutral-200 hover:text-neutral-900 dark:hover:bg-white/10 dark:hover:text-white transition-[color,background-color,border-color,outline-color,text-decoration-color,fill,stroke,opacity,box-shadow,transform,filter,backdrop-filter] active:scale-95"
            >
              <SkipForward className="h-4 w-4" />
              <span>{t('s4n.commute.skip')}</span>
            </button>
          </div>
        )}

        {/* Bottom Status bar */}
        <div className="mt-4 flex items-center justify-between text-xs text-neutral-600 dark:text-white/60">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={togglePlaySession}
              className="flex items-center gap-1.5 text-indigo-700 hover:text-indigo-600 dark:text-indigo-400 dark:hover:text-indigo-300 font-semibold"
            >
              {isPlaying ? (
                <Square className="h-3.5 w-3.5 fill-current" />
              ) : (
                <Play className="h-3.5 w-3.5 fill-current" />
              )}
              <span>{isPlaying ? t('s4n.commute.pause') : t('s4n.commute.playSession')}</span>
            </button>
          </div>
          <span>
            {t('s4n.commute.graded')}{' '}
            <strong className="text-neutral-900 dark:text-white">{gradedCardsCount}</strong>{' '}
            {t('s4n.commute.cards')}
          </span>
        </div>
      </div>
    </MotionSurface>
  )
}
