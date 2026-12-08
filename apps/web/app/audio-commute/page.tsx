'use client'

import React from 'react'

/**
 * Hands-Free Auditory Spaced Repetition (Commute & Walking Engine).
 *
 * - Each card's silent recall pause comes from its FSRS stability (server-side).
 * - Optional procedural binaural beats (Web Audio; frequencies from core).
 * - Grades: on-screen buttons, or earbud media keys via the Media Session API
 *   (next track = Good, previous track = Again) where the browser supports it.
 * - Grades are sent once at the end and go through the single grading path.
 * - No raw fetch: uses apiGet/apiSend from @/lib/transport.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { CheckCircle2, Headphones, Mic, Pause, Play, RotateCcw, Volume2 } from 'lucide-react'
import { getBinauralFrequencies, type BinauralMode } from '@learning-hub/core/circadian'
import { apiGet, apiSend } from '@/lib/transport'
import {
  newRequestId,
  partialRoundBody,
  unsavedInputs,
  type PartialRoundBody,
} from '@/lib/commute-round'
import { AudioCommuteStudio } from '@/components/AudioCommuteStudio'
import { Button, Callout, EmptyState, PageHeader, Panel, SelectField, Skeleton } from '@/ui'
import { AudioDigestCard } from '@/components/AudioDigestCard'
import { staggerDelay } from '@/lib/motion'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { ChipPicker } from '@/components/ui/chip-picker'
import { reportWriteFailure } from '@/lib/write-failure'
import { MotionSurface } from '@/motion'
import { useAppTranslator } from '@/lib/use-app-translator'
import { registerLaneCatalogs } from '@learning-hub/core/i18n'
import { en as en_s4_ar_leftovers } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-leftovers'
import { en as en_s4_ar_studios } from '@learning-hub/core/i18n/catalogs/lanes/s4-ar-studios'

/**
 * The lanes this page paints, registered in the page's own module graph: the prerender renders the
 * client graph, and a lane the server registered alone never reaches it, so without this the served
 * HTML carries the keys as text. `registerLaneCatalogs` marks each lane loaded, so a later
 * `ensureLanes` for the same lane resolves without fetching a chunk this graph already carries.
 */
registerLaneCatalogs({
  's4-ar-leftovers': en_s4_ar_leftovers,
  's4-ar-studios': en_s4_ar_studios,
})

interface AudioCue {
  cardId: number
  promptText: string
  spokenPrompt?: string
  answerText: string
  deckName?: string
  pauseMs: number
}

interface CommuteResponse {
  ok: boolean
  cues: AudioCue[]
}

interface SaveResponse {
  ok: boolean
  gradedCount: number
  failed: Array<{ cardId: number; error: string }>
  tmrCuesMinted: number
  /** Bookkeeping that failed AFTER the reviews were committed (reviews are safe). */
  warnings?: string[]
}

type Grade = 1 | 2 | 3 | 4
type InputType = 'manual_tap' | 'earbud_media_key'
type Phase = 'idle' | 'prompt' | 'pause' | 'answer' | 'grading'

interface GradedInput {
  cardId: number
  inputType: InputType
  grade: Grade
  latencyMs: number
  timestamp: string
}

// The words come from `s4l.audio-commute.grade.*`; a label field here was dead and read like copy.
const GRADES: Array<{ grade: Grade }> = [{ grade: 1 }, { grade: 2 }, { grade: 3 }, { grade: 4 }]

// Words: `s4l.audio-commute.beat.*`, in both locales.
const BINAURAL_OPTIONS: Array<{ value: BinauralMode }> = [
  { value: 'none' },
  { value: 'gamma_40hz' },
  { value: 'alpha_10hz' },
]

function getAudioContext(ref: { current: AudioContext | null }): AudioContext | null {
  if (typeof window === 'undefined') return null
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  if (!ref.current) ref.current = new Ctor()
  if (ref.current.state === 'suspended') void ref.current.resume()
  return ref.current
}

