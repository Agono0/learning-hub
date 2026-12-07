'use client'

/**
 * Review session (Agent A). Per-format rendering for basic / cloze / typein /
 * mcq / occlusion / proof_step cards, confidence toggle, keyboard 1-4 + space +
 * e (undo), session energy, and a summary with the .celebrate flourish.
 *
 * CLIENT component — imports core via SUBPATHS only (never the barrel: it
 * drags ai.ts/better-sqlite3 into the client bundle).
 */
import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { formatIntervalParts, mergeGradedCard } from '@/lib/interval-label'
import { voiceLoopMayWrite } from '@/lib/review-voice-loop'
import { useStoredSetting } from '@/lib/settings-store'
import { formatNumber } from '@learning-hub/core/i18n/format-options'
import type { JudgmentOfLearning } from '@learning-hub/core/metacognition'
import { ReviewHeatmap } from '@/components/analytics/ReviewHeatmap'
import {
  ArrowRight,
  Battery,
  BatteryLow,
  Check,
  Compass,
  Eye,
  Headphones,
  Home,
  Layers,
  ListChecks,
  Mic,
  RotateCcw,
  Sparkles,
  Sliders,
  Undo2,
  X,
  Zap,
  Volume2,
} from 'lucide-react'
import type { IntervalParts } from '@learning-hub/core/fsrs'
import type { CardContent, CardFormat, Confidence, Grade } from '@learning-hub/core/types'
import {
  clozeSegments,
  isCardAnswerCorrect,
  pickBasicFront,
  pickCardPrompt,
} from '@learning-hub/core/cards'
import { isSpeechAvailable, speak } from '@/lib/speech'
import { plainMathText } from '@learning-hub/core/notation'
import { MathText } from '@/ui/MathText'
import {
  hapticLight,
  hapticMedium,
  hapticHeavy,
  hapticWarning,
  hapticHypercorrection,
} from '@/platform/haptics'
import {
  applyMistake,
  initialEnergy,
  MAX_ENERGY,
  stepsToShow,
  workedExampleFade,
} from '@learning-hub/core/review'
import { evaluateMetacognitiveProfile } from '@learning-hub/core/metacognition'
import { evaluateSpokenAnswer } from '@learning-hub/core/audio'
import {
  DEFAULT_SR_CRITERION,
  initialSrState,
  MAX_SR_CRITERION,
  needsAnotherRecall,
  recordSrResult,
  type SuccessiveState,
} from '@learning-hub/core/practice'
import { apiGet, apiSend } from '@/lib/transport'
import { reportLoad } from '@/lib/review-load-telemetry'
import { reportWriteFailure } from '@/lib/write-failure'
import { CardNoteDisclosure } from '@/components/cards/CardNote'
import { ReviewCapNotice } from '@/components/ReviewCapNotice'
import { ExercisePractice, type PracticeResponse } from '@/ui/exercises'
import { CognitiveLoadMeter } from '@/ui/CognitiveLoadMeter'
import { MetacognitionRadar } from '@/ui/MetacognitionRadar'
import { MetacognitiveCalibrationCard } from '@/ui/MetacognitiveCalibrationCard'
import { Button, EmptyState, InkPad, PageHeader, SelectField, Skeleton, useAnnounce } from '@/ui'
import { LoadFailure } from '@/ui/LoadFailure'
import { Dialog, DialogContent, DialogFooter } from '@/components/ui/dialog'
import { CardExplanation } from '@/components/cards/CardExplanation'
import { resolveReviewKey, REVIEW_KEY_ROWS } from './keymap'
import { SectionHeader } from '@/components/ui/section-header'
import { useGsapCountUp } from '@/lib/useGsapCountUp'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { GenerationPracticeModal } from '@/components/GenerationPracticeModal'
import { BreathingCoherenceStudio } from '@/components/BreathingCoherenceStudio'
import { Wind } from 'lucide-react'
import { WorkloadBalancerModal } from '@/components/WorkloadBalancerModal'
import {
  acquireWakeLock,
  listenForSpeech,
  playChime,
  speakText,
  stopSpeaking,
} from '@/lib/audio-engine'
import { queryKeys } from '@/lib/query-keys'
import {
  AnimatePresence,
  motion,
  useAnimationControls,
  MotionItem,
  MotionSurface,
  duration,
  ease,
  isRtlDocument,
  scale,
  turnOffsets,
} from '@/motion'
import { motionOK, staggerDelay } from '@/lib/motion'
import { useAppTranslator } from '@/lib/use-app-translator'
import { teachingCopy } from '@/components/teaching-copy'
import { systemCopyKey } from '@learning-hub/core/teaching-systems/copy-keys'
import './review-lane-catalogs'

/** Physics contract (blueprint §3): the signature moments read tokens, never ad-hoc numbers. */
const settleEase: [number, number, number, number] = [...ease.settle]
const moveEase: [number, number, number, number] = [...ease.move]

/**
 * Clay pop-in for CLIENT-STATE-triggered surfaces: scale 0.97 → 1 + fade on the
 * settle curve (`duration.base` / `ease.settle` from `@/motion` — transform and
 * opacity only; one beat, so the stagger law does not apply).
 *
 * Gating: JS animations bypass the CSS `prefers-reduced-motion` / e-ink
 * kill-switches, so the pop only runs when `motionOK()` is true — otherwise the
 * content renders in place with no animation.
 *
 * Hydration safety (load-bearing): this component must only be mounted from
 * client interaction state (a card reveal, a finished session, a graded exam) —
 * never in first-render server output. That invariant holds for every use in
 * this file (`revealed`, `finishedAt` and friends all start falsy before any
 * user action), which is why `useLayoutEffect` (not the isomorphic fallback) is
 * safe here: the component never renders on the server. `initial={false}` keeps
 * the first client frame identical to the settled state before the effect hides
 * + starts the pop pre-paint.
 */
function ClayPop({ children, className }: { children: ReactNode; className?: string }) {
  const controls = useAnimationControls()
  useLayoutEffect(() => {
    if (!motionOK()) return
    controls.set('hidden')
    controls.start('visible')
  }, [controls])
  // The Settle, on the registry numbers: scale.enterFrom -> 1 at duration.base.
  const variants = {
    hidden: { opacity: 0, scale: scale.enterFrom },
    visible: {
      opacity: 1,
      scale: 1,
      transition: { duration: duration.base / 1000, ease: settleEase },
    },
  }
  return (
    <motion.div initial={false} animate={controls} variants={variants} className={className}>
      {children}
    </motion.div>
  )
}

interface CardRow {
  id: number
  deckId: number
  type: CardFormat
  content: CardContent
  tags: string[]
  state: number
  reps: number
  stability: number
  due: string
  previews?: Record<Grade, string>
  /** The same intervals as data, so the badge follows the reader's locale (#3222). */
  intervals?: Partial<Record<Grade, IntervalParts>>
  /** Deck runs delayed feedback (Butler & Roediger 2008): grade blind, no reveal. */
  blind?: boolean
}
/** A blind-graded miss (rating 1–2 in the last 24h) to restudy first. */
interface CorrectionCard {
  id: number
  type: CardFormat
  content: CardContent
  rating: number
  reviewedAt: string
}
interface DeckInfo {
  id: number
  name: string
  emoji: string | null
  due: number
  total: number
}
interface PreReview {
  id: number
  due: string
  stability: number
  difficulty: number
  elapsedDays: number
  scheduledDays: number
  reps: number
  lapses: number
  state: number
  lastReview: string | null
  learningStep: number
}
interface ReviewResponse {
  ok: boolean
  card: Partial<CardRow>
  preReview: PreReview
  revlogId: number
  nextPreviews?: Record<Grade, string>
  /** The next intervals as data, so a requeued card's badge follows the reader's locale (#3222). */
  nextIntervals?: Partial<Record<Grade, IntervalParts>>
  intervalDays: number
  xp: number
  streak: { current: number; best: number }
  hypercorrection?: {
    isEligible: boolean
    prompt?: string
    contrastNote?: string
  }
}
interface SessionResult {
  cardId: number
  grade: Grade
  intervalDays: number
  xp: number
  /** Confidence the user attached at grading time (0 uncertain / 1 confident) */
  confidence: Confidence
}
/** GET /api/review response — the queue plus, for a delayed-feedback deck, the restudy list. */
interface SessionPayload {
  cards: CardRow[]
  course: { id: number; title: string } | null
  corrections?: CorrectionCard[]
  /** explicit card list (exam prep): cards come in the given order */
  explicit?: boolean
  /** explicit list: how many listed cards are not due yet */
  earlyCount?: number
  /** Due reviews held back today by deck review limits. */
  cappedRemainder?: number
  /** The teaching system a course session runs under (course sessions only). */
  teaching?: { systemId: string | null; systemLabel: string | null } | null
}

/** GET /api/settings response — only the learner profile's applied knobs are read here. */
interface SettingsProfilePayload {
  settings: {
    learnerProfile?: { appliedKnobs?: Record<string, number | string> } | null
  }
}

/**
 * Grade-button fills. AA note (audit T6): the fills use the 500 steps, which
 * globals.css aliases onto the mode-aware `-strong` tokens
 * (`bg-rose-500`→--danger-strong, `bg-amber-500`→--status-warning-strong,
 * `bg-emerald-500`→--status-success-strong) — white-on-500 passes AA where the
 * raw 600 steps failed. `bg-indigo-600` stays: it is already aliased to
 * --ac-strong (AA-tested). Hovers sit on the 400 steps (aliased `-text`
 * tokens) so hover stays a visible mode-aware delta — with the previous
 * `bg-rose-600`+`hover:bg-rose-500` pair both resolving to the same token,
 * hover was a no-op.
 */
/** Device-local dismissal of the on-button key hints (RVK-001.5). Never synced, never disables keys. */
const KEY_HINT_KEY = 'lh-review-key-hints-hidden'

const GRADES: { grade: Grade; labelKey: string; color: string }[] = [
  { grade: 1, labelKey: 'l7.review.grade.again', color: 'bg-rose-500 hover:bg-rose-400' },
  { grade: 2, labelKey: 'l7.review.grade.hard', color: 'bg-amber-500 hover:bg-amber-400' },
  { grade: 3, labelKey: 'l7.review.grade.good', color: 'bg-indigo-600 hover:bg-indigo-500' },
  { grade: 4, labelKey: 'l7.review.grade.easy', color: 'bg-emerald-500 hover:bg-emerald-400' },
]

/** Front/prompt text of a card (voice review + the corrections restudy list). */
/**
 * The card's format label, keyed. The lane already carried these ten keys and nothing read them, so
 * the card's metadata band showed the raw format id in every language.
 */
const REVIEW_FORMAT_KEYS: Record<string, string> = {
  basic: 'l7.review.format.basic',
  cloze: 'l7.review.format.cloze',
  mcq: 'l7.review.format.mcq',
  typein: 'l7.review.format.typein',
  occlusion: 'l7.review.format.occlusion',
  sketch: 'l7.review.format.sketch',
  proof_step: 'l7.review.format.proof_step',
  grammar: 'l7.review.format.grammar',
  matching: 'l7.review.format.matching',
  exercise: 'l7.review.format.exercise',
}

function getCardVoicePrompt(card: { content: CardContent; reps?: number }): string {
  const prompt = pickCardPrompt(card)
  if (prompt.text) return prompt.text
  if (card.content.basic) return card.content.basic.front
  if (card.content.exercise?.prompt) return card.content.exercise.prompt
  if (card.content.typein?.question) return card.content.typein.question
  if (card.content.cloze?.text) return card.content.cloze.text
  if (card.content.mcq?.question) return card.content.mcq.question
  return 'Review item'
}

/** Max recap rows rendered in the summary before a "+N more" line takes over (audit S5). */
const RECAP_CAP = 8

/** One-line front snippet for recap rows (truncated, single line). */
function frontSnippet(card: { content: CardContent; reps?: number } | undefined, max = 72): string {
  if (!card) return 'Review item'
  const text = getCardVoicePrompt(card).trim()
  return text.length > max ? `${text.slice(0, max)}…` : text
}

function getCardVoiceAnswer(card: { content: CardContent }): string {
  if (card.content.basic) return card.content.basic.back
  if (card.content.typein?.acceptedAnswers?.[0]) return card.content.typein.acceptedAnswers[0]
  if (card.content.mcq && card.content.mcq.options[card.content.mcq.correctIndex]) {
    return card.content.mcq.options[card.content.mcq.correctIndex]!
  }
  return ''
}

/** useSearchParams needs a Suspense boundary in the static (Tauri) export. */
export default function ReviewPage() {
  return (
    <Suspense fallback={null}>
      <ReviewPageInner />
    </Suspense>
  )
}

/** Translator bound to the stored locale, for the small components below that render copy. */
function useT() {
  return useAppTranslator().t
}