export default function AudioCommutePage() {
  const { t } = useAppTranslator()
  // GSAP moment: the active cue card body rises in when the classic view
  // mounts (a different node from the ClayIn beat wrappers).
  const cardRevealRef = useGsapReveal<HTMLDivElement>()
  const [viewMode, setViewMode] = useState<'studio' | 'classic'>('studio')
  const [binauralMode, setBinauralMode] = useState<BinauralMode>('none')
  const [isPlaying, setIsPlaying] = useState(false)
  const [currentIndex, setCurrentIndex] = useState(0)
  const [phase, setPhase] = useState<Phase>('idle')
  const [pauseRemainingMs, setPauseRemainingMs] = useState(0)
  const [inputs, setInputs] = useState<GradedInput[]>([])

  const audioCtxRef = useRef<AudioContext | null>(null)
  const sessionStartRef = useRef<number | null>(null)
  /** When the card now on screen was first shown: the latency a grade carries. */
  const shownAtRef = useRef<number>(0)
  /** The card the studio is on, so an earbud key grades the card the reader is hearing. */
  const studioCardRef = useRef<number | null>(null)
  /** The studio's own grade handler, so media keys work in either view. */
  const studioGradeRef = useRef<((grade: Grade) => void) | null>(null)
  /** This round's grades, readable synchronously so the last one is never missed. */
  const inputsRef = useRef<GradedInput[]>([])
  /** How many grades the last successful POST carried; anything past it is still owed. */
  const sentCountRef = useRef(0)
  const flushingRef = useRef(false)
  // The body a partial flush failed to deliver, kept so the retry resends it rather than building a
  // new one: the id belongs to the grades the body carries, not to the attempt to send them (#2953).
  const pendingPartialRef = useRef<{ round: number; body: PartialRoundBody<GradedInput> } | null>(
    null,
  )
  // Bumped by newRound so a flush that settles after its round was cleared knows it is orphaned (#2953).
  const roundRef = useRef(0)
  /** One POST per round: both engines end in `finishSession`, so a round cannot post twice. */
  const postedRef = useRef(false)
  const finishRequestIdRef = useRef<string | null>(null)
  const [studioPlaying, setStudioPlaying] = useState(false)

  // The queue is a snapshot for the whole session: it does not depend on the beat
  // setting and never refetches in the background (a focus refetch would swap the
  // array and restart the card being spoken). "Start another round" refetches.
  const { data, isLoading, isError, refetch } = useQuery<CommuteResponse>({
    queryKey: ['audio-commute-cues'],
    queryFn: () => apiGet<CommuteResponse>('/api/audio/circadian/commute', { limit: 12 }),
    staleTime: Infinity,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  })
  const cues = data?.cues ?? []
  const isCompleted = cues.length > 0 && currentIndex >= cues.length

  const saveSession = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.commuteSession'),
    mutationFn: (graded: GradedInput[]) =>
      apiSend<SaveResponse>('/api/audio/circadian/commute', 'POST', {
        sessionMode: 'commute',
        cardsReviewed: graded.length,
        durationSeconds: sessionStartRef.current
          ? Math.round((Date.now() - sessionStartRef.current) / 1000)
          : 0,
        binauralMode,
        handsFreeInputs: graded,
        // One id for the round's POST, kept until it succeeds, so the retry button resends the same
        // request and the server grades it once even if the first answer was lost (#2953).
        requestId: (finishRequestIdRef.current ??= newRequestId()),
      }),
  })

  // ── Binaural beats ────────────────────────────────────────────────────────
  useEffect(() => {
    if (!isPlaying || binauralMode === 'none') return
    const ctx = getAudioContext(audioCtxRef)
    if (!ctx) return
    const { carrierLeft, carrierRight } = getBinauralFrequencies(binauralMode)
    const merger = ctx.createChannelMerger(2)
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.08, ctx.currentTime)
    const oscL = ctx.createOscillator()
    const oscR = ctx.createOscillator()
    oscL.frequency.setValueAtTime(carrierLeft, ctx.currentTime)
    oscR.frequency.setValueAtTime(carrierRight, ctx.currentTime)
    oscL.connect(merger, 0, 0)
    oscR.connect(merger, 0, 1)
    merger.connect(gain)
    gain.connect(ctx.destination)
    oscL.start()
    oscR.start()
    return () => {
      try {
        oscL.stop()
        oscR.stop()
        gain.disconnect()
      } catch {
        /* already stopped */
      }
    }
  }, [isPlaying, binauralMode])

  // Close the audio context when leaving the page.
  useEffect(
    () => () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel()
      }
      void audioCtxRef.current?.close().catch(() => undefined)
      audioCtxRef.current = null
    },
    [],
  )

  // ── Card playback: prompt → silent recall pause → chime → answer ──────────
  useEffect(() => {
    if (!isPlaying || currentIndex >= cues.length) return
    const card = cues[currentIndex]!
    // Every async callback checks this, so pausing (or a cancelled utterance's
    // onend/onerror) can never advance a card that is no longer playing.
    let cancelled = false
    let interval: ReturnType<typeof setInterval> | undefined
    let fallback: ReturnType<typeof setTimeout> | undefined

    const speak = (text: string, onEnd: () => void) => {
      const done = () => {
        if (!cancelled) onEnd()
      }
      if ('speechSynthesis' in window && text.trim()) {
        window.speechSynthesis.cancel()
        const utterance = new SpeechSynthesisUtterance(text)
        utterance.rate = 1.05
        utterance.onend = done
        utterance.onerror = done
        window.speechSynthesis.speak(utterance)
      } else {
        fallback = setTimeout(done, 2000)
      }
    }

    const chime = () => {
      const ctx = audioCtxRef.current
      if (!ctx) return
      try {
        const osc = ctx.createOscillator()
        const g = ctx.createGain()
        osc.frequency.setValueAtTime(440, ctx.currentTime)
        g.gain.setValueAtTime(0.05, ctx.currentTime)
        osc.connect(g)
        g.connect(ctx.destination)
        osc.start()
        osc.stop(ctx.currentTime + 0.15)
      } catch {
        /* audio unavailable */
      }
    }

    shownAtRef.current = Date.now()
    setPhase('prompt')
    speak(card.spokenPrompt ?? card.promptText, () => {
      setPhase('pause')
      const start = Date.now()
      setPauseRemainingMs(card.pauseMs)
      interval = setInterval(() => {
        if (cancelled) return
        const remaining = Math.max(0, card.pauseMs - (Date.now() - start))
        setPauseRemainingMs(remaining)
        if (remaining > 0) return
        clearInterval(interval)
        chime()
        setPhase('answer')
        speak(card.answerText, () => setPhase('grading'))
      }, 100)
    })

    return () => {
      cancelled = true
      if (interval) clearInterval(interval)
      if (fallback) clearTimeout(fallback)
      if ('speechSynthesis' in window) window.speechSynthesis.cancel()
    }
  }, [isPlaying, currentIndex, cues])

  /**
   * Record one grade against the card it was given for (MTC-404). The studio passes the id of the
   * card it graded, so a skip - which advances the studio without grading - can no longer shift
   * every later grade onto the card before it.
   */
  const recordGrade = useCallback(
    (cardId: number, grade: Grade, inputType: InputType) => {
      if (!cues.some((c) => c.cardId === cardId)) return null
      const next: GradedInput[] = [
        ...inputsRef.current,
        {
          cardId,
          inputType,
          grade,
          latencyMs: Math.max(0, Date.now() - shownAtRef.current),
          timestamp: new Date().toISOString(),
        },
      ]
      inputsRef.current = next
      setInputs(next)
      setPhase('idle')
      return next
    },
    [cues],
  )

  /** Post the round once, whichever engine ended it. */
  const finishSession = useCallback(() => {
    if (postedRef.current) return
    const all = inputsRef.current
    if (all.length === 0) return
    postedRef.current = true
    // Only the grades no POST has carried. A flush that landed while the tab was hidden already
    // graded everything before `sentCountRef`, and this POST mints an id of its own, so the server's
    // request-id claim cannot recognise those cards: sending them here grades them a second time
    // (#2953). The tail is disjoint from the flush for the same reason it is disjoint in
    // `flushPartial`, and the id discipline is unchanged - one id per body, kept until it lands.
    const held = pendingPartialRef.current
    const heldHere = held !== null && held.round === roundRef.current
    const graded = unsavedInputs(all, sentCountRef.current)
    if (graded.length === 0) {
      // A hidden tab already saved the round. A flush that failed still owes its grades, so its held
      // body goes once more, id included, rather than being dropped with the round it belonged to.
      if (heldHere) void apiSend('/api/audio/circadian/commute', 'POST', held.body).catch(() => {})
      return
    }
    // The round POST holds the shared gate until it settles: `sentCountRef` only advances on
    // success, so without this a pagehide during the save flushes the same cards again (#2953).
    flushingRef.current = true
    saveSession.mutate(graded, {
      onSuccess: () => {
        sentCountRef.current = all.length
        finishRequestIdRef.current = null
      },
      onError: () => {
        // Let the retry button post the same round again.
        postedRef.current = false
      },
      onSettled: () => {
        flushingRef.current = false
      },
    })
  }, [saveSession])

  /** The classic engine owns the card order, so it advances the index and ends its own round. */
  const submitGrade = useCallback(
    (grade: Grade, inputType: InputType) => {
      const card = cues[currentIndex]
      if (!card) return
      recordGrade(card.cardId, grade, inputType)
      const nextIndex = currentIndex + 1
      setCurrentIndex(nextIndex) // past the last card = completed
      if (nextIndex >= cues.length) {
        setIsPlaying(false)
        finishSession()
      }
    },
    [cues, currentIndex, recordGrade, finishSession],
  )

  // ── Partial save (MTC-404) ────────────────────────────────────────────────
  // The round POSTs once, at the last card. A learner who grades three of twelve and closes the tab
  // used to lose all three; the route already accepts a partial list, so an abandoned round now sends
  // only the grades no POST has carried. A grade is never sent twice: the server grades each input.
  const flushPartial = useCallback(() => {
    // A whole-round POST in flight already carries these grades and `sentCountRef` only advances in
    // its onSuccess, so a flush taken now would send the same cards a second time. The phone
    // locking on the last card is enough to reach this (#2953, item 2).
    if (flushingRef.current || saveSession.isPending) return
    const round = roundRef.current
    // A flush that failed still owes its grades. It is resent exactly as it was, id included, because
    // the server grades one request id once: rebuilding the body would mint a new id for cards the
    // first POST may already have graded (#2953). A body held for a different round is stale - the
    // grades it carries belong to a round that is gone - so it is dropped rather than resent.
    const held = pendingPartialRef.current
    const heldHere = held !== null && held.round === round
    const body = heldHere
      ? held.body
      : partialRoundBody(
          inputsRef.current,
          sentCountRef.current,
          sessionStartRef.current ? (Date.now() - sessionStartRef.current) / 1000 : 0,
          binauralMode,
        )
    if (!body) return
    if (!heldHere) {
      // Claim the grades this body carries, so a later flush sends only what comes after them.
      sentCountRef.current = inputsRef.current.length
    }
    pendingPartialRef.current = { round, body }
    flushingRef.current = true
    void apiSend('/api/audio/circadian/commute', 'POST', body)
      .then(() => {
        if (pendingPartialRef.current?.body === body) pendingPartialRef.current = null
      })
      .catch(() => {
        if (round === roundRef.current) {
          // Keep the body held: the grades are still owed, and the next flush resends this request
          // instead of minting a new id for them.
          return
        }
        // The round was cleared while this was in flight, so nothing in the new round can carry these
        // grades. Send the same body once more rather than lose them, then let it go.
        void apiSend('/api/audio/circadian/commute', 'POST', body).catch(() => {})
        if (pendingPartialRef.current?.body === body) pendingPartialRef.current = null
      })
      .finally(() => {
        flushingRef.current = false
      })
  }, [binauralMode, saveSession.isPending])

  useEffect(() => {
    const onHide = () => {
      if (document.visibilityState === 'hidden') flushPartial()
    }
    window.addEventListener('pagehide', flushPartial)
    document.addEventListener('visibilitychange', onHide)
    return () => {
      window.removeEventListener('pagehide', flushPartial)
      document.removeEventListener('visibilitychange', onHide)
    }
  }, [flushPartial])

  // ── Earbud media keys (Media Session API) ─────────────────────────────────
  const submitRef = useRef(submitGrade)
  submitRef.current = submitGrade
  useEffect(() => {
    if (!(isPlaying || studioPlaying) || typeof navigator === 'undefined') return
    if (!('mediaSession' in navigator)) return
    const ms = navigator.mediaSession
    const set = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
      try {
        ms.setActionHandler(action, handler)
      } catch {
        /* action unsupported on this browser */
      }
    }
    // In the studio the reader is on the studio's card, not the classic index: grade through the
    // studio's own handler so the key lands on the card being heard.
    const grade = (value: Grade) => {
      if (studioGradeRef.current) studioGradeRef.current(value)
      else submitRef.current(value, 'earbud_media_key')
    }
    set('nexttrack', () => grade(3))
    set('previoustrack', () => grade(1))
    set('pause', () => setIsPlaying(false))
    return () => {
      set('nexttrack', null)
      set('previoustrack', null)
      set('pause', null)
    }
  }, [isPlaying, studioPlaying])

  const start = () => {
    // Create/resume the AudioContext inside the click (browser autoplay policy).
    getAudioContext(audioCtxRef)
    if (sessionStartRef.current === null) sessionStartRef.current = Date.now()
    setIsPlaying(true)
  }

  const newRound = () => {
    // Starting another round abandons this one, so record what was graded before clearing it.
    if (flushingRef.current) {
      // A flush is in flight and carries the earlier grades. flushPartial would refuse, so send the
      // grades after it here; they are disjoint from that request, so nothing is graded twice.
      const tail = partialRoundBody(inputsRef.current, sentCountRef.current, 0, binauralMode)
      if (tail) {
        // The round is cleared below, so this POST is the tail's only carrier: give it one more
        // attempt before the grades go with the round that was abandoned (#2953).
        const sendTail = () => apiSend('/api/audio/circadian/commute', 'POST', tail)
        void sendTail().catch(() => {
          void sendTail().catch(() => {})
        })
      }
    } else {
      flushPartial()
    }
    roundRef.current += 1
    sentCountRef.current = 0
    pendingPartialRef.current = null
    inputsRef.current = []
    postedRef.current = false
    finishRequestIdRef.current = null
    studioCardRef.current = null
    setStudioPlaying(false)
    setCurrentIndex(0)
    setInputs([])
    setPhase('idle')
    sessionStartRef.current = null
    saveSession.reset()
    void refetch()
  }

  const current = cues[currentIndex]
  const registerStudioGrade = useCallback((grade: (value: Grade) => void) => {
    studioGradeRef.current = grade
  }, [])
  /** The studio is the default view, so it gets the three states the classic view already had. */
  const cueGate = isLoading ? (
    <Skeleton className="h-64" />
  ) : isError ? (
    <Callout tone="danger" title={t('s4l.audio-commute.04')}>
      <Button variant="ghost" onClick={() => void refetch()}>
        {t('s4l.audio-commute.10')}
      </Button>
    </Callout>
  ) : cues.length === 0 ? (
    <EmptyState icon={<CheckCircle2 className="h-6 w-6" />} title={t('s4l.audio-commute.05')}>
      {t('s4l.audio-commute.11')}
    </EmptyState>
  ) : null

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Entrance beats: header → mode switcher → digest → active view. The
          classic playback state machine re-rises only when the view mounts
          (mode switch / new round); phase changes inside it never re-animate.
          SSR-safe — ClayIn renders the final state server-side and animates
          client-side only when motionOK() allows. */}
      <MotionSurface id="audio-commute.page">
        <PageHeader
          title={t('s4l.audio-commute.01')}
          subtitle={t('s4l.audio-commute.02')}
          icon={<Headphones className="h-5 w-5" />}
        />
      </MotionSurface>

      {/* Studio View Mode Switcher */}
      <MotionSurface id="audio-commute.page" delayS={staggerDelay(1)}>
        <div className="border-b border-(--glass-border) pb-3">
          <ChipPicker<'studio' | 'classic'>
            label={t('s4l.audio-commute.03')}
            items={[
              {
                value: 'studio',
                label: t('s4n.commute.tabStudio'),
                icon: <Mic className="h-4 w-4" aria-hidden />,
              },
              {
                value: 'classic',
                label: t('s4n.commute.tabClassic'),
                icon: <Headphones className="h-4 w-4" aria-hidden />,
              },
            ]}
            value={viewMode}
            onChange={setViewMode}
          />
        </div>
      </MotionSurface>

      <MotionSurface id="audio-commute.page" delayS={staggerDelay(2)}>
        <AudioDigestCard />
      </MotionSurface>

      {viewMode === 'studio' ? (
        <MotionSurface id="audio-commute.page" delayS={staggerDelay(3)}>
          {cueGate ?? (
            <AudioCommuteStudio
              cards={cues.map((c) => ({
                id: c.cardId,
                front: c.promptText,
                back: c.answerText,
                deckName: c.deckName,
              }))}
              onGradeCard={(cardId, grade) => {
                recordGrade(cardId, grade, 'manual_tap')
              }}
              onSessionFinish={finishSession}
              onCardShown={(cardId) => {
                studioCardRef.current = cardId
                shownAtRef.current = Date.now()
              }}
              onPlayingChange={setStudioPlaying}
              registerGrade={registerStudioGrade}
            />
          )}
        </MotionSurface>
      ) : (
        <MotionSurface id="audio-commute.page">
          <>
            {isLoading ? (
              <Skeleton className="h-64" />
            ) : isError ? (
              <Callout tone="danger" title={t('s4l.audio-commute.04')}>
                <Button variant="ghost" onClick={() => void refetch()}>
                  {t('s4l.audio-commute.10')}
                </Button>
              </Callout>
            ) : cues.length === 0 ? (
              <EmptyState
                icon={<CheckCircle2 className="h-6 w-6" />}
                title={t('s4l.audio-commute.05')}
              >
                {t('s4l.audio-commute.11')}
              </EmptyState>
            ) : isCompleted ? (
              <Panel title={t('s4l.audio-commute.06')}>
                <div className="space-y-3 text-sm">
                  <p>{t('s4l.audio-commute.graded', { count: inputs.length })}</p>
                  {saveSession.isPending ? (
                    <p className="text-tertiary">{t('s4l.audio-commute.12')}</p>
                  ) : saveSession.isError ? (
                    <Callout tone="danger" title={t('s4l.audio-commute.07')}>
                      <Button variant="ghost" onClick={finishSession}>
                        {t('s4l.audio-commute.13')}
                      </Button>
                    </Callout>
                  ) : saveSession.data ? (
                    <Callout tone="success" title={t('s4l.audio-commute.08')}>
                      {t('s4l.audio-commute.scheduled', { count: saveSession.data.gradedCount })}
                      {saveSession.data.failed.length > 0
                        ? ` · ${t('s4l.audio-commute.gradeFailed', { count: saveSession.data.failed.length })}`
                        : ''}
                      {saveSession.data.tmrCuesMinted > 0
                        ? ` · ${t('s4l.audio-commute.tmrQueued', { count: saveSession.data.tmrCuesMinted })}`
                        : ''}
                      {saveSession.data.warnings?.length
                        ? ` · ${t('s4l.audio-commute.warnings', { list: saveSession.data.warnings.join(', ') })}`
                        : ''}
                    </Callout>
                  ) : null}
                  <Button
                    variant="ghost"
                    icon={<RotateCcw className="h-4 w-4" />}
                    onClick={newRound}
                    disabled={saveSession.isPending}
                  >
                    {t('s4l.audio-commute.14')}
                  </Button>
                </div>
              </Panel>
            ) : (
              <Panel
                title={t('s4l.audio-commute.cardOf', {
                  index: currentIndex + 1,
                  total: cues.length,
                })}
                actions={
                  current?.deckName ? (
                    <span className="text-xs text-tertiary">{current.deckName}</span>
                  ) : null
                }
              >
                <div
                  ref={cardRevealRef}
                  className="flex flex-col items-center gap-4 py-4 text-center"
                  aria-live="polite"
                >
                  <div className="flex h-24 w-24 items-center justify-center rounded-full border-4 border-indigo-500/30">
                    {phase === 'pause' ? (
                      <div>
                        <div className="font-mono text-2xl font-bold text-ac-text">
                          {t('s4l.audio-commute.pauseCountdown', {
                            seconds: pauseRemainingMs / 1000,
                          })}
                        </div>
                        <div className="text-xs uppercase tracking-wider text-tertiary">
                          {t('s4l.audio-commute.15')}
                        </div>
                      </div>
                    ) : phase === 'prompt' ? (
                      <Volume2 className="h-9 w-9 animate-pulse text-ac-text" />
                    ) : phase === 'answer' || phase === 'grading' ? (
                      <CheckCircle2 className="h-9 w-9 text-status-success-text" />
                    ) : (
                      <Headphones className="h-9 w-9 text-faint" />
                    )}
                  </div>
                  <p className="max-w-md text-sm font-medium">{current?.promptText}</p>
                  {phase === 'answer' || phase === 'grading' ? (
                    <p className="max-w-md rounded-lg bg-emerald-600/10 px-3 py-1.5 text-sm text-status-success-text dark:text-status-success-text">
                      {current?.answerText}
                    </p>
                  ) : null}
                </div>

                {isPlaying ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                      {GRADES.map((g) => (
                        <Button
                          key={g.grade}
                          variant={g.grade === 3 ? 'primary' : 'ghost'}
                          onClick={() => submitGrade(g.grade, 'manual_tap')}
                        >
                          {t(`s4l.audio-commute.grade.${g.grade}`)}
                        </Button>
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-tertiary">
                      <Button
                        variant="ghost"
                        icon={<Pause className="h-4 w-4" />}
                        onClick={() => setIsPlaying(false)}
                      >
                        {t('s4l.audio-commute.16')}
                      </Button>
                      <span>{t('s4l.audio-commute.17')}</span>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <SelectField
                      label={t('s4l.audio-commute.09')}
                      hint={t('s4l.audio-commute.beatsHint')}
                      value={binauralMode}
                      onChange={(e) => setBinauralMode(e.target.value as BinauralMode)}
                    >
                      {BINAURAL_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>
                          {t(`s4l.audio-commute.beat.${o.value}`)}
                        </option>
                      ))}
                    </SelectField>
                    <Button className="w-full" icon={<Play className="h-4 w-4" />} onClick={start}>
                      {currentIndex === 0
                        ? t('s4l.audio-commute.start')
                        : t('s4l.audio-commute.resume')}
                    </Button>
                  </div>
                )}
              </Panel>
            )}
          </>
        </MotionSurface>
      )}
    </div>
  )
}