function ReviewPageInner() {
  const locale = useStoredSetting<string>('language.locale')
  // Digits come from the stored preference, like every other number on the screen: `toFixed` would
  // print Latin digits even when the reader chose Arabic-Indic.
  const numerals = useStoredSetting<string>('language.numerals')
  const { t } = useAppTranslator(locale)
  const qc = useQueryClient()
  // ?courseId=<id> → mixed practice across the whole course (auto-starts)
  const searchParams = useSearchParams()
  const courseIdParam = searchParams.get('courseId')
  // ?cardIds=1,2,3 → an explicit list (an exam-prep day). The server validates it and rejects
  // anything unknown, suspended, buried or out of scope; answers still go through the same POST.
  const cardIdsParam = searchParams.get('cardIds')
  const courseId = courseIdParam ? Number(courseIdParam) : null
  const [deckId, setDeckId] = useState<number | null>(null)
  const [selectedDeckIds, setSelectedDeckIds] = useState<number[]>([])
  const [multiDeckMode, setMultiDeckMode] = useState(false)
  const [speedDrillActive, setSpeedDrillActive] = useState(false)
  const [speedLimitSec, setSpeedLimitSec] = useState(8)
  const [speedSecondsLeft, setSpeedSecondsLeft] = useState(8)
  const [mode, setMode] = useState<'normal' | 'pretest' | 'cram' | 'commute'>('normal')
  const [limit, setLimit] = useState(20)
  const [started, setStarted] = useState(false)
  const [isListening, setIsListening] = useState(false)
  const [speechFeedback, setSpeechFeedback] = useState<string | null>(null)
  const [commuteAutoPlay, setCommuteAutoPlay] = useState(true)
  const [isPlayingDigest, setIsPlayingDigest] = useState(false)
  const [digestStatus, setDigestStatus] = useState<string | null>(null)

  // Motion permission for the card-commit transition, evaluated ONCE per
  // component mount (hook order: must sit with the other hooks, above every
  // conditional return). The active-card flow never renders on the server;
  // reduced-motion / e-ink users get instant card swaps instead of the
  // slide transition (motion law gating).
  const motionAllowed = useMemo(() => motionOK(), [])
  // The Turn mirrors in Arabic: the card that leaves left in English leaves right in RTL.
  const turn = useMemo(() => turnOffsets(isRtlDocument()), [])

  const { data: decksData } = useQuery<{ decks: DeckInfo[] }>({
    queryKey: queryKeys.decks,
    queryFn: () => apiGet<{ decks: DeckInfo[] }>('/api/decks'),
  })
  // Learner profile (appliedKnobs.reviewDefaultLimit) sets the default session
  // size — see the override effect below.
  const { data: settingsData } = useQuery<SettingsProfilePayload>({
    queryKey: queryKeys.settings,
    queryFn: () => apiGet<SettingsProfilePayload>('/api/settings'),
  })
  const session = useQuery<SessionPayload, Error, SessionPayload>({
    queryKey: [
      'review-session',
      deckId,
      selectedDeckIds,
      multiDeckMode,
      courseId,
      limit,
      mode,
      cardIdsParam,
    ],
    queryFn: () => {
      const deckParam =
        multiDeckMode && selectedDeckIds.length > 0
          ? `deckIds=${selectedDeckIds.join(',')}`
          : `deckId=${deckId ?? ''}`
      return apiGet<SessionPayload>(
        `/api/review?${deckParam}&courseId=${courseId ?? ''}&limit=${limit}&mode=${mode}` +
          (cardIdsParam !== null ? `&cardIds=${encodeURIComponent(cardIdsParam)}` : ''),
      )
    },
    enabled: started,
  })
  // The calibration card plots the reader's own confidence against their own outcomes. The route
  // derives both from revlog and answers an empty history honestly, so a reader with no history
  // gets no card rather than a sample one.
  const calibration = useQuery<{ trials: JudgmentOfLearning[]; sampleSize: number }>({
    queryKey: ['review-calibration'],
    queryFn: () =>
      apiGet<{ trials: JudgmentOfLearning[]; sampleSize: number }>('/api/cognitive/metacognition'),
  })
  // a mixed-practice link starts the session immediately
  useEffect(() => {
    if (courseId !== null && !Number.isNaN(courseId)) setStarted(true)
  }, [courseId])
  // an exam-prep link opens the chosen cards at once (the learner clicked to study them)
  useEffect(() => {
    if (cardIdsParam !== null) setStarted(true)
  }, [cardIdsParam])

  // Profile default session size: the first render stays the synchronous 20
  // (SSR/tests never wait on settings); once settings load client-side, the
  // profile value overrides it exactly once — manual edits to the session-size
  // input afterwards always win.
  const profileLimitAppliedRef = useRef(false)
  useEffect(() => {
    if (profileLimitAppliedRef.current) return
    const raw = settingsData?.settings?.learnerProfile?.appliedKnobs?.reviewDefaultLimit
    if (raw === undefined) return
    const n = Number(raw)
    if (!Number.isFinite(n) || n < 1) return
    profileLimitAppliedRef.current = true
    setLimit(Math.round(n))
  }, [settingsData])

  const [queue, setQueue] = useState<CardRow[]>([])
  const [idx, setIdx] = useState(0)
  const [revealed, setRevealed] = useState(false)
  const [confidence, setConfidence] = useState<Confidence>(1)
  /** Spec 10.36 DBG-003: the explanation panel for the card on screen. */
  const [whyDueOpen, setWhyDueOpen] = useState(false)
  const [energy, setEnergy] = useState(initialEnergy)
  const [results, setResults] = useState<SessionResult[]>([])
  /** Study Coins minted by /api/world/verify/review during this session. */
  const [worldCoins, setWorldCoins] = useState(0)
  /** Recall latency captured at grade time, read by the world-coin verifier. */
  const gradeElapsedRef = useRef(0)
  const [undoStack, setUndoStack] = useState<
    {
      card: CardRow
      preReview: PreReview
      revlogId: number
      prevSr: SuccessiveState | undefined
      wasMistake: boolean
      requeuedAt: number | null
      gradedIdx: number
    }[]
  >([])
  const [typeinValue, setTypeinValue] = useState('')
  const [mcqPick, setMcqPick] = useState<number | null>(null)
  const [clozeInput, setClozeInput] = useState<Record<number, string>>({})
  // successive relearning (Rawson & Dunlosky): a failed card needs N spaced
  // correct recalls before the session lets it go
  const [srCriterion, setSrCriterion] = useState(DEFAULT_SR_CRITERION)
  const srMap = useRef(new Map<number, SuccessiveState>())
  // blur-aware active recall stopwatch (auto-pauses while document.hidden, capped at 60_000 ms)
  const cardShownAtRef = useRef<number>(Date.now())
  const accumulatedMsRef = useRef<number>(0)
  // practice-engine exercise cards: the graded response from ExercisePractice
  // (the practice endpoint already recorded the review — the session only advances)
  const [exerciseResult, setExerciseResult] = useState<PracticeResponse | null>(null)
  const [finishedAt, setFinishedAt] = useState<number | null>(null)
  const [hyperNotice, setHyperNotice] = useState<{ prompt: string; contrastNote: string } | null>(
    null,
  )
  const [flowAlert, setFlowAlert] = useState<{ zone: string; message: string } | null>(null)
  const [oralListening, setOralListening] = useState(false)
  const [suggestedOralGrade, setSuggestedOralGrade] = useState<{
    grade: Grade
    spoken: string
  } | null>(null)
  // delayed feedback (Butler & Roediger 2008): ids graded WITHOUT seeing the
  // answer this session — shown in the summary; their misses (rating 1–2) are
  // picked up for restudy from revlog at the next session's start
  const [blindGraded, setBlindGraded] = useState<number[]>([])
  // the "Correct these first" restudy list shows once, before the queue
  const [correctionsSeen, setCorrectionsSeen] = useState(false)
  const [showWorkloadModal, setShowWorkloadModal] = useState(false)
  const [generationModalOpen, setGenerationModalOpen] = useState(false)
  const [coherenceModalOpen, setCoherenceModalOpen] = useState(false)
  // Spec 10.93: the key reference overlay, and the per-device dismissal of the on-button hints.
  const [keyReferenceOpen, setKeyReferenceOpen] = useState(false)
  const [keyHintsDismissed, setKeyHintsDismissed] = useState(false)
  const keys = useAppTranslator(locale ?? 'en')
  // A grade changes the card without a page load, so the outcome is spoken (WCAG 2.2 SC 4.1.3).
  const announce = useAnnounce()
  // A blocking notice means the learner cannot see the card, so no key may act on it (RVK-001.7).
  const keysBlocked = showWorkloadModal || generationModalOpen || coherenceModalOpen

  /** Open the priming studio. The studio runs the pacer; nothing is stored from it. */
  const openPriming = useCallback(() => setCoherenceModalOpen(true), [])

  useEffect(() => {
    try {
      setKeyHintsDismissed(window.localStorage.getItem(KEY_HINT_KEY) === '1')
    } catch {
      /* storage refused: the hints simply stay, and the keys keep working */
    }
  }, [])

  const hideKeyHints = useCallback(() => {
    setKeyHintsDismissed(true)
    try {
      window.localStorage.setItem(KEY_HINT_KEY, '1')
    } catch {
      /* device-local only, so a refusal costs nothing */
    }
  }, [])
  const [generationTargetCard, setGenerationTargetCard] = useState<{
    concept: string
    explanation: string
    cardId: number
  } | null>(null)
  const inputRef = useRef<HTMLInputElement | null>(null)

  const resetRecallTimer = useCallback(() => {
    accumulatedMsRef.current = 0
    cardShownAtRef.current = typeof document !== 'undefined' && document.hidden ? 0 : Date.now()
  }, [])

  const readRecallTimeMs = useCallback(() => {
    const activeSlice =
      typeof document !== 'undefined' && (document.hidden || cardShownAtRef.current === 0)
        ? 0
        : Math.max(0, Date.now() - cardShownAtRef.current)
    return Math.min(60_000, Math.max(200, Math.round(accumulatedMsRef.current + activeSlice)))
  }, [])

  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) {
        if (cardShownAtRef.current > 0) {
          accumulatedMsRef.current += Math.max(0, Date.now() - cardShownAtRef.current)
          cardShownAtRef.current = 0
        }
      } else {
        cardShownAtRef.current = Date.now()
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  useEffect(() => {
    if (session.data) {
      setQueue(session.data.cards)
      setIdx(0)
      setResults([])
      setUndoStack([])
      setBlindGraded([])
      setCorrectionsSeen(false)
      setEnergy(initialEnergy())
      setFinishedAt(null)
      srMap.current = new Map()
      // a stale answer from a previous session must never unlock "Next card"
      // for the first exercise card of the new one
      setExerciseResult(null)
      resetRecallTimer()
    }
  }, [session.data, resetRecallTimer])

  const current = queue[idx]

  // Speed Drill countdown timer: counts down while active card is not yet revealed
  useEffect(() => {
    if (!speedDrillActive || !started || finishedAt !== null || revealed || !current) return

    setSpeedSecondsLeft(speedLimitSec)
    const timer = setInterval(() => {
      setSpeedSecondsLeft((prev) => {
        if (prev <= 1) {
          clearInterval(timer)
          setRevealed(true)
          hapticLight()
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => clearInterval(timer)
  }, [speedDrillActive, started, finishedAt, revealed, idx, speedLimitSec, current])

  // Session-end sync: grades commit per card, so the dashboard aggregate (due
  // count, XP, streak) and the activity timeline are invalidated exactly ONCE
  // — when the session summary appears — never per card (that would refetch
  // mid-session). Covers every natural-completion path that sets finishedAt
  // (gradeMutation and the exercise track). `['timeline', 7]` matches the
  // ActivityTimelineWidget query key in apps/web/src/components/dashboard/widgets.tsx.
  const sessionSummaryVisible = finishedAt !== null || (!current && results.length > 0)
  useEffect(() => {
    if (!sessionSummaryVisible) return
    void qc.invalidateQueries({ queryKey: queryKeys.dashboard })
    void qc.invalidateQueries({ queryKey: ['timeline', 7] })
  }, [sessionSummaryVisible, qc])
  // delayed feedback (Butler & Roediger 2008): the "Correct these first"
  // restudy list blocks the queue until the learner dismisses it
  const corrections = session.data?.corrections ?? []
  const correctionsPending = !correctionsSeen && corrections.length > 0

  /** fold a graded recall into the card's successive-relearning state */
  const recordSr = useCallback((cardId: number, correct: boolean) => {
    const next = recordSrResult(srMap.current.get(cardId) ?? initialSrState(), correct)
    srMap.current.set(cardId, next)
    return next
  }, [])

  /**
   * Re-queue a card with SPACING (≥ 1 other card before the retry when the
   * queue has room) — successive relearning interleaves rather than repeats.
   * Returns the index the retry will be inserted at (for the undo buffer).
   */
  const requeueSpaced = useCallback(
    (card: CardRow): number => {
      const at = Math.min(queue.length, idx + 2)
      setQueue((q) => {
        const copy = [...q]
        copy.splice(Math.min(copy.length, idx + 2), 0, card)
        return copy
      })
      return at
    },
    [queue.length, idx],
  )

  const resetCardState = useCallback(() => {
    setRevealed(false)
    setConfidence(1)
    setTypeinValue('')
    setMcqPick(null)
    setClozeInput({})
    setSuggestedOralGrade(null)
    resetRecallTimer()
  }, [resetRecallTimer])

  const gradeMutation = useMutation({
    mutationFn: async (payload: { cardId: number; grade: Grade; confidence: Confidence }) => {
      const elapsedMs = readRecallTimeMs()
      gradeElapsedRef.current = elapsedMs
      return apiSend<ReviewResponse>('/api/review', 'POST', {
        ...payload,
        timeMs: elapsedMs,
        tzOffset: new Date().getTimezoneOffset(),
      })
    },
    onError: (err) => {
      // A failed grade leaves the same card on screen, which looks like nothing happened at all:
      // the person hears it (assertive) and sees it (the reported failure).
      announce(keys.t('l7.review.announce.failed'), 'assertive')
      reportWriteFailure(err, 'failure.what.grade')
    },
    onSuccess: (data, variables) => {
      if (!data.ok || !current) return
      // The response belongs to `variables.cardId`, not to whatever card is on screen by the time it
      // lands (#5677). A hands-free loop speaks for seconds before it posts, so the queue can have
      // moved: the grade then landed where it was sent, and carrying it over would write the
      // earlier card's schedule onto this one, store the earlier card for undo and skip a card.
      if (variables.cardId !== current.id) {
        console.warn(
          `[review] dropped a grade response for card ${variables.cardId}: card ${current.id} is on screen`,
        )
        return
      }
      // Haptic texture: a heavy beat for misses (attention), light for passes.
      if (variables.grade === 1) hapticHeavy()
      else hapticLight()
      const prevSr = srMap.current.get(variables.cardId)
      const wasMistake = variables.grade === 1
      const sr = recordSr(variables.cardId, !wasMistake)
      // successive relearning: a correct recall still re-queues (without
      // draining energy) while the criterion is unmet
      const requeue = wasMistake || needsAnotherRecall(sr, srCriterion)
      const merged = mergeGradedCard(current, data)
      if (merged.refused) {
        // The response names a different card than the one it would be merged into. Nothing of it
        // is written here: no merge, no undo entry, no advance.
        console.warn(
          `[review] refused a grade response for card ${merged.responseCardId}: card ${merged.expectedCardId} is on screen`,
        )
        return
      }
      const updatedCard: CardRow = merged.card
      const requeuedAt = requeue ? requeueSpaced(updatedCard) : null
      setUndoStack((s) => [
        ...s,
        {
          card: current,
          preReview: data.preReview,
          revlogId: data.revlogId,
          prevSr,
          wasMistake,
          requeuedAt,
          gradedIdx: idx,
        },
      ])
      if (wasMistake) setEnergy((e) => applyMistake(e))
      // delayed feedback: the grade was committed without seeing the answer —
      // track it so the summary can promise the corrections session
      if (current.blind) {
        setBlindGraded((ids) => (ids.includes(variables.cardId) ? ids : [...ids, variables.cardId]))
      }
      setResults((r) => [
        ...r,
        {
          cardId: variables.cardId,
          grade: variables.grade,
          intervalDays: data.intervalDays,
          xp: data.xp,
          confidence: variables.confidence,
        },
      ])
      // World economy: verify the review server-side (anti-cheat) and mint
      // Study Coins when it passes. Fire-and-forget — a failure must never
      // block or slow the review loop; the world page surfaces the balance.
      void apiSend<{ valid: boolean; coinsAwarded: number }>('/api/world/verify/review', 'POST', {
        cardId: variables.cardId,
        elapsedMs: gradeElapsedRef.current,
        rating: variables.grade,
        revlogId: data.revlogId,
      })
        .then((res) => {
          if (res?.valid && res.coinsAwarded > 0) {
            setWorldCoins((c) => c + res.coinsAwarded)
          }
        })
        .catch(() => undefined)
      if (data.hypercorrection?.isEligible && data.hypercorrection.prompt) {
        hapticHypercorrection()
        setHyperNotice({
          prompt: data.hypercorrection.prompt,
          contrastNote: data.hypercorrection.contrastNote || '',
        })
      } else if (variables.grade >= 3) {
        hapticLight()
      } else if (variables.grade === 2) {
        hapticMedium()
      } else {
        hapticWarning()
      }
      // The re-queued copy extends the queue, so a re-queue on the LAST card
      // must also extend the end check — otherwise the retry is dropped.
      const lastCard = idx + 1 >= queue.length + (requeue ? 1 : 0)
      const gradeLabel = keys.t(
        GRADES.find((entry) => entry.grade === variables.grade)?.labelKey ?? 'l7.review.grade.good',
      )
      if (lastCard) {
        announce(keys.t('l7.review.announce.done', { count: results.length + 1 }), 'polite')
      } else if (requeue) {
        announce(keys.t('l7.review.announce.gradedAgain', { grade: gradeLabel }), 'polite')
      } else {
        announce(
          keys.t('l7.review.announce.graded', {
            grade: gradeLabel,
            count: queue.length - idx - 1,
          }),
          'polite',
        )
      }
      resetCardState()
      void qc.invalidateQueries({ queryKey: queryKeys.decks })
      if (lastCard) setFinishedAt(Date.now())
      else setIdx((i) => i + 1)
    },
  })

  const undoMutation = useMutation({
    mutationFn: async (payload: { cardId: number; revlogId: number; preReview: PreReview }) =>
      apiSend<{ ok: boolean }>('/api/review/undo', 'POST', payload),
    onSuccess: (data) => {
      if (!data.ok || undoStack.length === 0) return
      const last = undoStack[undoStack.length - 1]!
      setUndoStack((s) => s.slice(0, -1))
      setResults((r) => r.slice(0, -1))
      // an undone grade is no longer committed — drop it from the blind set
      setBlindGraded((ids) => ids.filter((id) => id !== last.card.id))
      if (last.prevSr) srMap.current.set(last.card.id, last.prevSr)
      else srMap.current.delete(last.card.id)
      if (last.wasMistake) setEnergy((e) => Math.min(MAX_ENERGY, e + 1))
      setQueue((q) => {
        const copy = [...q]
        // remove the re-queued copy this grade inserted (spaced insert, with
        // a trailing-copy fallback for stacks graded before spacing existed)
        if (
          last.requeuedAt !== null &&
          last.requeuedAt < copy.length &&
          copy[last.requeuedAt]?.id === last.card.id
        ) {
          copy.splice(last.requeuedAt, 1)
        } else if (last.requeuedAt !== null && copy[copy.length - 1]?.id === last.card.id) {
          copy.pop()
        }
        if (last.gradedIdx < copy.length) {
          copy[last.gradedIdx] = last.card
        } else {
          copy.push(last.card)
        }
        return copy
      })
      setIdx(last.gradedIdx)
      resetCardState()
      setFinishedAt(null)
      void qc.invalidateQueries({ queryKey: queryKeys.decks })
      // Undo rewrites revlog history — the dashboard due/XP/streak aggregates
      // must refetch alongside the deck list.
      void qc.invalidateQueries({ queryKey: queryKeys.dashboard })
    },
    // The undo did not land, so the grade is still committed: say so instead of
    // letting the button look like it worked.
    onError: (err) => reportWriteFailure(err, 'failure.what.undo'),
  })

  const handleOralRecall = useCallback(async () => {
    if (oralListening || !current) return
    setOralListening(true)
    try {
      const transcript = await listenForSpeech(6000)
      if (transcript.trim()) {
        const cardContent =
          typeof current.content === 'object' && current.content
            ? (current.content as Record<string, unknown>)
            : null
        const rawBack =
          cardContent?.back ??
          (cardContent?.basic as Record<string, unknown> | undefined)?.back ??
          (cardContent?.typein as { acceptedAnswers?: string[] } | undefined)
            ?.acceptedAnswers?.[0] ??
          ''
        const expected = String(rawBack)
        const evalResult = evaluateSpokenAnswer(transcript, expected)
        setSuggestedOralGrade({ grade: evalResult.grade, spoken: transcript })
        setRevealed(true)
      }
    } finally {
      setOralListening(false)
    }
  }, [oralListening, current])

  const commit = useCallback(
    (grade: Grade) => {
      if (!current || gradeMutation.isPending) return
      const elapsed = readRecallTimeMs()
      gradeMutation.mutate({ cardId: current.id, grade, confidence })

      // Background cognitive telemetry & flow-state monitoring (Yerkes-Dodson DDA)
      void reportLoad(apiSend, {
        cardId: current.id,
        responseLatencyMs: elapsed,
        results,
      }).then((alert) => {
        if (alert) setFlowAlert(alert)
      })
    },
    [current, gradeMutation, confidence, readRecallTimeMs, results],
  )

  // Practice-engine exercise cards are graded AND recorded by the practice
  // endpoint (same executeReview pipeline) — the session only advances here,
  // mirroring gradeMutation's bookkeeping (no undo: there is no preReview).
  const advanceAfterExercise = useCallback(() => {
    if (!current || !exerciseResult) return
    const { result, review } = exerciseResult
    const wasMistake = !result.pending && result.grade === 1
    const sr = recordSr(current.id, !wasMistake)
    const requeue = wasMistake || needsAnotherRecall(sr, srCriterion)
    if (requeue) {
      if (wasMistake) setEnergy((e) => applyMistake(e))
      requeueSpaced(current)
    }
    if (review) {
      const intervalDays = Math.max(
        0,
        Math.round((new Date(review.due).getTime() - Date.now()) / 86_400_000),
      )
      setResults((r) => [
        ...r,
        {
          cardId: current.id,
          grade: result.grade,
          intervalDays,
          xp: review.xpEarned,
          // Exercise-graded cards have no separate confidence prompt; treat as
          // uncertain so the calibration radar only counts honest JOL trials.
          confidence: 0,
        },
      ])
    }
    setExerciseResult(null)
    resetCardState()
    void qc.invalidateQueries({ queryKey: queryKeys.decks })
    if (idx + 1 >= queue.length + (requeue ? 1 : 0)) setFinishedAt(Date.now())
    else setIdx((i) => i + 1)
  }, [
    current,
    exerciseResult,
    idx,
    queue.length,
    resetCardState,
    recordSr,
    requeueSpaced,
    srCriterion,
  ])

  // Commute mode: wake lock management
  useEffect(() => {
    // The sentinel is an object with release(), not a function. `cancelled`
    // covers cleanup running before the lock request resolves.
    let cancelled = false
    let wakeLock: WakeLockSentinel | null = null
    if (mode === 'commute' && started) {
      void acquireWakeLock().then((lock) => {
        if (cancelled) void lock?.release().catch(() => undefined)
        else wakeLock = lock
      })
    }
    return () => {
      cancelled = true
      void wakeLock?.release().catch(() => undefined)
      stopSpeaking()
    }
  }, [mode, started])

  // The hands-free loop's identity (#5677). Every decision the loop makes after an await is read
  // from these refs, never from its own closure: a closure answers with the world as it was when
  // the loop captured the card, which is exactly how a spoken grade for one card used to land on
  // another. `voiceLoopWorldRef` holds what the ticket needs; `voiceLoopTokenRef` holds whose loop
  // is allowed to act.
  const voiceLoopTokenRef = useRef(0)
  const voiceLoopWorldRef = useRef<{
    currentCardId: number | null
    sessionActive: boolean
    gradePending: boolean
  }>({ currentCardId: null, sessionActive: false, gradePending: false })
  useEffect(() => {
    voiceLoopWorldRef.current = {
      currentCardId: current?.id ?? null,
      sessionActive: started && finishedAt === null,
      gradePending: gradeMutation.isPending,
    }
  }, [current?.id, started, finishedAt, gradeMutation.isPending])
  // A loop still speaking when the card changes, the mode changes or the session ends has to stop
  // where it is: bumping the token takes its authority away, and every check below then sees a
  // token that is no longer live. The deps are primitives on purpose - this cleanup must run on a
  // real change, not on a re-render.
  useEffect(() => {
    return () => {
      voiceLoopTokenRef.current += 1
    }
  }, [current?.id, mode, finishedAt])

  /** Whether the loop holding `token` may still speak about, or grade, the card it captured. */
  const voiceLoopMayAct = useCallback((token: number, cardId: number) => {
    const world = voiceLoopWorldRef.current
    return voiceLoopMayWrite({
      token,
      liveToken: voiceLoopTokenRef.current,
      cardId,
      currentCardId: world.currentCardId,
      sessionActive: world.sessionActive,
      gradePending: world.gradePending,
    })
  }, [])

  // Hands-free voice review loop for commute mode
  const runVoiceReviewForCurrentCard = useCallback(
    async (card: CardRow) => {
      if (!card) return
      // Taking the token is what keeps two loops from talking at once: a loop still in flight when
      // this one starts finds its token replaced at its next check and returns without a word.
      const token = voiceLoopTokenRef.current + 1
      voiceLoopTokenRef.current = token
      const live = () => voiceLoopMayAct(token, card.id)
      setIsListening(false)
      setSpeechFeedback(keys.t('l7.review.voice.reading'))
      try {
        // Hands-free review reads the card aloud, so a formula must be spoken as its source and not
        // as delimiters: `$x^2$` said out loud is "dollar x caret two dollar".
        const promptText = plainMathText(getCardVoicePrompt(card))
        await speakText(promptText)
        if (!live()) return

        playChime('listen')
        setIsListening(true)
        setSpeechFeedback(keys.t('l7.review.voice.listening'))

        const spoken = await listenForSpeech(6000)
        setIsListening(false)
        // Six seconds of open mic is long enough for the person to grade, advance or end the
        // session; the loop's card is only still its own if the ticket says so.
        if (!live()) return

        if (!spoken || spoken.trim().length === 0) {
          setSpeechFeedback(keys.t('l7.review.voice.noAnswer'))
          return
        }

        setSpeechFeedback(keys.t('l7.review.voice.heard', { answer: spoken }))
        const expectedText = getCardVoiceAnswer(card) || 'done'

        const evalRes = await apiSend<{
          ok: boolean
          grade: Grade
          pass: boolean
          feedback: string
          score: number
        }>('/api/audio/grade', 'POST', {
          expected: expectedText,
          spoken,
        })
        if (!live()) return

        if (evalRes.ok) {
          playChime(evalRes.pass ? 'success' : 'fail')
          setSpeechFeedback(evalRes.feedback)
          await speakText(
            evalRes.pass
              ? keys.t('l7.review.voice.correct')
              : keys.t('l7.review.voice.answerIs', { answer: plainMathText(expectedText) }),
          )
          // The last check, immediately before the write: the card on screen, the session and the
          // manual grade path have all had seconds to move since this loop captured its card, and a
          // grade posted now would be written for a card the person has already left.
          if (!live()) {
            console.warn(
              `[review] dropped a spoken grade for card ${card.id}: it is no longer the card on screen`,
            )
            return
          }
          gradeMutation.mutate({
            cardId: card.id,
            grade: evalRes.grade,
            confidence: 1,
          })
        }
      } catch {
        setIsListening(false)
        setSpeechFeedback(keys.t('l7.review.voice.error'))
      }
    },
    // Every line the loop speaks or shows comes from `keys.t`, so the callback has to rebuild when
    // the language does. Without it the feedback stayed in whatever language the loop started in.
    // `mutate` and the translator are stable, so the callback keeps its identity across the
    // re-renders this loop causes and the effect below does not restart it on every state change.
    [gradeMutation.mutate, keys, voiceLoopMayAct],
  )

  useEffect(() => {
    if (
      mode === 'commute' &&
      started &&
      current &&
      commuteAutoPlay &&
      !finishedAt &&
      !correctionsPending
    ) {
      const timer = setTimeout(() => {
        void runVoiceReviewForCurrentCard(current)
      }, 500)
      return () => clearTimeout(timer)
    }
  }, [
    mode,
    started,
    current?.id,
    commuteAutoPlay,
    finishedAt,
    correctionsPending,
    runVoiceReviewForCurrentCard,
  ])

  const reveal = useCallback(() => setRevealed(true), [])

  // keyboard (spec 10.93): the fixed set lives in ./keymap, so the keys and the buttons run the same
  // handlers and cannot drift. A text field keeps its own Enter; the resolver stands down there.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!current) return
      if (current.type === 'exercise') return // the exercise owns its own controls
      const inTextField =
        e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement
      if (inTextField && e.key === 'Enter') {
        e.preventDefault()
        if (!revealed) {
          // delayed feedback: no reveal — the learner commits a grade blind
          if (!current.blind) reveal()
        } else {
          // Enter commits the typed answer for typein AND cloze/multi-blank
          // cards — the shared core evaluator decides, never a hardcoded
          // Again. Committing stays disabled while the input is empty.
          const input = current.content.cloze ? clozeInput : typeinValue
          if (!answerInputHasText(input)) return
          commit(isCardAnswerCorrect(current.content, input) ? 3 : 1)
        }
        return
      }
      const action = resolveReviewKey({
        key: e.key,
        revealed,
        blind: Boolean(current.blind),
        exerciseCard: Boolean(current.content.exercise),
        correctionsPending: Boolean(correctionsPending),
        blocked: keysBlocked,
        referenceOpen: keyReferenceOpen,
        hasUndo: undoStack.length > 0,
        target: inTextField ? 'text' : 'other',
      })
      if (!action) return
      e.preventDefault()
      if (action.kind === 'reveal') reveal()
      else if (action.kind === 'grade') commit(action.grade)
      else if (action.kind === 'reference') setKeyReferenceOpen(action.open)
      else if (action.kind === 'undo') {
        const last = undoStack[undoStack.length - 1]
        if (!last) return
        undoMutation.mutate({
          cardId: last.card.id,
          revlogId: last.revlogId,
          preReview: last.preReview,
        })
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [
    current,
    revealed,
    correctionsPending,
    commit,
    reveal,
    undoStack,
    typeinValue,
    clozeInput,
    keysBlocked,
    keyReferenceOpen,
    undoMutation,
  ])

  useEffect(() => {
    if (revealed) inputRef.current?.blur()
  }, [revealed])

  const stats = useMemo(() => {
    const total = results.length
    const correct = results.filter((r) => r.grade > 1).length
    return {
      total,
      correct,
      accuracy: total ? Math.round((correct / total) * 100) : 0,
      xp: results.reduce((a, r) => a + r.xp, 0),
    }
  }, [results])

  // GSAP count-ups (per-page GSAP mandate): each ref attaches to a summary
  // span rendering ONLY its number. The hook rewrites `textContent` in a
  // client effect (motionOK-gated; SSR/tests keep the static final number),
  // re-running whenever the value changes — which is exactly when the summary
  // mounts and its spans exist.
  const reviewedCountRef = useGsapCountUp(stats.total)
  const accuracyCountRef = useGsapCountUp(stats.accuracy)
  const xpCountRef = useGsapCountUp(stats.xp)

  // Audit S5: SessionResult[] (per-card grade/interval) was previously
  // discarded by the summary. Dedupe by card keeping the LAST grade (retries
  // refine the outcome), misses first — feeds the "This session's cards" recap.
  const recap = useMemo(() => {
    const byCard = new Map<number, SessionResult>()
    for (const r of results) byCard.set(r.cardId, r)
    const rows = [...byCard.values()]
    const missed = rows.filter((r) => r.grade === 1)
    const passed = rows.filter((r) => r.grade > 1)
    const ordered = [...missed, ...passed]
    return {
      rows: ordered.slice(0, RECAP_CAP),
      hidden: Math.max(0, ordered.length - RECAP_CAP),
      missedCount: missed.length,
    }
  }, [results])

  /** Card rows seen this session (for the recap's front snippets). */
  const cardsById = useMemo(
    () => new Map<number, CardRow>(queue.map((c) => [c.id, c] as const)),
    [queue],
  )

  /**
   * Cognitive-load readout for the summary meter, derived ONLY from recorded
   * session events — the previous hardcoded `intrinsicLoad={35}` /
   * `extraneousLoad={10}` inputs were fabricated psychometrics (audit S8).
   * Mapping (shares of graded reviews; documented, no fake precision):
   *  - intrinsic: Again/Hard retrievals — the material genuinely demanded effort.
   *  - germane: clean recalls (grade ≥ 3) — the consolidation work.
   *  - extraneous: friction — re-attempted cards plus blind grades (feedback
   *    withheld). The carried-over corrections restudy list is deliberately NOT
   *    folded in: those reviews belong to the previous session's revlog, and
   *    mixing sessions would re-introduce fake precision.
   * intrinsic and germane partition the session; extraneous overlaps them by
   * nature (a re-attempt is also an effortful retrieval), so the meter's bars
   * read as independent shares, not a strict decomposition. totalLoad is the
   * demand side (intrinsic + extraneous). Null for an empty session (the call
   * site also guards on `stats.total > 0`).
   */
  const loadReadout = useMemo(() => {
    const total = stats.total
    if (total === 0) return null
    const effortful = results.filter((r) => r.grade === 1 || r.grade === 2).length
    const clean = results.filter((r) => r.grade >= 3).length
    const uniqueCards = new Set(results.map((r) => r.cardId)).size
    const retries = results.length - uniqueCards
    const pct = (n: number) => Math.round((n / total) * 100)
    const extraneous = pct(retries + blindGraded.length)
    return {
      intrinsicLoad: pct(effortful),
      germaneLoad: pct(clean),
      extraneousLoad: extraneous,
      totalLoad: Math.min(100, pct(effortful) + extraneous),
    }
  }, [results, stats.total, blindGraded.length])

  /**
   * Real metacognitive calibration for THIS session, derived from the
   * confidence rating the user attached to every graded review (revlog
   * persists the same 0/1 signal). Fewer than 5 confidence-rated trials →
   * the radar stays hidden: a Brier/gamma readout on tiny samples is
   * noise dressed as insight.
   */
  const calibrationReport = useMemo(() => {
    const trials = results.map((r) => ({
      cardId: r.cardId,
      // Same mapping the server/MCP parity uses for stored confidence.
      confidence: r.confidence === 1 ? 0.9 : 0.35,
      outcome: r.grade > 1 ? 1 : 0,
    }))
    if (trials.length < 5) return null
    return evaluateMetacognitiveProfile(trials)
  }, [results])

  // ─── Setup screen ───
  const deckCount = (decksData?.decks ?? []).length
  const setupDue = (decksData?.decks ?? [])
    .filter((d) =>
      multiDeckMode ? selectedDeckIds.includes(d.id) : deckId === null || d.id === deckId,
    )
    .reduce((acc, d) => acc + d.due, 0)
  if (!started) {
    return (
      // Entrance: header (beat 0) and the setup panel (beat 1) rise + fade on
      // the clay spring (motion law: transform/opacity only, gated by
      // `motionOK`). This screen CAN render on the server, so it uses the
      // SSR-safe MotionSurface (final state in the HTML; animation client-only) —
      // never a hidden initial state.
      <div className="space-y-4">
        <MotionSurface id="review.panel">
          <PageHeader title={t('l7.review.title')} />
        </MotionSurface>
        {/* Audit R-setup: the dense one-panel mix is now three labeled groups
            (deck selection → session mode → length & options) with the primary
            CTA isolated full-width below and Audio Digest / Workload demoted to
            a ghost secondary row. Handlers and state are byte-identical. */}
        <MotionSurface id="review.panel" delayS={staggerDelay(1)} className="panel space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-lg font-semibold">
                {deckCount === 0
                  ? t('l7.review.setup.noDecks.title')
                  : t('l7.review.setup.due', { count: setupDue })}
              </p>
              <p className="text-sm text-secondary">
                {deckCount === 0
                  ? t('l7.review.setup.noDecks.body')
                  : setupDue > 0
                    ? t('l7.review.setup.pick')
                    : t('l7.review.setup.practiceAhead')}
              </p>
            </div>
            {deckCount === 0 ? (
              <Link
                href="/decks"
                className="btn inline-flex items-center [@media(pointer:coarse)]:min-h-11"
              >
                {t('l7.review.setup.goToDecks')}
              </Link>
            ) : (
              <Button variant="primary" onClick={() => setStarted(true)}>
                <Zap className="h-4 w-4" /> {t('l7.review.start')}
              </Button>
            )}
          </div>
          <section className="space-y-3" aria-label={t('l7.review.deckSelection')}>
            <SectionHeader
              icon={Layers}
              title={t('l7.review.deckSelection')}
              action={
                <button
                  type="button"
                  onClick={() => {
                    setMultiDeckMode(!multiDeckMode)
                    if (!multiDeckMode && deckId !== null) {
                      setSelectedDeckIds([deckId])
                    }
                  }}
                  className="inline-flex min-h-6 items-center text-xs font-medium text-ac-text hover:underline focus-visible:ring-2 focus-visible:ring-(--ac-strong) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg) focus-visible:outline-none rounded [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:px-2"
                >
                  {multiDeckMode ? t('l7.review.interleave.off') : t('l7.review.interleave.on')}
                </button>
              }
            />
            {!multiDeckMode ? (
              <div className="flex flex-wrap gap-2">
                <button
                  onClick={() => setDeckId(null)}
                  aria-pressed={deckId === null}
                  className={`rounded-lg border px-3 py-2 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-(--ac-strong) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg) focus-visible:outline-none [@media(pointer:coarse)]:min-h-11 ${
                    deckId === null
                      ? 'border-indigo-500 bg-indigo-600/10 text-indigo-300'
                      : 'border-neutral-200 text-neutral-600 hover:bg-neutral-100 dark:border-(--hub-border) dark:text-secondary dark:hover:bg-(--hub-panel-2)'
                  }`}
                >
                  📚 {t('l7.review.allDecks')}
                  <span className="ms-2 text-xs text-tertiary">
                    {t('l7.review.dueCount', {
                      count: (decksData?.decks ?? []).reduce((acc, d) => acc + d.due, 0),
                    })}
                  </span>
                </button>
                {(decksData?.decks ?? []).map((d) => (
                  <button
                    key={d.id}
                    onClick={() => setDeckId(d.id)}
                    aria-pressed={deckId === d.id}
                    className={`rounded-lg border px-3 py-2 text-sm transition-colors focus-visible:ring-2 focus-visible:ring-(--ac-strong) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg) focus-visible:outline-none [@media(pointer:coarse)]:min-h-11 ${
                      deckId === d.id
                        ? 'border-indigo-500 bg-indigo-600/10 text-indigo-300'
                        : 'border-neutral-200 text-neutral-600 hover:bg-neutral-100 dark:border-(--hub-border) dark:text-secondary dark:hover:bg-(--hub-panel-2)'
                    }`}
                  >
                    {d.emoji} {d.name}
                    <span className="ms-2 text-xs text-tertiary">
                      {t('l7.review.dueCount', { count: d.due })}
                    </span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex flex-wrap gap-2">
                  {(decksData?.decks ?? []).map((d) => {
                    const isSelected = selectedDeckIds.includes(d.id)
                    return (
                      <button
                        key={d.id}
                        type="button"
                        aria-pressed={isSelected}
                        onClick={() => {
                          setSelectedDeckIds((prev) =>
                            isSelected ? prev.filter((id) => id !== d.id) : [...prev, d.id],
                          )
                        }}
                        className={`rounded-lg border px-3 py-2 text-sm transition-colors ${
                          isSelected
                            ? 'border-indigo-500 bg-indigo-600/20 text-ac-text font-medium'
                            : 'border-neutral-200 text-neutral-600 hover:bg-neutral-100 dark:border-(--hub-border) dark:text-secondary dark:hover:bg-(--hub-panel-2)'
                        }`}
                      >
                        {isSelected ? '✓ ' : ''}
                        {d.emoji} {d.name}
                        <span className="ms-2 text-xs text-tertiary">
                          {t('l7.review.dueCount', { count: d.due })}
                        </span>
                      </button>
                    )
                  })}
                </div>
                <p className="text-xs text-tertiary">
                  {selectedDeckIds.length > 1
                    ? t('l7.review.interleave.many', { count: selectedDeckIds.length })
                    : t('l7.review.interleave.hint')}
                </p>
              </div>
            )}
          </section>

          {/* RH-001: the review heatmap sits under the deck picker. A streak is worth seeing
              before a session is chosen, not after it — the component fetches its own range. */}
          <ReviewHeatmap />

          {/* Advanced options live behind one disclosure so the start path is short. The summary
              always states what the session will do. Handlers and state are unchanged. */}
          <details className="group/opts rounded-xl border border-neutral-200 dark:border-(--hub-border)">
            <summary className="[@media(pointer:coarse)]:min-h-11 flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-semibold [&::-webkit-details-marker]:hidden">
              <span className="flex items-center gap-2">
                <Sliders className="h-4 w-4" aria-hidden />
                {t('l7.review.options')}
              </span>
              <span className="text-xs font-normal text-tertiary">
                {t('l7.review.options.summary', {
                  mode: t(`l7.review.mode.${mode}`),
                  limit,
                })}
                {speedDrillActive
                  ? ` · ${t('l7.review.speedDrill')} ${t('l7.review.speedDrill.seconds', { secs: speedLimitSec })}`
                  : ''}
              </span>
            </summary>
            <div className="space-y-6 px-4 pb-4 pt-2">
              {/* Group 2 — session mode (audit R-setup) */}
              <section className="space-y-3" aria-label={t('l7.review.mode.section')}>
                <SectionHeader icon={Compass} title={t('l7.review.mode.section')} />
                <div className="flex flex-wrap gap-2">
                  {(['normal', 'pretest', 'cram', 'commute'] as const).map((m) => (
                    <Button
                      key={m}
                      onClick={() => setMode(m)}
                      aria-pressed={mode === m}
                      variant={mode === m ? 'secondary' : 'ghost'}
                    >
                      {t(`l7.review.mode.${m}`)}
                    </Button>
                  ))}
                </div>
                <p className="text-xs text-tertiary">
                  {mode === 'normal' && t('l7.review.mode.normal.hint')}
                  {mode === 'pretest' && t('l7.review.mode.pretest.hint')}
                  {mode === 'cram' && t('l7.review.mode.cram.hint')}
                  {mode === 'commute' && t('l7.review.mode.commute.hint')}
                </p>
              </section>

              {/* Group 3 — length & options: session size, retrieval criterion, speed drill */}
              <section className="space-y-3" aria-label={t('l7.review.length.aria')}>
                <SectionHeader icon={Sliders} title={t('l7.review.length.section')} />
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <div className="label mb-2">{t('l7.review.size')}</div>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={limit}
                      onChange={(e) => setLimit(Number(e.target.value))}
                      aria-label={t('l7.review.size.label')}
                      className="input"
                    />
                  </div>
                  <div>
                    <SelectField
                      label={
                        <>
                          {t('l7.review.setup.criterion')}{' '}
                          <span className="font-normal normal-case tracking-normal">
                            {t('l7.review.setup.criterion.hint')}
                          </span>
                        </>
                      }
                      value={srCriterion}
                      onChange={(e) => setSrCriterion(Number(e.target.value))}
                    >
                      {Array.from({ length: MAX_SR_CRITERION }, (_, i) => i + 1).map((n) => (
                        <option key={n} value={n}>
                          {n} —{' '}
                          {n === 1
                            ? t('l7.review.setup.criterion.one')
                            : t('l7.review.setup.criterion.many', { count: n })}
                        </option>
                      ))}
                    </SelectField>
                    <p className="mt-2 text-xs text-tertiary">{t('l7.review.setup.successive')}</p>
                  </div>
                </div>
                {/* Speed Drill sub-panel (unchanged handlers) */}
                <div className="rounded-lg border border-neutral-200 dark:border-(--hub-border) p-3 bg-white dark:bg-(--hub-panel)">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <Zap className="h-4 w-4 text-status-warning-text" />
                      <span className="text-sm font-medium">{t('l7.review.speedDrill')}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setSpeedDrillActive(!speedDrillActive)}
                      className={`rounded px-2.5 py-1 text-xs font-medium border transition-colors focus-visible:ring-2 focus-visible:ring-(--ac-strong) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg) focus-visible:outline-none [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:px-3 ${
                        speedDrillActive
                          ? 'border-amber-500 bg-amber-500/20 text-status-warning-text'
                          : 'border-neutral-300 dark:border-neutral-700 text-tertiary hover:text-secondary'
                      }`}
                    >
                      {speedDrillActive ? t('l7.review.enabled') : t('l7.review.disabled')}
                    </button>
                  </div>
                  <p className="text-xs text-tertiary mb-2">{t('l7.review.speedDrill.body')}</p>
                  {speedDrillActive && (
                    <div className="flex items-center gap-2 pt-1 border-t border-neutral-200 dark:border-(--hub-border) text-xs">
                      <span className="text-faint">{t('l7.review.timePerCard')}</span>
                      {[5, 8, 10, 15].map((s) => (
                        <button
                          key={s}
                          type="button"
                          onClick={() => setSpeedLimitSec(s)}
                          className={`rounded px-2 py-0.5 border focus-visible:ring-2 focus-visible:ring-(--ac-strong) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg) focus-visible:outline-none [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 inline-flex items-center justify-center ${
                            speedLimitSec === s
                              ? 'border-amber-500 bg-amber-500/20 text-status-warning-text font-bold'
                              : 'border-neutral-300 dark:border-neutral-700 text-faint'
                          }`}
                        >
                          {s}s
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </section>
            </div>
          </details>

          {/* Secondary row: Audio Digest / Workload are clearly not the main path */}
          <div className="flex flex-wrap items-center justify-center gap-3 border-t border-neutral-200 pt-4 dark:border-(--hub-border)">
            <Button
              variant="ghost"
              className="text-xs flex items-center gap-1.5"
              disabled={isPlayingDigest}
              onClick={async () => {
                setIsPlayingDigest(true)
                setDigestStatus(t('l7.review.digest.generating'))
                try {
                  const data = await apiGet<{
                    ok: boolean
                    script: { cues: Array<{ text: string; pauseMs: number }> }
                  }>(`/api/audio/digest?limit=15&minutes=5&deckId=${deckId ?? ''}`)
                  if (data.ok && data.script.cues.length > 0) {
                    setDigestStatus(t('l7.review.commute.playing'))
                    for (const cue of data.script.cues) {
                      if (cue.text && cue.text !== '...') {
                        await speakText(cue.text)
                      }
                      if (cue.pauseMs > 0) {
                        await new Promise((r) => setTimeout(r, cue.pauseMs))
                      }
                    }
                    setDigestStatus(t('l7.review.digest.complete'))
                  } else {
                    setDigestStatus(t('l7.review.digest.empty'))
                  }
                } catch {
                  setDigestStatus(t('l7.review.digest.failed'))
                } finally {
                  setIsPlayingDigest(false)
                }
              }}
            >
              <Headphones className="h-4 w-4 text-indigo-400" />
              {isPlayingDigest ? t('l7.review.digest.playing') : t('l7.review.digest.generate')}
            </Button>
            <Button
              variant="ghost"
              className="text-xs flex items-center gap-1.5"
              onClick={() => setShowWorkloadModal(true)}
            >
              <Sliders className="h-4 w-4 text-indigo-400" /> {t('l7.review.workload')}
            </Button>
            {digestStatus && <span className="text-xs text-faint">{digestStatus}</span>}
          </div>
        </MotionSurface>
        <WorkloadBalancerModal
          isOpen={showWorkloadModal}
          onClose={() => setShowWorkloadModal(false)}
          deckId={deckId ?? undefined}
        />
      </div>
    )
  }

  // ─── Session summary ───
  if (finishedAt !== null || (!current && results.length > 0)) {
    return (
      // Summary choreography: the `.celebrate` panel pops in (ClayPop —
      // client-state mount only, gated by `motionOK`), then the insight panels
      // follow in 40ms beats (MotionSurface, total <300ms; transform/opacity only).
      // This view never renders on the server (it requires client session
      // state), so the pop cannot mismatch SSR output.
      <div className="space-y-4">
        <MotionSurface id="review.panel">
          <PageHeader title={t('l7.review.summary.title')} />
        </MotionSurface>
        <ReviewCapNotice remainder={session.data?.cappedRemainder} />
        <ClayPop className="panel celebrate space-y-3">
          <div className="flex items-center gap-3">
            <Sparkles className="h-8 w-8 text-status-warning-text" />
            <div>
              {/* Stat numbers are count-up spans (GSAP mandate): each span
                  renders ONLY its number; the hook rewrites textContent
                  client-side (motionOK-gated), SSR keeps the static values. */}
              <div className="text-lg font-bold">
                {stats.correct} / <span ref={reviewedCountRef}>{stats.total}</span>{' '}
                {t('l7.review.summary.recalled')} (
                <span ref={accuracyCountRef}>{stats.accuracy}</span>%)
              </div>
              <div className="text-sm text-tertiary">
                +<span ref={xpCountRef}>{stats.xp}</span> {t('l7.review.summary.xp')}
              </div>
              {worldCoins > 0 && (
                <div className="text-xs text-status-warning-text">
                  +{worldCoins} {t('l7.review.summary.coins')}
                </div>
              )}
              {blindGraded.length > 0 && (
                <div className="text-xs text-status-warning-text">
                  {t('l7.review.summary.blindGraded', { count: blindGraded.length })}
                </div>
              )}
              {speedDrillActive && stats.total > 0 && (
                <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-status-warning-text">
                  <Zap className="h-3.5 w-3.5 text-status-warning-text" />
                  <span>
                    {t('l7.review.summary.speedSprint', {
                      cards: stats.total,
                      accuracy: stats.accuracy,
                      secs: speedLimitSec,
                    })}
                  </span>
                </div>
              )}
            </div>
          </div>
          {/* The action row used to be `flex gap-2` with no wrap, so at 390 the third action
              (Dashboard) sat 99px outside the viewport: clipped, unreachable, and it took the
              whole document sideways with it. It wraps now, and the exit is a kit button like
              the other two instead of a one-off link (#2273). */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              onClick={() => {
                setStarted(false)
                setFinishedAt(null)
                setResults([])
                setExerciseResult(null)
              }}
            >
              <RotateCcw className="h-4 w-4" /> {t('l7.review.summary.newSession')}
            </Button>
            <Button
              variant="ghost"
              className="flex items-center gap-1.5"
              onClick={() => setShowWorkloadModal(true)}
            >
              <Sliders className="h-4 w-4" /> {t('l7.review.summary.workloadForecast')}
            </Button>
            <Link
              href="/"
              className="btn-ghost inline-flex items-center gap-1.5 [@media(pointer:coarse)]:min-h-11"
            >
              <Home className="h-4 w-4" /> {t('l7.review.dashboard')}
            </Link>
          </div>
        </ClayPop>
        {/* Audit S5: per-card recap — the SessionResult[] collected during the
            session was previously discarded by the summary. Missed cards first
            (front snippet + the grade given), then clean recalls, capped with
            "+N more". GSAP scroll-reveal owns the row entrances; the framer
            MotionSurface owns only the panel (one animation owner per element). */}
        {stats.total > 0 && (
          <MotionSurface id="review.panel" delayS={staggerDelay(1)}>
            <SessionRecap recap={recap} cardsById={cardsById} />
          </MotionSurface>
        )}
        {/* #2275: a finished session used to be a ~2100px wall of telemetry - the recap, the
            load meter, the radar and the calibration card stacked after the result card, with
            nothing saying the numbers were there. The three panels now sit behind one disclosure
            that starts closed: the result and the per-card recap stay on screen, and the
            measurements are one tap away instead of a scroll. */}
        {stats.total > 0 ? (
          <details className="group/insights rounded-xl border border-neutral-200 dark:border-(--hub-border)">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-xl px-4 py-3 text-sm font-semibold [@media(pointer:coarse)]:min-h-11 [&::-webkit-details-marker]:hidden">
              <span>{t('l7.review.insights')}</span>
              <span className="text-xs font-normal text-tertiary">
                {t('l7.review.insights.hint')}
              </span>
            </summary>
            <div className="space-y-4 px-4 pb-4"></div>
          </details>
        ) : null}
        <WorkloadBalancerModal
          isOpen={showWorkloadModal}
          onClose={() => setShowWorkloadModal(false)}
          deckId={deckId ?? undefined}
        />
      </div>
    )
  }

  // ─── Session summary ───
  if (finishedAt !== null || (!current && results.length > 0)) {
    return (
      // Summary choreography: the `.celebrate` panel pops in (ClayPop —
      // client-state mount only, gated by `motionOK`), then the insight panels
      // follow in 40ms beats (MotionSurface, total <300ms; transform/opacity only).
      // This view never renders on the server (it requires client session
      // state), so the pop cannot mismatch SSR output.
      <div className="space-y-4">
        <MotionSurface id="review.panel">
          <PageHeader title={t('l7.review.summary.title')} />
        </MotionSurface>
        <ReviewCapNotice remainder={session.data?.cappedRemainder} />
        <ClayPop className="panel celebrate space-y-3">
          <div className="flex items-center gap-3">
            <Sparkles className="h-8 w-8 text-status-warning-text" />
            <div>
              {/* Stat numbers are count-up spans (GSAP mandate): each span
                  renders ONLY its number; the hook rewrites textContent
                  client-side (motionOK-gated), SSR keeps the static values. */}
              <div className="text-lg font-bold">
                {stats.correct} / <span ref={reviewedCountRef}>{stats.total}</span>{' '}
                {t('l7.review.summary.recalled')} (
                <span ref={accuracyCountRef}>{stats.accuracy}</span>%)
              </div>
              <div className="text-sm text-tertiary">
                +<span ref={xpCountRef}>{stats.xp}</span> {t('l7.review.summary.xp')}
              </div>
              {worldCoins > 0 && (
                <div className="text-xs text-status-warning-text">
                  +{worldCoins} {t('l7.review.summary.coins')}
                </div>
              )}
              {blindGraded.length > 0 && (
                <div className="text-xs text-status-warning-text">
                  {t('l7.review.summary.blindGraded', { count: blindGraded.length })}
                </div>
              )}
              {speedDrillActive && stats.total > 0 && (
                <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-amber-500/30 bg-amber-500/10 px-2.5 py-1 text-xs font-semibold text-status-warning-text">
                  <Zap className="h-3.5 w-3.5 text-status-warning-text" />
                  <span>
                    {t('l7.review.summary.speedSprint', {
                      cards: stats.total,
                      accuracy: stats.accuracy,
                      secs: speedLimitSec,
                    })}
                  </span>
                </div>
              )}
            </div>
          </div>
          {/* The action row used to be `flex gap-2` with no wrap, so at 390 the third action
              (Dashboard) sat 99px outside the viewport: clipped, unreachable, and it took the
              whole document sideways with it. It wraps now, and the exit is a kit button like
              the other two instead of a one-off link (#2273). */}
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              onClick={() => {
                setStarted(false)
                setFinishedAt(null)
                setResults([])
                setExerciseResult(null)
              }}
            >
              <RotateCcw className="h-4 w-4" /> {t('l7.review.summary.newSession')}
            </Button>
            <Button
              variant="ghost"
              className="flex items-center gap-1.5"
              onClick={() => setShowWorkloadModal(true)}
            >
              <Sliders className="h-4 w-4" /> {t('l7.review.summary.workloadForecast')}
            </Button>
            <Link
              href="/"
              className="btn-ghost inline-flex items-center gap-1.5 [@media(pointer:coarse)]:min-h-11"
            >
              <Home className="h-4 w-4" /> {t('l7.review.dashboard')}
            </Link>
          </div>
        </ClayPop>
        {/* Audit S5: per-card recap — the SessionResult[] collected during the
            session was previously discarded by the summary. Missed cards first
            (front snippet + the grade given), then clean recalls, capped with
            "+N more". GSAP scroll-reveal owns the row entrances; the framer
            MotionSurface owns only the panel (one animation owner per element). */}
        {stats.total > 0 && (
          <MotionSurface id="review.panel" delayS={staggerDelay(1)}>
            <SessionRecap recap={recap} cardsById={cardsById} />
          </MotionSurface>
        )}
        {/* Audit S8: the meter is fed ONLY honest, session-derived shares
            (loadReadout) — the fabricated intrinsic 35 / extraneous 10 inputs
            are gone; the zone/recommendation stay keyed to real accuracy. */}
        {stats.total > 0 && loadReadout && (
          <MotionSurface id="review.panel" delayS={staggerDelay(2)}>
            <CognitiveLoadMeter
              totalLoad={loadReadout.totalLoad}
              zone={
                stats.accuracy >= 80
                  ? 'optimal_flow'
                  : stats.accuracy <= 55
                    ? 'overload'
                    : 'underload'
              }
              germaneLoad={loadReadout.germaneLoad}
              intrinsicLoad={loadReadout.intrinsicLoad}
              extraneousLoad={loadReadout.extraneousLoad}
              recommendation={
                stats.accuracy >= 80
                  ? t('l7.review.load.optimal')
                  : stats.accuracy <= 55
                    ? t('l7.review.load.overload', { n: 10 })
                    : t('l7.review.load.moderate')
              }
            />
          </MotionSurface>
        )}
        {calibrationReport && (
          <MotionSurface id="review.panel" delayS={staggerDelay(3)}>
            <MetacognitionRadar
              brierScore={calibrationReport.brierScore}
              bias={calibrationReport.bias}
              status={calibrationReport.status}
              difficultyAdjustment={calibrationReport.difficultyAdjustment}
              guidance={calibrationReport.guidance}
              sampleSize={calibrationReport.sampleSize}
            />
          </MotionSurface>
        )}
        {calibration.data !== undefined && calibration.data.sampleSize > 0 && (
          <MotionSurface id="review.panel" delayS={staggerDelay(4)}>
            <MetacognitiveCalibrationCard
              initialJudgments={calibration.data.trials}
              deckName={deckId ? decksData?.decks?.find((d) => d.id === deckId)?.name : undefined}
              className="mt-4"
            />
          </MotionSurface>
        )}
        <WorkloadBalancerModal
          isOpen={showWorkloadModal}
          onClose={() => setShowWorkloadModal(false)}
          deckId={deckId ?? undefined}
        />
      </div>
    )
  }

  if (session.isLoading) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label={t('l7.review.session.building')}>
        <Skeleton className="h-9 w-48" />
        <div className="panel space-y-3">
          <Skeleton className="h-16 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-11 w-28" />
          <Skeleton className="h-11 w-28" />
          <Skeleton className="h-11 w-28" />
        </div>
      </div>
    )
  }

  // delayed feedback (Butler & Roediger 2008): the blind-graded misses of the
  // last 24h come first — even when nothing else in the deck is due
  if (correctionsPending) {
    return <CorrectionsScreen corrections={corrections} onDone={() => setCorrectionsSeen(true)} />
  }

  // A session that failed to load is not an empty deck: saying "no cards due" here
  // tells someone with hundreds of cards they are done for the day.
  if (session.isError) {
    return (
      <LoadFailure
        error={session.error}
        what="failure.what.reviewSession"
        onRetry={() => void session.refetch()}
      />
    )
  }

  if (!current) {
    return (
      <div className="space-y-4">
        <PageHeader title={t('l7.review.title')} />
        <ReviewCapNotice remainder={session.data?.cappedRemainder} />
        {/* An empty deck used to be one bare panel line with no next action: a dead end that
            read the same in both languages. It is the page header plus the kit empty state,
            with a way back to the decks screen (#2277). The muted body line needs its own
            catalog key, which is a catalog edit, so it is left out rather than typed in English. */}
        <EmptyState
          icon={<Layers className="h-6 w-6" aria-hidden />}
          title={t('l7.review.session.noCardsDue')}
          action={
            <Link
              href="/decks"
              className="btn-secondary inline-flex items-center [@media(pointer:coarse)]:min-h-11"
            >
              {t('l7.review.setup.goToDecks')}
            </Link>
          }
        />
      </div>
    )
  }

  // ─── Active card ───
  return (
    <div className="space-y-4">
      <MotionSurface id="review.panel">
        <PageHeader
          title={session.data?.course ? t('l7.review.session.mixed') : t('l7.review.title')}
          subtitle={
            session.data?.course
              ? session.data.course.title
              : session.data?.explicit
                ? `${t('l7.review.session.chosenCards')}${
                    session.data.earlyCount
                      ? ` ${t('l7.review.session.early', { count: session.data.earlyCount })}`
                      : ''
                  }`
                : undefined
          }
          actions={
            <div className="flex items-center gap-3 text-sm text-tertiary">
              <span>
                <bdi dir="ltr">
                  {idx + 1} / {queue.length}
                </bdi>
              </span>
              <EnergyBar energy={energy} />
            </div>
          }
        />
      </MotionSurface>

      {session.data?.course && session.data.teaching ? (
        <p className="text-xs text-tertiary">
          {session.data.teaching.systemId
            ? t('tch.session.system', {
                system: teachingCopy(
                  t,
                  systemCopyKey(session.data.teaching.systemId, 'label'),
                  session.data.teaching.systemLabel ?? '',
                ),
              })
            : t('tch.session.default')}
        </p>
      ) : null}

      <ReviewCapNotice remainder={session.data?.cappedRemainder} />

      {mode === 'commute' && (
        <MotionSurface
          id="review.panel"
          className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-indigo-500/30 bg-indigo-500/10 p-3 text-xs text-indigo-300"
        >
          <div className="flex items-center gap-2">
            <Headphones className="h-4 w-4 animate-pulse" />
            <span>
              <strong>{t('l7.review.commute.label')}</strong>{' '}
              {speechFeedback || t('l7.review.commute.ready')}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              onClick={() => {
                if (isListening) {
                  stopSpeaking()
                  setIsListening(false)
                } else if (current) {
                  void runVoiceReviewForCurrentCard(current)
                }
              }}
              className="flex items-center gap-1 text-xs py-1 px-2 border border-indigo-400/30"
            >
              <Mic
                className={`h-3.5 w-3.5 ${isListening ? 'text-danger-text animate-pulse' : ''}`}
              />
              {isListening ? 'Listening…' : t('l7.review.commute.speak')}
            </Button>
            <Button
              variant="ghost"
              onClick={() => setCommuteAutoPlay(!commuteAutoPlay)}
              className="text-xs py-1 px-2 border border-indigo-400/30"
            >
              {commuteAutoPlay ? t('l7.review.commute.pause') : t('l7.review.commute.resume')}
            </Button>
          </div>
        </MotionSurface>
      )}

      {/* Card commit transition (signature moment 2): on grade commit the
          outgoing card slides left + fades (≤200ms ease-out) and the next card
          slides in from the right — AnimatePresence mode="wait" keyed by card
          id, so exactly one card is ever mounted. Hydration-safe: the
          active-card view never renders on the server, and AnimatePresence
          `initial={false}` keeps the first card final-state. Gated: when
          `motionAllowed` is false the props become no-ops (instant swap).
          Logic untouched — this wraps the same panel; gradeMutation, undo and
          keyboard flow are byte-identical. */}
      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={current.id}
          initial={motionAllowed ? { opacity: 0, x: turn.enter } : false}
          animate={motionAllowed ? { opacity: 1, x: 0 } : undefined}
          exit={motionAllowed ? { opacity: 0, x: turn.exit } : undefined}
          transition={{ duration: duration.micro / 1000, ease: moveEase }}
        >
          <div className="panel min-h-[280px] space-y-4">
            <div className="flex flex-wrap gap-2 text-xs uppercase tracking-widest rtl:tracking-normal text-tertiary">
              <span className="rounded bg-neutral-100 px-1.5 py-0.5 dark:bg-(--hub-panel-2)">
                {REVIEW_FORMAT_KEYS[current.type]
                  ? t(REVIEW_FORMAT_KEYS[current.type])
                  : current.type}
              </span>
              <span className="rounded bg-neutral-100 px-1.5 py-0.5 dark:bg-(--hub-panel-2)">
                {t('l7.review.meta.reps', { count: current.reps })}
              </span>
              <span className="rounded bg-neutral-100 px-1.5 py-0.5 dark:bg-(--hub-panel-2)">
                {t('l7.review.meta.stability', {
                  days: formatNumber(
                    current.stability,
                    locale,
                    { maximumFractionDigits: 1 },
                    numerals,
                  ),
                })}
              </span>
            </div>

            {current.type === 'exercise' && current.content.exercise ? (
              <div className="space-y-3">
                <ExercisePractice
                  key={`${current.id}-${idx}`}
                  cardId={current.id}
                  exercise={current.content.exercise}
                  onAnswered={setExerciseResult}
                />
                {exerciseResult && (
                  <Button variant="primary" onClick={advanceAfterExercise}>
                    {t('l7.review.session.nextCard')}{' '}
                    <ArrowRight className="h-4 w-4 rtl:-scale-x-100" />
                  </Button>
                )}
              </div>
            ) : (
              <>
                {flowAlert && (
                  <div className="mb-3 flex items-center justify-between rounded-lg border border-sky-500/40 bg-sky-500/10 p-3 text-sm">
                    <div className="flex items-center gap-2">
                      <Zap className="h-4 w-4 text-status-info-text shrink-0" />
                      <div>
                        <span className="font-semibold text-status-info-text">
                          {t('l7.review.flowPacing')}
                        </span>
                        <p className="mt-0.5 text-xs text-strong">{flowAlert.message}</p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setFlowAlert(null)}
                      className="rounded px-2.5 py-1 text-xs text-status-info-text hover:bg-sky-500/20 focus-visible:ring-2 focus-visible:ring-(--ac-strong) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg) focus-visible:outline-none [@media(pointer:coarse)]:min-h-11 inline-flex items-center"
                    >
                      {t('l7.review.dismiss')}
                    </button>
                  </div>
                )}
                {hyperNotice && (
                  <div className="mb-3 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
                    {/* The title used to carry the citation inline, so an Arabic reader got
                        "التصحيح الميتاكوجنيتيف (Butterfield و Metcalfe)" — a bidi run that
                        reorders the parentheses and splits the name across two lines. The
                        citation is its own line, isolated LTR, where it cannot break the title. */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="font-semibold text-status-warning-text">
                          {t('l7.review.hypercorrection')}
                        </p>
                        <p dir="ltr" className="text-11 font-normal text-secondary rtl:text-end">
                          {t('l7.review.hypercorrection.cite', { year: '2008' })}
                        </p>
                      </div>
                      <button
                        onClick={() => setHyperNotice(null)}
                        /* 40px wide in Arabic: "إخفاء" at text-xs plus px-2 lands 4px under the
                           44px rule. The box is not widened, because widening it eats into the
                           heading's 227px and the English title needs both of its lines. The
                           hit area is grown instead, 2px past each edge, by a pseudo-element
                           that is part of the button and takes no layout space. */
                        className="relative shrink-0 rounded text-xs font-medium text-status-warning-text after:absolute after:inset-y-0 after:-end-0.5 after:-start-0.5 after:content-[''] hover:text-status-warning-strong focus-visible:ring-2 focus-visible:ring-(--ac-strong) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg) focus-visible:outline-none [@media(pointer:coarse)]:min-h-11 inline-flex items-center [@media(pointer:coarse)]:px-2"
                      >
                        {t('l7.review.dismiss')}
                      </button>
                    </div>
                    {/* Body copy in the strong text token: amber-200/90 is a dark-mode colour and on the cream panel it was almost invisible, on the one block a reader is meant to read carefully. */}
                    <p className="mt-1 text-xs text-strong">{hyperNotice.prompt}</p>
                    <p className="mt-1 text-xs italic text-secondary">{hyperNotice.contrastNote}</p>
                  </div>
                )}
                {speedDrillActive && (
                  <div className="mb-3 rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5">
                    <div className="flex items-center justify-between text-xs font-semibold text-status-warning-text">
                      <span className="flex items-center gap-1.5">
                        <Zap className="h-3.5 w-3.5 text-status-warning-text" />{' '}
                        {t('l7.review.speedDrill.banner')}
                      </span>
                      <span className="font-mono text-sm">
                        {t('l7.review.speedDrill.seconds', { secs: speedSecondsLeft })}
                      </span>
                    </div>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
                      <div
                        className={`h-full transition-[width] duration-1000 ${
                          speedSecondsLeft > 4
                            ? 'bg-emerald-500'
                            : speedSecondsLeft > 2
                              ? 'bg-amber-500'
                              : 'bg-rose-500'
                        }`}
                        style={{
                          width: `${Math.min(100, (speedSecondsLeft / speedLimitSec) * 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                )}
                {/* PNT-001.2: the note is on demand and only after the answer. It is not
                    mounted at all in the question phase, so it cannot leak. */}
                {revealed ? <CardNoteDisclosure cardId={current.id} /> : null}

                <CardFront
                  card={current}
                  revealed={revealed}
                  typeinValue={typeinValue}
                  setTypeinValue={setTypeinValue}
                  mcqPick={mcqPick}
                  setMcqPick={setMcqPick}
                  clozeInput={clozeInput}
                  setClozeInput={setClozeInput}
                  inputRef={inputRef}
                />

                <div className="flex flex-wrap items-center gap-2 pt-2">
                  {!revealed && !current.blind ? (
                    <>
                      <Button variant="primary" onClick={reveal} aria-keyshortcuts="Space">
                        <Eye className="h-4 w-4" /> {t('l7.review.reveal')}
                      </Button>
                      {/* The key hint used to live inside the button label, so the primary
                          action read "Reveal space" and in Arabic it was an English word
                          in the middle of the one button that matters. It is a hint, so it
                          renders as one. */}
                      {/* Mono only for a Latin label: `font-mono` resolves to a Latin-only face,
                          so Arabic "مسافة" was shaped across two fonts and the word came out with
                          a gap inside it. The hint is a word in Arabic, not a keycap. */}
                      {!keyHintsDismissed && (
                        <kbd className="rounded border border-neutral-200 px-1.5 py-0.5 font-mono text-11 text-tertiary rtl:font-sans dark:border-(--hub-border)">
                          {t('l7.review.key.space')}
                        </kbd>
                      )}
                      <Button
                        variant={oralListening ? 'danger' : 'ghost'}
                        className="min-h-11 min-w-11"
                        onClick={() => void handleOralRecall()}
                        title={t('l7.review.oral.title')}
                      >
                        <Mic className="h-4 w-4" />
                        {oralListening
                          ? t('l7.review.oral.listening')
                          : t('l7.review.oral.sayAloud')}
                      </Button>
                    </>
                  ) : (
                    /* Signature moment: grade buttons stagger in on reveal (40ms
                   steps, capped <300ms, gated by the motion capability inside MotionSurface).
                   The surface remounts each time the reveal branch flips, so
                   the cascade plays once per reveal; commit logic untouched. */
                    /* Four grades, four equal columns at every phone width. The row used to be a
                       wrapping flex line, so it fit 3 + 1 in English ("Easy" alone under a hole)
                       and all 4 in Arabic, where the labels are shorter: the same control in two
                       different shapes, chosen by label length (#2262). */
                    <MotionSurface id="review.grades" className="grid grid-cols-4 gap-2">
                      {GRADES.map((g, gradeIdx) => {
                        const nextInterval = current.intervals?.[g.grade]
                        const nextLabel = nextInterval
                          ? formatIntervalParts(nextInterval, t)
                          : current.previews?.[g.grade]
                        const isSuggested = suggestedOralGrade?.grade === g.grade
                        return (
                          <MotionItem key={g.grade} index={gradeIdx} className="min-w-0">
                            <Button
                              variant="bare"
                              className={`${g.color} w-full flex-col items-center justify-center gap-0.5 px-1 py-2 text-white ${isSuggested ? 'ring-2 ring-amber-400 ring-offset-2' : ''}`}
                              onClick={() => commit(g.grade)}
                              disabled={gradeMutation.isPending}
                            >
                              <span className="flex items-baseline justify-center gap-1 text-sm font-semibold">
                                {t(g.labelKey)}
                                {!keyHintsDismissed && (
                                  <span className="text-[10px] font-normal opacity-70">
                                    {g.grade}
                                  </span>
                                )}
                              </span>
                              {nextLabel && !current.blind && (
                                <span className="text-[11px] font-normal opacity-90">
                                  {nextLabel}
                                </span>
                              )}
                            </Button>
                          </MotionItem>
                        )
                      })}
                    </MotionSurface>
                  )}
                  <Button variant="ghost" onClick={() => setWhyDueOpen(true)}>
                    {t('l6.explain.open')}
                  </Button>
                  {suggestedOralGrade && (
                    <div className="mt-1 flex w-full items-center gap-1.5 text-xs text-status-warning-text">
                      <Sparkles className="h-3.5 w-3.5" />
                      <span>
                        {t('l7.review.oral.spoken', { spoken: suggestedOralGrade.spoken })}
                      </span>
                    </div>
                  )}
                  {current.blind && !revealed && (
                    <span
                      className="text-xs text-status-warning-text"
                      title={t('l7.review.blind.title')}
                    >
                      {t('l7.review.blind.chip')}
                    </span>
                  )}
                  {/* The confidence control gets its own line, as one labelled segmented control.
                      It used to sit at the end of this row behind `ms-auto`, so at phone width it
                      landed on its own line pushed right, detached from the actions it qualifies,
                      and its selected state was a filled block beside plain text (#2267). */}
                  <div className="flex w-full flex-wrap items-center gap-2 pt-1">
                    <span className="text-xs text-tertiary">{t('l7.review.confidence')}</span>
                    <div
                      role="group"
                      aria-label={t('l7.review.confidence')}
                      className="inline-flex overflow-hidden rounded-lg border border-neutral-200 dark:border-(--hub-border)"
                    >
                      <button
                        type="button"
                        aria-pressed={confidence === 1}
                        onClick={() => setConfidence(1)}
                        className={`inline-flex flex-1 basis-24 items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium transition-colors [@media(pointer:coarse)]:min-h-11 ${confidence === 1 ? 'bg-emerald-600/15 text-status-success-text' : 'text-tertiary hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)'}`}
                      >
                        <Check className="h-3 w-3" /> {t('l7.review.sure')}
                      </button>
                      <button
                        type="button"
                        aria-pressed={confidence === 0}
                        onClick={() => setConfidence(0)}
                        className={`inline-flex flex-1 basis-24 items-center justify-center gap-1.5 border-s border-neutral-200 px-3 py-1.5 text-xs font-medium transition-colors [@media(pointer:coarse)]:min-h-11 dark:border-(--hub-border) ${confidence === 0 ? 'bg-amber-600/15 text-status-warning-text' : 'text-tertiary hover:bg-neutral-100 dark:hover:bg-(--hub-panel-2)'}`}
                      >
                        <X className="h-3 w-3" /> {t('l7.review.unsure')}
                      </button>
                    </div>
                  </div>
                  {revealed && (
                    <Button
                      variant="ghost"
                      onClick={() => {
                        const prompt = getCardVoicePrompt(current)
                        const canon =
                          typeof current.content.basic?.back === 'string'
                            ? current.content.basic.back
                            : prompt
                        setGenerationTargetCard({
                          concept: prompt,
                          explanation: canon,
                          cardId: current.id,
                        })
                        setGenerationModalOpen(true)
                      }}
                      className="flex items-center gap-1.5 text-xs text-indigo-400 hover:text-indigo-300"
                      title={t('l7.review.ladder.title', { tiers: 4, year: '1978' })}
                    >
                      <Sparkles className="h-3.5 w-3.5" /> {t('l7.review.generationPractice')}
                    </Button>
                  )}
                </div>
              </>
            )}
          </div>
        </motion.div>
      </AnimatePresence>

      {/* Session toolbar (audit R-exit): "End session" was a ghost pushed to
          the row's far edge next to the keyboard legend — now it is a visible
          .btn-secondary action (kit `secondary` variant) at the row end, and
          undo is raised from ghost to a proper secondary button that keeps its
          `e` keyboard hint. Handlers, including the dashboard/timeline sync on
          end, are unchanged.

          #2271: the key legend used to be one more item in this row, so it pushed the row
          into two or three lines at 390 and the exit landed on whichever line the legend
          happened to end on. The row is now controls only (undo, key reference, breathing,
          end session), the breathing action is ordinary secondary text instead of the info
          colour, and the legend is a caption under the row. */}
      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          className="disabled:opacity-50 disabled:pointer-events-none"
          disabled={undoStack.length === 0 || undoMutation.isPending}
          onClick={() => {
            const last = undoStack[undoStack.length - 1]
            if (last) {
              undoMutation.mutate({
                cardId: last.card.id,
                revlogId: last.revlogId,
                preReview: last.preReview,
              })
            }
          }}
        >
          <Undo2 className="h-3.5 w-3.5" /> {t('l7.review.undo')}{' '}
          <span className="opacity-70">e</span>
        </Button>
        <button
          type="button"
          onClick={() => setKeyReferenceOpen(true)}
          aria-label={keys.t('l6.reviewKeys.open')}
          title={keys.t('l6.reviewKeys.open')}
          className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-md border border-subtle px-1.5 py-0.5 font-mono text-xs text-secondary transition hover:text-ac-text"
        >
          ?
        </button>
        <Button
          variant="ghost"
          onClick={openPriming}
          className="flex items-center gap-1.5 text-xs text-secondary"
          title={t('l7.review.breathing.title')}
        >
          <Wind className="h-3.5 w-3.5" />
          <span>{t('l7.review.breathing.priming')}</span>
        </Button>
        <Button
          variant="secondary"
          className="ms-auto"
          onClick={() => {
            setStarted(false)
            setFinishedAt(null)
            // Grades committed so far are already persisted — sync the dashboard
            // aggregates and timeline before returning to the setup screen.
            void qc.invalidateQueries({ queryKey: queryKeys.dashboard })
            void qc.invalidateQueries({ queryKey: ['timeline', 7] })
          }}
        >
          {t('l7.review.endSession')} <ArrowRight className="h-3.5 w-3.5 rtl:-scale-x-100" />
        </Button>
      </div>
      {current.type !== 'exercise' && (
        <p className="text-xs text-tertiary">
          {current.blind ? t('l7.review.keys.blind') : t('l7.review.keys.normal')}
        </p>
      )}

      {generationModalOpen && generationTargetCard && (
        <GenerationPracticeModal
          isOpen={generationModalOpen}
          onClose={() => setGenerationModalOpen(false)}
          initialConcept={generationTargetCard.concept}
          initialExplanation={generationTargetCard.explanation}
          cardId={generationTargetCard.cardId}
          deckId={current?.deckId ?? deckId ?? undefined}
        />
      )}

      {/* Audit R-coherence: the hand-rolled fixed overlay had no Escape
          handling, no focus trap and a text-only close link. The Dialog family
          brings Radix focus trapping + Escape + scroll lock and the clay
          entrance (motion-gated inside the component). The breathing/audio
          logic is untouched, and every close path — Escape, overlay, X, footer
          button, the studio's own navigate-back — wires to the same
          `coherenceModalOpen` state. Rendered unconditionally: a closed Dialog
          mounts nothing (portal output is empty), so SSR is unaffected. */}
      <Dialog open={coherenceModalOpen} onOpenChange={setCoherenceModalOpen}>
        <DialogContent
          title={t('l7.review.breathing.dialogTitle')}
          description={t('l7.review.breathing.dialogDesc')}
          className="max-w-2xl"
        >
          <BreathingCoherenceStudio onNavigateToReview={() => setCoherenceModalOpen(false)} />
          <DialogFooter>
            <Button variant="secondary" onClick={() => setCoherenceModalOpen(false)}>
              {t('l7.review.breathing.close')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Dialog open={whyDueOpen} onOpenChange={setWhyDueOpen}>
        <DialogContent
          title={t('l6.explain.title')}
          description={t('l6.explain.subtitle')}
          className="max-w-md"
        >
          {current && <CardExplanation cardId={current.id} />}
          <DialogFooter>
            <Button variant="secondary" onClick={() => setWhyDueOpen(false)}>
              {t('l6.explain.close')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Spec 10.93 RVK-001.6: the whole key set in one small overlay, closable by the same key. */}
      <Dialog open={keyReferenceOpen} onOpenChange={setKeyReferenceOpen}>
        <DialogContent
          title={keys.t('l6.reviewKeys.title')}
          description={keys.t('l6.reviewKeys.subtitle')}
          className="max-w-md"
        >
          <div dir={keys.dir} className="space-y-1.5">
            {REVIEW_KEY_ROWS.map((row) => (
              <div key={row.keys} className="flex items-center justify-between gap-3 text-sm">
                <span className="font-mono text-xs text-secondary">{row.keys}</span>
                <span>{keys.t(row.labelKey)}</span>
              </div>
            ))}
          </div>
          <DialogFooter>
            {!keyHintsDismissed && (
              <Button variant="ghost" onClick={hideKeyHints}>
                {keys.t('l6.reviewKeys.hideHints')}
              </Button>
            )}
            <Button variant="secondary" onClick={() => setKeyReferenceOpen(false)}>
              {keys.t('l6.reviewKeys.close')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}

/** The back text of a correction card, per format (restudy shows front AND back). */
function correctionAnswer(card: CorrectionCard): string {
  if (card.content.basic) return card.content.basic.back
  if (card.content.typein) return card.content.typein.acceptedAnswers.join(' · ')
  if (card.content.mcq) return card.content.mcq.options[card.content.mcq.correctIndex] ?? ''
  if (card.content.cloze) return card.content.cloze.answers.join(' · ')
  return getCardVoiceAnswer(card) // exercise/proof_step/… — best-effort extraction
}

/**
 * "Correct these first" — the restudy list of a delayed-feedback deck
 * (Butler & Roediger 2008: delaying feedback until after the response beat
 * immediate feedback on a final test). Shows every blind-graded miss of the
 * last 24h (revlog rating 1–2) with front and back revealed; reading them is
 * the correction — grading stays with FSRS, so these cards are NOT requeued.
 */
function CorrectionsScreen({
  corrections,
  onDone,
}: {
  corrections: CorrectionCard[]
  onDone: () => void
}) {
  const t = useT()
  return (
    // Entrance: header (beat 0) and restudy panel (beat 1) rise in on the clay
    // spring (MotionSurface — SSR-safe pattern, gated by `motionOK`; transform/opacity
    // only). The correction rows themselves stay instant — reading them IS the
    // correction.
    <div className="space-y-4">
      <MotionSurface id="review.panel">
        <PageHeader
          title={t('l7.review.corrections.title')}
          subtitle={t('l7.review.corrections.subtitle')}
        />
      </MotionSurface>
      <MotionSurface id="review.panel" delayS={staggerDelay(1)} className="panel space-y-3">
        <p className="text-xs text-tertiary">{t('l7.review.corrections.body')}</p>
        {/* Audit R-corrections: the restudy list is unbounded — cap it so the
            CTA stays reachable without scrolling past every row. */}
        <ul className="max-h-80 divide-y divide-neutral-100 overflow-y-auto dark:divide-(--hub-panel-2)">
          {corrections.map((c) => (
            <li key={c.id} className="space-y-1 py-3 text-sm">
              <div className="flex items-center gap-2">
                <span className="rounded bg-neutral-100 px-1.5 py-0.5 text-xs uppercase tracking-wide text-tertiary dark:bg-(--hub-panel-2)">
                  {c.type}
                </span>
                <span
                  className={`text-xs ${c.rating === 1 ? 'text-danger-text' : 'text-status-warning-text'}`}
                >
                  {c.rating === 1
                    ? t('l7.review.corrections.again')
                    : t('l7.review.corrections.hard')}
                </span>
              </div>
              <div className="font-medium">{getCardVoicePrompt(c)}</div>
              <div className="text-indigo-300">{correctionAnswer(c)}</div>
            </li>
          ))}
        </ul>
        <Button variant="primary" onClick={onDone}>
          {t('l7.review.corrections.done')} <ArrowRight className="h-4 w-4 rtl:-scale-x-100" />
        </Button>
      </MotionSurface>
    </div>
  )
}

/** Per-grade recap chip text/tone (status-hue text tokens, AA mode-aware). */
const RECAP_GRADE: Record<Grade, { labelKey: string; tone: string }> = {
  1: { labelKey: 'l7.review.grade.again', tone: 'text-danger-text' },
  2: { labelKey: 'l7.review.grade.hard', tone: 'text-status-warning-text' },
  3: { labelKey: 'l7.review.grade.good', tone: 'text-secondary' },
  4: { labelKey: 'l7.review.grade.easy', tone: 'text-status-success-text' },
}

/**
 * "This session's cards" recap (audit S5): a compact per-card list — missed
 * cards first with the grade the learner gave, then the clean recalls, capped
 * at {@link RECAP_CAP} rows with an honest "+N more" line. Rows reveal on
 * scroll via {@link useGsapReveal} (motionOK-gated, stagger-capped; the panel
 * itself is owned by the MotionSurface at the call site — one animation owner
 * per element).
 *
 * Rows are deduped by card id keeping the LAST grade (retries refine the
 * outcome) in the `recap` memo at the call site; this component is
 * presentation only.
 */
function SessionRecap({
  recap,
  cardsById,
}: {
  recap: { rows: SessionResult[]; hidden: number; missedCount: number }
  cardsById: Map<number, CardRow>
}) {
  const t = useT()
  const listRef = useGsapReveal<HTMLUListElement>({ stagger: 0.04 })
  const { rows, hidden, missedCount } = recap
  return (
    <div className="panel space-y-3">
      <SectionHeader
        icon={ListChecks}
        title={t('l7.review.recap.title')}
        count={rows.length + hidden}
      />
      {missedCount === 0 ? (
        <EmptyState
          icon={<Check className="h-6 w-6" aria-hidden />}
          title={t('l7.review.recap.empty.title')}
        >
          {t('l7.review.recap.empty.body')}
        </EmptyState>
      ) : (
        <>
          <p className="text-xs text-tertiary">
            {t('l7.review.recap.missed', { count: missedCount })}
          </p>
          <ul className="divide-y divide-neutral-100 dark:divide-(--hub-panel-2)" ref={listRef}>
            {rows.map((r) => {
              const g = RECAP_GRADE[r.grade]
              return (
                <li key={r.cardId} className="flex items-baseline gap-2 py-2 text-sm">
                  <span className="min-w-0 flex-1 truncate">
                    {frontSnippet(cardsById.get(r.cardId))}
                  </span>
                  <span className={`shrink-0 text-xs font-medium ${g.tone}`}>{t(g.labelKey)}</span>
                  <span className="shrink-0 text-xs text-faint tabular-nums">
                    {r.intervalDays > 0 ? `${r.intervalDays}d` : t('l7.review.recap.relearn')}
                  </span>
                </li>
              )
            })}
          </ul>
          {hidden > 0 && (
            <p className="text-xs text-tertiary">{t('l7.review.recap.more', { count: hidden })}</p>
          )}
        </>
      )}
    </div>
  )
}

/**
 * Session energy meter. Accessibility (audit R-energy): the icon+dots meter
 * previously announced nothing (title-only tooltip). The container is now
 * `role="img"` with an explicit "Energy: N of M" aria-label (plus the drain
 * explanation), while the icon and dots are aria-hidden presentation —
 * assistive tech gets the state, not a row of unnamed dots.
 */
function EnergyBar({ energy }: { energy: number }) {
  const t = useT()
  const low = energy <= 1
  const Icon = low ? BatteryLow : Battery
  return (
    <span className="flex shrink-0 items-center gap-1.5">
      {/* The meter says what it is. Before, five dots and a battery glyph sat in the header with
          their meaning only in a `title` and an `aria-label`, which a phone reader never sees. */}
      <span className="shrink-0 text-xs text-secondary">{t('l7.review.energy.short')}</span>
      <span
        role="meter"
        aria-valuemin={0}
        aria-valuemax={MAX_ENERGY}
        aria-valuenow={energy}
        aria-label={t('l7.review.energy.aria', { energy, max: MAX_ENERGY })}
        title={t('l7.review.energy.title')}
        className={`flex shrink-0 items-center gap-1 ${low ? 'text-danger-text' : 'text-status-success-text'}`}
      >
        <Icon className="h-4 w-4 shrink-0" aria-hidden />
        {Array.from({ length: MAX_ENERGY }, (_, i) => (
          <span
            key={i}
            aria-hidden
            className={`h-2 w-2 shrink-0 rounded-full ${
              i < energy
                ? low
                  ? 'bg-rose-400'
                  : 'bg-emerald-400'
                : 'bg-neutral-300 ring-1 ring-inset ring-neutral-400/40 dark:bg-(--hub-border) dark:ring-0'
            }`}
          />
        ))}
      </span>
    </span>
  )
}

function typeinCorrect(value: string, content: CardContent): boolean {
  const accepted = content.typein?.acceptedAnswers ?? []
  return accepted.some((a) => a.toLowerCase().trim() === value.toLowerCase().trim())
}

/** True when the answer input holds any text (typein string or cloze blanks map). */
function answerInputHasText(input: string | Record<number, string>): boolean {
  if (typeof input === 'string') return input.trim() !== ''
  return Object.values(input).some((v) => v.trim() !== '')
}

// ─── Per-format card rendering ──────────────────────────────────────────────

function CardFront(props: {
  card: CardRow
  revealed: boolean
  typeinValue: string
  setTypeinValue: (v: string) => void
  mcqPick: number | null
  setMcqPick: (i: number | null) => void
  clozeInput: Record<number, string>
  setClozeInput: (v: Record<number, string>) => void
  inputRef: React.RefObject<HTMLInputElement | null>
}) {
  const t = useT()
  const { card, revealed } = props
  const content = card.content

  if (content.basic) {
    // desirable difficulty: rotate front phrasings across exposures
    const promptInfo = pickCardPrompt(card)
    const front = promptInfo.text || pickBasicFront(content.basic, card.reps)
    return (
      <div className="space-y-4">
        {promptInfo.isVariant && (
          <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/20 bg-indigo-500/10 px-2.5 py-0.5 text-xs font-medium text-indigo-400">
            <Sparkles className="h-3 w-3" />
            <span>
              {t('l7.review.alternate', {
                index: promptInfo.variantIndex + 1,
                total: promptInfo.totalVariants + 1,
              })}
            </span>
          </div>
        )}
        {/* dual coding: the image is part of the prompt, never the answer */}
        {content.basic.imageId != null && (
          <img
            src={`/api/images/${content.basic.imageId}`}
            alt=""
            className="max-h-56 rounded-lg border border-neutral-200 dark:border-(--hub-border)"
          />
        )}
        <div className="flex items-start justify-between gap-2">
          <div dir="auto" className="text-xl font-medium">
            <MathText text={front} />
          </div>
          {isSpeechAvailable() && (
            <Button
              variant="ghost"
              className="min-h-11 min-w-11 shrink-0 border p-2"
              aria-label={t('l7.review.readAloud.aria')}
              title={t('l7.review.readAloud')}
              onClick={() => speak(plainMathText(front))}
            >
              <Volume2 className="h-4 w-4" />
            </Button>
          )}
        </div>
        {revealed && (
          // Signature moment 1 - the answer is uncovered along one axis
          // (`review.card-reveal`: masked-reveal, duration.base / ease.enter;
          // mounts only after the user reveals, so it never renders on the
          // server; instant under reduced motion).
          <MotionSurface
            id="review.card-reveal"
            className="border-t border-neutral-200 pt-4 text-lg text-strong dark:border-(--hub-border)"
          >
            <div dir="auto">
              <MathText text={content.basic.back} />
            </div>
          </MotionSurface>
        )}
      </div>
    )
  }

  if (content.cloze) {
    const segments = clozeSegments(content.cloze.text)
    // evaluate ALL blanks with the shared core evaluator (multi-blank aware)
    const clozeCorrect = isCardAnswerCorrect(content, props.clozeInput)
    return (
      <div className="space-y-3">
        <div dir="auto" className="text-xl leading-loose">
          {/* segments are a pure function of the card's immutable content —
              they never reorder or grow, so index keys are stable per card */}
          {segments.map((seg, i) => {
            if (seg.kind === 'text')
              return (
                <span key={i}>
                  <MathText text={seg.text} />
                </span>
              )
            const typed = props.clozeInput[seg.index] ?? ''
            return (
              <span key={i} className="mx-1 inline-block align-baseline">
                {revealed ? (
                  <span className="rounded bg-indigo-600/20 px-2 py-0.5 font-medium text-indigo-300">
                    <MathText text={seg.answer} />
                  </span>
                ) : content.cloze?.mode === 'typein' ? (
                  <input
                    ref={props.inputRef}
                    value={typed}
                    onChange={(e) =>
                      props.setClozeInput({ ...props.clozeInput, [seg.index]: e.target.value })
                    }
                    className="mx-1 w-32 rounded border-b-2 border-indigo-500 bg-transparent px-1 py-0.5 text-center outline-none focus-visible:ring-2 focus-visible:ring-(--ac-text) focus-visible:ring-offset-2 focus-visible:ring-offset-(--hub-bg)"
                    placeholder={'␣'.repeat(Math.min(seg.answer.length, 8))}
                  />
                ) : (
                  <span className="rounded border-b-2 border-indigo-500 px-3 text-transparent select-none">
                    {'␣'.repeat(Math.min(seg.answer.length, 8))}
                  </span>
                )}
              </span>
            )
          })}
        </div>
        {content.cloze.hint && !revealed && (
          <div className="text-xs text-tertiary">
            hint: <MathText text={content.cloze.hint} />
          </div>
        )}
        {revealed && content.cloze.mode === 'typein' && (
          // Answer lands (see ClayPop at the basic back) — one pop owner.
          <ClayPop
            className={`text-sm ${clozeCorrect ? 'text-status-success-text' : 'text-danger-text'}`}
          >
            {clozeCorrect ? (
              'correct'
            ) : (
              <>
                answer: <MathText text={content.cloze.answers.join(', ')} />
              </>
            )}
          </ClayPop>
        )}
      </div>
    )
  }

  if (content.typein) {
    const promptInfo = pickCardPrompt(card)
    const question = promptInfo.text || content.typein.question
    return (
      <div className="space-y-4">
        {promptInfo.isVariant && (
          <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/20 bg-indigo-500/10 px-2.5 py-0.5 text-xs font-medium text-indigo-400">
            <Sparkles className="h-3 w-3" />
            <span>
              {t('l7.review.alternate', {
                index: promptInfo.variantIndex + 1,
                total: promptInfo.totalVariants + 1,
              })}
            </span>
          </div>
        )}
        <div dir="auto" className="text-xl font-medium">
          <MathText text={question} />
        </div>
        <input
          ref={props.inputRef}
          value={props.typeinValue}
          onChange={(e) => props.setTypeinValue(e.target.value)}
          disabled={revealed}
          className="input max-w-md"
          placeholder={t('l7.review.answerPlaceholder')}
        />
        {revealed && (
          // Answer lands (see ClayPop at the basic back) — one pop owner.
          <ClayPop
            className={`text-lg font-medium ${typeinCorrect(props.typeinValue, content) ? 'text-status-success-text' : 'text-danger-text'}`}
          >
            {typeinCorrect(props.typeinValue, content) ? (
              'correct'
            ) : (
              <MathText text={content.typein.acceptedAnswers.join(' · ')} />
            )}
          </ClayPop>
        )}
      </div>
    )
  }

  if (content.mcq) {
    const promptInfo = pickCardPrompt(card)
    const question = promptInfo.text || content.mcq.question
    return (
      <div className="space-y-4">
        {promptInfo.isVariant && (
          <div className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/20 bg-indigo-500/10 px-2.5 py-0.5 text-xs font-medium text-indigo-400">
            <Sparkles className="h-3 w-3" />
            <span>
              {t('l7.review.alternate', {
                index: promptInfo.variantIndex + 1,
                total: promptInfo.totalVariants + 1,
              })}
            </span>
          </div>
        )}
        <div dir="auto" className="text-xl font-medium">
          <MathText text={question} />
        </div>
        {!revealed && <div className="text-sm text-tertiary">{t('l7.review.mcq.hint')}</div>}
        {revealed && (
          // Answer lands (see ClayPop at the basic back) — options pop as one
          // group; per-option stagger would slow the reveal past the motion
          // budget for long option lists.
          <ClayPop className="space-y-2">
            {content.mcq.options.map((opt, i) => {
              const picked = props.mcqPick === i
              const isCorrect = i === content.mcq!.correctIndex
              const show = props.mcqPick !== null
              return (
                <button
                  key={i}
                  onClick={() => props.setMcqPick(i)}
                  className={`block w-full rounded-lg border px-3 py-2 text-start text-sm transition-colors ${
                    show && isCorrect
                      ? 'border-emerald-600 bg-emerald-600/10 text-status-success-text'
                      : picked
                        ? 'border-rose-600 bg-rose-600/10 text-danger-text'
                        : 'border-neutral-200 text-neutral-700 hover:bg-neutral-100 dark:border-(--hub-border) dark:text-secondary dark:hover:bg-(--hub-panel-2)'
                  }`}
                >
                  {String.fromCharCode(65 + i)}. <MathText text={opt} />
                </button>
              )
            })}
            {props.mcqPick !== null && content.mcq.rationale && (
              <div className="text-xs text-tertiary">
                <MathText text={content.mcq.rationale} />
              </div>
            )}
          </ClayPop>
        )}
      </div>
    )
  }

  if (content.occlusion) {
    return <OcclusionView card={card} revealed={revealed} />
  }

  if (content.sketch) {
    return <SketchView card={card} revealed={revealed} />
  }

  if (content.proof_step) {
    const ps = content.proof_step
    const fade = workedExampleFade(1) // completion-problem level by default
    const visibleCount = Math.max(1, stepsToShow(1, ps.proofSteps.length))
    return (
      <div className="space-y-3">
        <div className="text-lg font-medium">
          <MathText text={ps.theorem} />
        </div>
        <ol className="space-y-1.5 text-sm">
          {/* static slice of the card's immutable proof steps — items never
              reorder or drop, so index keys are safe */}
          {ps.proofSteps.slice(0, Math.max(ps.stepIndex + 1, visibleCount)).map((step, i) => {
            const visible = i < visibleCount || i <= ps.stepIndex
            const isTarget = i === ps.stepIndex
            return (
              <li key={i} className={`flex gap-2 ${isTarget ? 'font-medium text-indigo-300' : ''}`}>
                <span className="text-tertiary">{i + 1}.</span>
                <span>{visible ? <MathText text={step} /> : '•••'}</span>
              </li>
            )
          })}
        </ol>
        <div className="text-sm text-tertiary">
          {revealed ? (
            <span className="text-base text-status-success-text">
              <MathText text={t('l7.review.proof.justified', { lemma: ps.justification })} />
              {ps.sourceLemma ? (
                <>
                  {' ('}
                  lemma: <MathText text={ps.sourceLemma} />)
                </>
              ) : null}
            </span>
          ) : (
            <>{t('l7.review.proof.whatJustifies', { step: ps.stepIndex + 1 })}</>
          )}
        </div>
        <div className="text-xs uppercase tracking-widest text-neutral-600">{fade.label}</div>
      </div>
    )
  }

  if (content.grammar) {
    const g = content.grammar
    const parts = g.sentence.split(
      new RegExp(`(${g.target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'i'),
    )
    return (
      <div className="space-y-3">
        <div className="label">pattern: {g.pattern}</div>
        <div className="text-xl">
          {parts.map((part, i) =>
            part.toLowerCase() === g.target.toLowerCase() ? (
              revealed ? (
                <span key={i} className="rounded bg-indigo-600/20 px-2 font-medium text-indigo-300">
                  {part}
                </span>
              ) : (
                <span
                  key={i}
                  className="rounded border-b-2 border-indigo-500 px-4 text-transparent select-none"
                >
                  {'␣'.repeat(Math.min(part.length, 10))}
                </span>
              )
            ) : (
              <span key={i}>{part}</span>
            ),
          )}
        </div>
        {g.translation && revealed && <div className="text-sm text-tertiary">{g.translation}</div>}
      </div>
    )
  }

  if (content.matching) {
    return (
      <div className="space-y-2">
        <div className="label">{t('l7.review.matching')}</div>
        {revealed && (
          // Answer lands (see ClayPop at the basic back). ClayPop wraps the ul
          // from outside — a motion.div is never a direct child of a list.
          <ClayPop>
            <ul className="list-inside list-disc text-sm text-secondary">
              {content.matching.pairs.map((p, i) => (
                <li key={i}>
                  {p.left} → {p.right}
                </li>
              ))}
            </ul>
          </ClayPop>
        )}
      </div>
    )
  }

  return <div className="text-sm text-tertiary">{t('l7.review.unsupported')}</div>
}

/** Image occlusion: absolutely-positioned normalized-rect overlays, labels on reveal. */
function OcclusionView({ card, revealed }: { card: CardRow; revealed: boolean }) {
  const t = useT()
  const occ = card.content.occlusion
  const [size, setSize] = useState<{ w: number; h: number } | null>(null)
  if (!occ) return null

  const mode = occ.mode ?? 'hide-all-guess-one'
  const activeId = occ.activeRectId

  return (
    <div className="space-y-2">
      <div
        className="relative mx-auto max-w-xl overflow-hidden rounded-lg border border-neutral-200 dark:border-(--hub-border)"
        style={{ minHeight: 200 }}
      >
        <img
          src={`/api/images/${occ.imageId}`}
          alt={t('l7.review.occlusion.alt')}
          className="block w-full"
          onLoad={(e) => {
            const img = e.currentTarget
            setSize({ w: img.clientWidth, h: img.clientHeight })
          }}
        />
        {/* overlays are positioned in normalized 0-1 coords — resize-proof */}
        {occ.rects.map((rect) => {
          const isTarget = !activeId || activeId === rect.id
          const isMasked = mode === 'hide-all-guess-one' ? true : isTarget
          const isEllipse = rect.shape === 'ellipse'

          let overlayStyle = ''
          if (!isMasked) {
            // Unmasked helper label in hide-one-guess-one mode
            overlayStyle = 'border border-neutral-600/30 bg-black/30'
          } else if (!revealed) {
            // Masked before reveal
            overlayStyle = isTarget
              ? 'border-2 border-sky-400 bg-sky-600/70 shadow-lg shadow-cyan-500/20 animate-pulse'
              : 'border border-amber-600/80 bg-amber-800/80'
          } else {
            // Revealed
            overlayStyle = isTarget
              ? 'border-2 border-emerald-400 bg-emerald-500/30'
              : 'border border-indigo-400/60 bg-indigo-500/20'
          }

          return (
            <div
              key={rect.id}
              className={`absolute transition-colors ${isEllipse ? 'rounded-full' : 'rounded'} ${overlayStyle}`}
              style={{
                left: `${rect.x * 100}%`,
                top: `${rect.y * 100}%`,
                width: `${rect.w * 100}%`,
                height: `${rect.h * 100}%`,
              }}
            >
              {(revealed || !isMasked) && rect.label && (
                <span className="absolute inset-0 grid place-items-center text-xs font-semibold text-white drop-shadow">
                  {rect.label}
                </span>
              )}
            </div>
          )
        })}
        {size === null && (
          <div className="absolute inset-0 grid place-items-center text-xs text-tertiary">
            {t('l7.review.occlusion.loading')}
          </div>
        )}
      </div>
      {!revealed && (
        <div className="text-center text-xs text-faint">
          {mode === 'hide-all-guess-one'
            ? t('l7.review.occlusion.identifyBlue')
            : t('l7.review.occlusion.identifyOccluded')}
        </div>
      )}
    </div>
  )
}

/** Sketch-from-memory card view with InkPad and solution reveal. */
function SketchView({ card, revealed }: { card: CardRow; revealed: boolean }) {
  const t = useT()
  const sketch = card.content.sketch
  if (!sketch) return null

  return (
    <div className="space-y-4">
      <div className="text-base font-medium text-strong">{sketch.prompt}</div>

      <div className="space-y-1.5">
        <div className="text-xs text-faint">{t('l7.review.occlusion.draw')}</div>
        <InkPad
          height={220}
          readOnly={revealed}
          onChange={(url) => {
            void apiSend('/api/review/attempt-image', 'POST', {
              cardId: card.id,
              imageData: url,
            })
          }}
        />
      </div>

      {revealed && (
        // Reference solution pops with the same reveal moment (ClayPop —
        // client-state mount, gated by `motionOK`).
        <ClayPop className="rounded-xl border border-neutral-700/80 bg-neutral-900/80 p-4 space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-status-success-text flex items-center gap-1.5">
            <Check className="h-4 w-4" />
            {t('l7.review.occlusion.reference')}
          </div>

          {sketch.referenceImageId && (
            <img
              src={`/api/images/${sketch.referenceImageId}`}
              alt={t('l7.review.occlusion.reference')}
              className="max-h-60 rounded-lg mx-auto border border-neutral-800"
            />
          )}

          {sketch.referenceText && (
            <p className="text-sm text-tertiary dark:text-neutral-200 leading-relaxed">
              {sketch.referenceText}
            </p>
          )}

          {sketch.rubric && sketch.rubric.length > 0 && (
            <div className="space-y-1 pt-1">
              <div className="text-xs font-medium text-faint">
                {t('l7.review.occlusion.recallCheck')}
              </div>
              <ul className="list-disc ps-5 text-xs text-secondary space-y-0.5">
                {sketch.rubric.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            </div>
          )}
        </ClayPop>
      )}
    </div>
  )
}
