'use client'

import React from 'react'

import { useEffect, useRef, useState } from 'react'
import { timerView } from '@learning-hub/core/exam-sim/timing'
import { useStoredSetting } from '@/lib/settings-store'
import Link from 'next/link'
import { useMutation, useQuery } from '@tanstack/react-query'
import {
  Award,
  Check,
  CheckCircle2,
  Clock,
  Flag,
  Mic,
  PlusCircle,
  RefreshCw,
  Sparkles,
  Timer,
  XCircle,
} from 'lucide-react'
import { HubApiError, apiGet, apiSend } from '@/lib/transport'
import { hapticHeavy, hapticLight } from '@/platform/haptics'
import { AdaptiveExamStudio } from '@/components/AdaptiveExamStudio'
import { ExamDrillEntry } from '@/components/exam-profiles/ExamDrillEntry'
import { ExamResumeBanner } from '@/components/exam-profiles/ExamResumeBanner'
import { Button, Callout, PageHeader, Panel, Sheet, Skeleton, useToast } from '@/ui'
import { isRtlDocument, MotionSurface, MotionItem } from '@/motion'
import { staggerDelay } from '@/lib/motion'
import { useGsapCountUp } from '@/lib/useGsapCountUp'
import { paceHintParts } from '@/lib/exam-pace'
import { examResultEffects, isNotGraded, passedScore } from '@/lib/exam-result'
import { useAppTranslator } from '@/lib/use-app-translator'
import './exam-sim-lane-catalogs'
import { writeFailureText } from '@/lib/write-failure'

/**
 * GSAP moment for this page: the exam score counts up to its final value on
 * the result banner. The score view is client-state-only (never SSR), and the
 * hook only rewrites textContent when motionOK() — reduced-motion users keep
 * the static number.
 */
function CountUp({ value }: { value: number }) {
  const ref = useGsapCountUp(value)
  return <span ref={ref}>{value}</span>
}

interface ExamQuestion {
  cardId: number
  type: string
  prompt: string
  options?: string[]
  bloomLevel: 'remember' | 'understand' | 'apply'
}

interface ExamAssembly {
  ok: boolean
  examId: string
  durationMinutes: number
  totalQuestions: number
  questions: ExamQuestion[]
  availableDecks: Array<{ id: number; name: string }>
}

interface ExamGradedResult {
  ok: boolean
  score: number
  correctCount: number
  totalQuestions: number
  bloomBreakdown: Record<string, { total: number; correct: number }>
  results: Array<{
    cardId: number
    prompt: string
    userAnswer: string
    correctAnswer: string
    correct: boolean
    bloomLevel: 'remember' | 'understand' | 'apply'
  }>
  missedCards: Array<{ cardId: number; front: string; back: string }>
  /** The misses the review queue can still take, resolved on the server. */
  practice: {
    cardIds: number[]
    total: number
    capped: boolean
    unavailable: Array<{ cardId: number; reason: 'missing' | 'suspended' | 'buried' }>
  }
  feedbackSummary: string
}

export default function ExamSimulatorPage() {
  const { toast } = useToast()
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const [viewMode, setViewMode] = useState<'studio' | 'classic'>('studio')
  // unanswered-warning confirm (replaces the old window.confirm) — null = hidden
  const [confirmUnanswered, setConfirmUnanswered] = useState<number | null>(null)

  // Setup state
  const [selectedDeckId, setSelectedDeckId] = useState<string>('all')
  const [questionCount, setQuestionCount] = useState<number>(10)
  const [durationMinutes, setDurationMinutes] = useState<number>(15)

  // In-exam state
  const [inExam, setInExam] = useState<boolean>(false)
  const [examData, setExamData] = useState<ExamAssembly | null>(null)
  const [currentIndex, setCurrentIndex] = useState<number>(0)
  const [answers, setAnswers] = useState<Record<number, string>>({})
  const [flagged, setFlagged] = useState<Set<number>>(new Set())
  const [secondsRemaining, setSecondsRemaining] = useState<number>(0)
  const endsAtRef = useRef<number | null>(null)
  // Latches the expiry submit so a re-run of the effect cannot send the paper twice.
  const expirySubmittedRef = useRef(false)
  const [timerActive, setTimerActive] = useState<boolean>(false)

  // Graded report state
  const [gradedReport, setGradedReport] = useState<ExamGradedResult | null>(null)
  const [cardsAdded, setCardsAdded] = useState<boolean>(false)
  /**
   * Decks the misses came from, when they came from more than one: the result
   * screen asks which one to use instead of picking one for the learner.
   */
  const [deckChoices, setDeckChoices] = useState<Array<{
    id: number
    name: string
    count: number
  }> | null>(null)

  const answersRef = useRef(answers)
  answersRef.current = answers

  // Fetch initial decks list
  const {
    data: initialData,
    isLoading: initialLoading,
    isError: initialError,
    refetch: retryInitial,
  } = useQuery<ExamAssembly>({
    queryKey: ['exam-sim-initial'],
    queryFn: () => apiGet('/api/curriculum/exam/simulator?count=1&durationMinutes=15'),
  })

  // Start exam
  const startExamMutation = useMutation({
    mutationFn: async () => {
      const url = `/api/curriculum/exam/simulator?count=${questionCount}&durationMinutes=${durationMinutes}${
        selectedDeckId !== 'all' ? `&deckId=${selectedDeckId}` : ''
      }`
      return apiGet<ExamAssembly>(url)
    },
    onSuccess: (data) => {
      if (!data.questions || data.questions.length === 0) {
        toast({
          title: t('examsim.toast.noCards'),
          description: t('examsim.toast.noCardsBody'),
          tone: 'danger',
        })
        return
      }
      if (data.questions.length < questionCount) {
        // Say so plainly instead of quietly giving a shorter paper (ARE-021).
        toast({
          title: t('examsim.toast.short', { have: data.questions.length, asked: questionCount }),
          description: t('examsim.toast.shortBody'),
          tone: 'warning',
        })
      }
      setExamData(data)
      setCurrentIndex(0)
      setAnswers({})
      setFlagged(new Set())
      setSecondsRemaining(data.durationMinutes * 60)
      endsAtRef.current = Date.now() + data.durationMinutes * 60_000
      setTimerActive(true)
      setInExam(true)
      setGradedReport(null)
      setCardsAdded(false)
    },
    onError: (err) => {
      toast({
        title: t('examsim.toast.assembleFailed'),
        description: writeFailureText(err, 'failure.what.change'),
        tone: 'danger',
      })
    },
  })

  // Submit exam for delayed blind grading
  const gradeExamMutation = useMutation({
    mutationFn: async () => {
      if (!examData) return null
      const currentAns = answersRef.current
      const submissions = examData.questions.map((q) => ({
        cardId: q.cardId,
        answer: currentAns[q.cardId] || '',
      }))
      return apiSend<ExamGradedResult>('/api/curriculum/exam/simulator', 'POST', {
        action: 'grade',
        examId: examData.examId,
        submissions,
      })
    },
    onSuccess: (report) => {
      if (!report) return
      setTimerActive(false)
      setInExam(false)
      setGradedReport(report)
      // Haptic texture on the exam boundary: heavy beat for a miss-heavy
      // submission (attention), light for a pass (F-06 wiring parity). A sitting
      // with no questions produces neither: examResultEffects returns no haptic
      // and no notification for it, so an empty sitting cannot announce a score.
      const effects = examResultEffects(report)
      if (effects.haptic === 'light') hapticLight()
      else if (effects.haptic === 'heavy') hapticHeavy()
      if (effects.notification) {
        toast({
          title: t('exam.a11y.submit.submitted'),
          description: t('examsim.toast.submittedBody', { score: report.score }),
          tone: 'success',
        })
      }
    },
    onError: (err) => {
      toast({
        title: t('examsim.toast.gradingFailed'),
        description: writeFailureText(err, 'failure.what.change'),
        tone: 'danger',
      })
    },
  })

  // Create cards from misses. The deck is the learner's choice: the deck the
  // sitting was drawn from, or - when the paper mixed decks - a deck they pick
  // from the ones the misses came from. The server never picks one by row order,
  // so a refusal here is a question to ask, not a failure.
  const addMissesMutation = useMutation({
    mutationFn: async (chosenDeckId?: number) => {
      if (!gradedReport || gradedReport.missedCards.length === 0) return null
      const deckId = chosenDeckId ?? (selectedDeckId !== 'all' ? Number(selectedDeckId) : undefined)
      return apiSend<{ ok: boolean; createdCount: number; deckId: number; deckName: string }>(
        '/api/curriculum/exam/simulator',
        'POST',
        {
          action: 'create_cards_from_misses',
          ...(deckId ? { deckId } : {}),
          misses: gradedReport.missedCards.map((miss) => ({
            cardId: miss.cardId,
            front: miss.front,
            back: miss.back,
          })),
        },
      )
    },
    onSuccess: (res) => {
      if (!res) return
      setDeckChoices(null)
      setCardsAdded(true)
      toast({
        title: t('examsim.toast.cardsAdded'),
        description: t('examsim.toast.cardsAddedBody', {
          count: res.createdCount,
          deck: res.deckName,
        }),
        tone: 'success',
      })
    },
    onError: (err) => {
      const detail = err instanceof HubApiError ? err.detail : undefined
      const decks =
        detail && typeof detail === 'object' && Array.isArray((detail as { decks?: unknown }).decks)
          ? ((detail as { decks: Array<{ id: number; name: string; count: number }> }).decks ?? [])
          : []
      if (err instanceof HubApiError && err.code === 'deck_ambiguous' && decks.length > 0) {
        setDeckChoices(decks)
        return
      }
      toast({
        title: t('examsim.toast.chooseDeck'),
        description: writeFailureText(err, 'failure.what.change'),
        tone: 'danger',
      })
    },
  })

  // Timer countdown: interval updates seconds without re-creating interval every second
  useEffect(() => {
    if (!timerActive) return
    expirySubmittedRef.current = false
    // Read the wall clock every tick so a throttled or sleeping tab cannot
    // make the countdown run long (spec 24/03 ARE-024).
    const interval = setInterval(() => {
      const end = endsAtRef.current
      if (end === null) return
      const view = timerView({ endsAtMs: end, skewMs: 0 }, Date.now())
      setSecondsRemaining(Math.ceil(view.remainingMs / 1000))
    }, 1000)
    return () => clearInterval(interval)
  }, [timerActive])

  // Timer expiration trigger: safely submits exam when countdown reaches 0
  useEffect(() => {
    if (timerActive && secondsRemaining <= 0 && !expirySubmittedRef.current) {
      expirySubmittedRef.current = true
      setTimerActive(false)
      gradeExamMutation.mutate()
    }
  }, [timerActive, secondsRemaining, gradeExamMutation])

  const formatTimer = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60)
    const secs = totalSeconds % 60
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
  }

  const bloomLabel = (level: 'remember' | 'understand' | 'apply') => t(`examsim.bloom.${level}`)

  const toggleFlag = (cardId: number) => {
    setFlagged((prev) => {
      const next = new Set(prev)
      if (next.has(cardId)) next.delete(cardId)
      else next.add(cardId)
      return next
    })
  }

  if (initialError) {
    return (
      <div className="container max-w-4xl space-y-6 py-6">
        <PageHeader title={t('examsim.title')} subtitle={t('examsim.subtitle')} />
        <Callout tone="danger" title={t('examsim.error.title')}>
          <div className="mt-1 flex items-center gap-3">
            <span>{t('examsim.error.body')}</span>
            <Button variant="secondary" onClick={() => void retryInitial()}>
              {t('examsim.error.retry')}
            </Button>
          </div>
        </Callout>
      </div>
    )
  }

  if (initialLoading) {
    return (
      <div
        className="container max-w-4xl space-y-6 py-6"
        aria-busy="true"
        aria-label={t('exam.sim.loading')}
      >
        <PageHeader title={t('examsim.title')} subtitle={t('examsim.subtitle')} />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    )
  }

  const pace = paceHintParts(questionCount, durationMinutes)
  const paceText = pace
    ? [
        t('examsim.pace.base', { seconds: pace.perQuestionSeconds }),
        pace.note ? t(`examsim.pace.${pace.note}`) : '',
      ]
        .filter(Boolean)
        .join(' ')
    : ''

  // ── VIEW 1: EXAM SETUP ────────────────────────────────────────────────────
  if (!inExam && !gradedReport) {
    const availableDecks = initialData?.availableDecks ?? []

    return (
      // Entrance choreography: header (beat 0) and the setup body (beat 1) rise
      // + fade in on the clay spring (`staggerDelay`, total <300ms; motion law:
      // transform/opacity only, gated by `motionOK`). SSR renders the final
      // state; the animation is client-only, so hydration output is unchanged.
      // The error callout and loading skeleton branches above stay instant.
      <div className="container max-w-4xl space-y-6 py-6">
        <MotionSurface id="exam-sim.page">
          <PageHeader
            title={t('examsim.setup.title')}
            subtitle={t('examsim.setup.subtitle')}
            actions={
              <div className="flex flex-wrap items-center gap-2">
                <Link
                  href="/exam-sim/profiles"
                  className="text-sm font-medium text-ac-text underline"
                >
                  {t('exam.profiles.title')}
                </Link>
                <Link href="/exam-sim/dates" className="text-sm font-medium text-ac-text underline">
                  {t('exam.dates.title')}
                </Link>
                <Link href="/exam-sim/packs" className="text-sm font-medium text-ac-text underline">
                  {t('exam.packs.title')}
                </Link>
                <Link
                  href="/exam-sim/history"
                  className="text-sm font-medium text-ac-text underline"
                >
                  {t('exam.history.title')}
                </Link>
                <Button
                  variant="ghost"
                  onClick={() => setViewMode((m) => (m === 'studio' ? 'classic' : 'studio'))}
                >
                  <Sparkles className="h-4 w-4 me-1 text-indigo-400" />
                  {viewMode === 'studio'
                    ? t('examsim.setup.toClassic')
                    : t('examsim.setup.toStudio')}
                </Button>
              </div>
            }
          />
        </MotionSurface>

        <ExamResumeBanner />
        <ExamDrillEntry />

        <MotionSurface id="exam-sim.page" delayS={staggerDelay(1)}>
          {viewMode === 'studio' ? (
            <AdaptiveExamStudio
              onExportRemedialCards={(cards) => {
                void apiSend<{ ok: boolean; createdCount: number }>(
                  '/api/curriculum/exam/simulator',
                  'POST',
                  {
                    action: 'create_cards_from_misses',
                    misses: cards,
                  },
                ).then((res) => {
                  if (res?.createdCount) {
                    toast({
                      title: t('examsim.toast.remedial'),
                      description: t('examsim.toast.remedialBody', { count: res.createdCount }),
                      tone: 'success',
                    })
                  }
                })
              }}
            />
          ) : (
            <>
              <Callout tone="accent" title={t('examsim.setup.effectTitle')}>
                {t('examsim.setup.effectBody')}
              </Callout>

              <Panel className="p-6 space-y-5">
                <div>
                  <label className="label mb-1.5 block">{t('examsim.setup.deck')}</label>
                  <select
                    value={selectedDeckId}
                    onChange={(e) => setSelectedDeckId(e.target.value)}
                    className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm dark:border-(--hub-border) dark:bg-(--hub-panel)"
                  >
                    <option value="all">{t('examsim.setup.allDecks')}</option>
                    {availableDecks.map((d) => (
                      <option key={d.id} value={String(d.id)}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="label mb-1.5 block">{t('examsim.setup.count')}</label>
                    <select
                      value={questionCount}
                      onChange={(e) => setQuestionCount(Number(e.target.value))}
                      className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm dark:border-(--hub-border) dark:bg-(--hub-panel)"
                    >
                      <option value={5}>{t('examsim.setup.count.quick', { count: 5 })}</option>
                      <option value={10}>{t('examsim.setup.count.standard', { count: 10 })}</option>
                      <option value={20}>{t('examsim.setup.count.deep', { count: 20 })}</option>
                      <option value={30}>{t('examsim.setup.count.full', { count: 30 })}</option>
                    </select>
                  </div>

                  <div>
                    <label className="label mb-1.5 block">{t('examsim.setup.time')}</label>
                    <select
                      value={durationMinutes}
                      onChange={(e) => setDurationMinutes(Number(e.target.value))}
                      className="w-full rounded-lg border border-neutral-300 bg-white px-3 py-2 text-sm dark:border-(--hub-border) dark:bg-(--hub-panel)"
                    >
                      <option value={5}>{t('exam.profiles.minutes', { minutes: 5 })}</option>
                      <option value={10}>{t('exam.profiles.minutes', { minutes: 10 })}</option>
                      <option value={15}>{t('exam.profiles.minutes', { minutes: 15 })}</option>
                      <option value={30}>{t('exam.profiles.minutes', { minutes: 30 })}</option>
                      <option value={45}>{t('exam.profiles.minutes', { minutes: 45 })}</option>
                    </select>
                  </div>
                </div>

                <p className="text-xs text-tertiary" data-testid="exam-pace">
                  {paceText}
                </p>

                <div className="pt-2">
                  <Button
                    className="w-full"
                    onClick={() => startExamMutation.mutate()}
                    disabled={startExamMutation.isPending}
                  >
                    <Timer className="h-4 w-4 me-2" />
                    {t('examsim.setup.begin')}
                  </Button>
                </div>
              </Panel>
            </>
          )}
        </MotionSurface>
      </div>
    )
  }

  // ── VIEW 2: ACTIVE TIMED EXAM ─────────────────────────────────────────────
  if (inExam && examData) {
    const currentQuestion = examData.questions[currentIndex]
    const currentAnswer = answers[currentQuestion.cardId] || ''
    const isCurrentFlagged = flagged.has(currentQuestion.cardId)
    const isUrgent = secondsRemaining < 120 // under 2 minutes
    const warningMinutes = timerView(
      { endsAtMs: secondsRemaining * 1000, skewMs: 0 },
      0,
    ).warningMinutes
    const answeredCount = Object.keys(answers).filter((k) => answers[Number(k)]?.trim()).length

    return (
      <MotionSurface id="exam.sim" className="contents">
        <div className="container max-w-3xl space-y-4 py-4">
          {/* Exam Navigation Header */}
          <Panel className="p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold uppercase text-faint">
                  {t('examsim.sitting.mode')}
                </span>
                <span className="text-xs font-medium text-secondary">
                  {t('exam.sitting.question', {
                    index: currentIndex + 1,
                    total: examData.totalQuestions,
                  })}
                </span>
              </div>

              <div
                role="timer"
                aria-label={t('exam.sim.remaining')}
                className={`flex items-center gap-1.5 font-mono text-base font-bold tabular-nums px-2.5 py-1 rounded-md ${
                  isUrgent
                    ? 'bg-rose-100 text-danger-text animate-pulse dark:bg-rose-950/60 dark:text-danger-text'
                    : 'bg-neutral-100 text-neutral-700 dark:bg-neutral-800 dark:text-neutral-200'
                }`}
              >
                <Clock className="h-4 w-4" />
                {formatTimer(secondsRemaining)}
              </div>
              {/* Announce once per threshold crossed (10 and 1 minutes), not on an exact second. */}
              <div className="sr-only" aria-live="polite">
                {warningMinutes === null
                  ? null
                  : t('examsim.timer.warning', { minutes: warningMinutes })}
              </div>

              <Button
                variant="ghost"
                onClick={() => {
                  const unanswered = examData.totalQuestions - answeredCount
                  if (unanswered > 0) setConfirmUnanswered(unanswered)
                  else gradeExamMutation.mutate()
                }}
                disabled={gradeExamMutation.isPending}
              >
                {t('exam.sitting.submit')}
              </Button>
            </div>

            {/* Question Palette Buttons */}
            <div
              role="tablist"
              aria-label={t('exam.sim.questions')}
              className="flex flex-wrap gap-1.5 pt-1"
            >
              {examData.questions.map((q, idx) => {
                const hasAns = !!answers[q.cardId]?.trim()
                const isFlg = flagged.has(q.cardId)
                const isCur = idx === currentIndex

                return (
                  <button
                    key={q.cardId}
                    type="button"
                    role="tab"
                    aria-selected={isCur}
                    aria-label={
                      isFlg
                        ? t('examsim.palette.itemFlagged', {
                            position: t('exam.a11y.question.position', {
                              index: idx + 1,
                              total: examData.totalQuestions,
                            }),
                            state: t(
                              hasAns
                                ? 'exam.a11y.question.answered'
                                : 'exam.a11y.question.unanswered',
                            ),
                            flagged: t('exam.a11y.question.flagged'),
                          })
                        : t('examsim.palette.item', {
                            position: t('exam.a11y.question.position', {
                              index: idx + 1,
                              total: examData.totalQuestions,
                            }),
                            state: t(
                              hasAns
                                ? 'exam.a11y.question.answered'
                                : 'exam.a11y.question.unanswered',
                            ),
                          })
                    }
                    tabIndex={isCur ? 0 : -1}
                    onClick={() => setCurrentIndex(idx)}
                    onKeyDown={(e) => {
                      // Arrow keys move along the map; in Arabic (rtl) left goes forward.
                      const rtl = isRtlDocument()
                      const fwd = rtl ? 'ArrowLeft' : 'ArrowRight'
                      const back = rtl ? 'ArrowRight' : 'ArrowLeft'
                      const last = examData.questions.length - 1
                      let next: number | null = null
                      if (e.key === fwd) next = Math.min(last, idx + 1)
                      else if (e.key === back) next = Math.max(0, idx - 1)
                      else if (e.key === 'Home') next = 0
                      else if (e.key === 'End') next = last
                      if (next === null) return
                      e.preventDefault()
                      setCurrentIndex(next)
                      const tabs =
                        e.currentTarget.parentElement?.querySelectorAll<HTMLElement>('[role="tab"]')
                      tabs?.[next]?.focus()
                    }}
                    className={`relative h-9 w-9 min-h-[36px] min-w-[36px] [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11 rounded-xl text-xs font-medium transition-colors ${
                      isCur
                        ? 'ring-2 ring-indigo-500 font-bold bg-indigo-50 text-ac-text dark:bg-indigo-950/80 dark:text-indigo-300'
                        : isFlg
                          ? 'bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-status-warning-text'
                          : hasAns
                            ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-status-success-text'
                            : 'bg-neutral-100 text-neutral-600 hover:bg-neutral-200 dark:bg-neutral-800 dark:text-faint'
                    }`}
                  >
                    {idx + 1}
                    {isFlg ? (
                      <Flag className="absolute -top-1 end-0 size-3" aria-hidden />
                    ) : hasAns ? (
                      <Check className="absolute -top-1 end-0 size-3" aria-hidden />
                    ) : null}
                  </button>
                )
              })}
            </div>
          </Panel>

          <Sheet
            open={confirmUnanswered !== null}
            onClose={() => setConfirmUnanswered(null)}
            title={t('examsim.confirm.title')}
            footer={
              <>
                <Button variant="ghost" onClick={() => setConfirmUnanswered(null)}>
                  {t('exam.sitting.keepWorking')}
                </Button>
                <Button
                  variant="primary"
                  loading={gradeExamMutation.isPending}
                  onClick={() => {
                    setConfirmUnanswered(null)
                    gradeExamMutation.mutate()
                  }}
                >
                  {t('exam.sitting.submit')}
                </Button>
              </>
            }
          >
            <p className="text-sm text-secondary">
              {t('examsim.confirm.body', { count: confirmUnanswered ?? 0 })}
            </p>
          </Sheet>

          {/* Current Question Body */}
          <Panel className="p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-100 pb-2 dark:border-(--hub-border)">
              <span className="inline-flex items-center rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-semibold uppercase tracking-wider text-ac-text dark:bg-indigo-950/60 dark:text-indigo-300">
                {t('examsim.bloom.badge', { level: bloomLabel(currentQuestion.bloomLevel) })}
              </span>

              <button
                type="button"
                onClick={() => toggleFlag(currentQuestion.cardId)}
                className={`flex items-center gap-1 text-xs font-medium ${
                  isCurrentFlagged ? 'text-status-warning-text' : 'text-faint hover:text-secondary'
                }`}
              >
                <Flag className="h-3.5 w-3.5" />
                {isCurrentFlagged ? t('exam.a11y.question.flagged') : t('exam.sitting.flag')}
              </button>
            </div>

            <div className="text-base font-medium leading-relaxed text-strong">
              {currentQuestion.prompt}
            </div>

            {/* Input: Multiple Choice or Open Text */}
            {currentQuestion.options && currentQuestion.options.length > 0 ? (
              <div className="space-y-2 pt-2">
                {currentQuestion.options.map((opt, oIdx) => (
                  <label
                    key={oIdx}
                    className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm transition-colors ${
                      currentAnswer === opt
                        ? 'border-indigo-500 bg-indigo-50/50 dark:bg-indigo-950/30'
                        : 'border-neutral-200 hover:bg-neutral-50 dark:border-(--hub-border) dark:hover:bg-neutral-900/40'
                    }`}
                  >
                    <input
                      type="radio"
                      name={`q-${currentQuestion.cardId}`}
                      checked={currentAnswer === opt}
                      onChange={() =>
                        setAnswers((prev) => ({ ...prev, [currentQuestion.cardId]: opt }))
                      }
                      className="accent-indigo-500"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            ) : (
              <div className="pt-2">
                <textarea
                  value={currentAnswer}
                  onChange={(e) =>
                    setAnswers((prev) => ({
                      ...prev,
                      [currentQuestion.cardId]: e.target.value,
                    }))
                  }
                  placeholder={t('examsim.answer.placeholder')}
                  rows={4}
                  className="w-full rounded-lg border border-neutral-300 bg-white p-3 text-sm outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 dark:border-(--hub-border) dark:bg-(--hub-panel)"
                />
              </div>
            )}

            {/* Prev / Next Navigation */}
            <div className="flex items-center justify-between pt-4 border-t border-neutral-100 dark:border-(--hub-border)">
              <Button
                variant="ghost"
                disabled={currentIndex === 0}
                onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              >
                {t('exam.sitting.prev')}
              </Button>
              <span className="text-xs text-faint">
                {t('examsim.answeredOf', {
                  answered: answeredCount,
                  outOf: examData.totalQuestions,
                })}
              </span>
              <Button
                disabled={currentIndex === examData.totalQuestions - 1}
                onClick={() => setCurrentIndex((i) => Math.min(examData.totalQuestions - 1, i + 1))}
              >
                {t('exam.sitting.next')}
              </Button>
            </div>
          </Panel>
        </div>
      </MotionSurface>
    )
  }

  // ── VIEW 3: POST-EXAM SCORE & DELAYED FEEDBACK REPORT ─────────────────────
  if (gradedReport) {
    const notGraded = isNotGraded(gradedReport)
    const passed = passedScore(gradedReport)

    return (
      // Report choreography: header rises (ClayIn, beat 0), the score banner
      // pops in (ClayPop — gated by `motionOK`), and the remaining sections
      // follow in 40ms beats; the delayed-feedback question list cascades via
      // Stagger (all totals <300ms, transform/opacity only). Hydration-safe:
      // this view only exists after the user submits an exam (client state) —
      // it never renders on the server, so no pop markup can mismatch SSR
      // output. The error/loading branches above stay instant.
      <div className="container max-w-3xl space-y-6 py-6">
        <MotionSurface id="exam-sim.page">
          <PageHeader title={t('examsim.score.title')} subtitle={t('examsim.score.subtitle')} />
        </MotionSurface>

        {/* Score Banner — pop-in (ClayPop: client-only view, gated by
            `motionOK`; see the component note) */}
        <MotionSurface id="exam-sim.score-banner">
          <Panel className="p-6 text-center space-y-3">
            {notGraded ? (
              // Not-graded state: a sitting with no questions has no score, so
              // the banner shows the absence rather than 0%, and the pass
              // styling below is never reached.
              <div>
                <div className="text-xl font-bold text-tertiary">
                  {t('examsim.score.notGraded')}
                </div>
                <div className="text-sm font-medium text-tertiary">
                  {t('examsim.score.notGradedBody')}
                </div>
              </div>
            ) : (
              <>
                <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-neutral-100 dark:bg-neutral-800">
                  <Award
                    className={`h-10 w-10 ${passed ? 'text-status-success-text' : 'text-status-warning-text'}`}
                  />
                </div>
                <div>
                  <div
                    className={`text-4xl font-extrabold ${passed ? 'text-status-success-text dark:text-status-success-text' : 'text-status-warning-text dark:text-status-warning-text'}`}
                  >
                    <CountUp value={gradedReport.score} />%
                  </div>
                  <div className="text-sm font-medium text-tertiary">
                    {t('exam.review.summary', {
                      correct: gradedReport.correctCount,
                      total: gradedReport.totalQuestions,
                    })}
                  </div>
                </div>
                <p className="text-xs text-faint max-w-md mx-auto">
                  {gradedReport.feedbackSummary}
                </p>
              </>
            )}
          </Panel>
        </MotionSurface>

        {/* Bloom Taxonomy Breakdown — entrance beat 2 */}
        <MotionSurface
          id="exam-sim.page"
          delayS={staggerDelay(2)}
          className="grid grid-cols-3 gap-3"
        >
          {(['remember', 'understand', 'apply'] as const).map((lvl) => {
            const b = gradedReport.bloomBreakdown[lvl] ?? { total: 0, correct: 0 }
            const pct = b.total > 0 ? Math.round((b.correct / b.total) * 100) : 0
            return (
              <Panel key={lvl} className="p-3 text-center space-y-1">
                <div className="text-xs uppercase font-semibold text-faint">{bloomLabel(lvl)}</div>
                <div className="text-xl font-bold">{pct}%</div>
                <div className="text-xs text-tertiary">
                  <bdi dir="ltr">
                    {b.correct} / {b.total}
                  </bdi>
                </div>
              </Panel>
            )
          })}
        </MotionSurface>

        {/* Action: Add Missed Questions to Flashcards — entrance beat 3 */}
        {gradedReport.missedCards.length > 0 && (
          <MotionSurface id="exam-sim.page" delayS={staggerDelay(3)}>
            <Panel className="p-4 bg-amber-50/60 border-amber-200 dark:bg-amber-950/30 dark:border-amber-900/40">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-amber-900 dark:text-amber-200">
                    {t('examsim.misses.title')}
                  </h3>
                  <p className="text-xs text-status-warning-text dark:text-status-warning-text">
                    {t('examsim.misses.found', { count: gradedReport.missedCards.length })}
                    {gradedReport.practice.unavailable.length > 0 &&
                      ` ${t('exam.review.practiceUnavailable', {
                        count: gradedReport.practice.unavailable.length,
                      })}`}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {gradedReport.practice.cardIds.length > 0 && (
                    <Link
                      href={`/review?cardIds=${gradedReport.practice.cardIds.join(',')}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700 [@media(pointer:coarse)]:min-h-11"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      {t('exam.review.practice', { count: gradedReport.practice.cardIds.length })}
                    </Link>
                  )}
                  <Link
                    href={`/voice-tutor?topic=${encodeURIComponent(
                      `Missed exam questions remediation: ${gradedReport.missedCards[0]?.front ?? ''}`,
                    )}`}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-amber-300 bg-white/80 px-3 py-1.5 text-xs font-semibold text-amber-900 shadow-xs hover:bg-white dark:border-amber-700 dark:bg-amber-900/40 dark:text-amber-200 [@media(pointer:coarse)]:min-h-11"
                  >
                    <Mic className="h-3.5 w-3.5" />
                    {t('examsim.misses.voiceDrill')}
                  </Link>
                  {cardsAdded ? (
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-status-success-text dark:text-status-success-text">
                      <CheckCircle2 className="h-4 w-4" /> {t('examsim.misses.added')}
                    </span>
                  ) : (
                    <Button
                      onClick={() => addMissesMutation.mutate(undefined)}
                      disabled={addMissesMutation.isPending}
                    >
                      <PlusCircle className="h-4 w-4 me-1.5" />
                      {t('examsim.misses.add', { count: gradedReport.missedCards.length })}
                    </Button>
                  )}
                </div>
              </div>
            </Panel>
          </MotionSurface>
        )}

        {/* Where the new cards go when the misses came from more than one deck.
            The server refuses instead of picking a deck, so this is the answer to
            its question, not a retry of a failed write. */}
        <Sheet
          open={deckChoices !== null}
          onClose={() => setDeckChoices(null)}
          title={t('examsim.deck.title')}
          footer={
            <Button variant="ghost" onClick={() => setDeckChoices(null)}>
              {t('examsim.deck.cancel')}
            </Button>
          }
        >
          <p className="text-sm text-secondary">{t('examsim.deck.body')}</p>
          <ul className="mt-3 space-y-2">
            {(deckChoices ?? []).map((deck) => (
              <li key={deck.id}>
                <button
                  type="button"
                  onClick={() => addMissesMutation.mutate(deck.id)}
                  className="flex w-full items-center justify-between gap-3 rounded-lg border border-neutral-200 p-3 text-start text-sm hover:bg-neutral-50 dark:border-(--hub-border) dark:hover:bg-neutral-900/40"
                >
                  <span className="font-medium">{deck.name}</span>
                  <span className="text-xs text-tertiary">
                    {t('examsim.deck.count', { count: deck.count })}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Sheet>

        {/* Detailed Question Review — list cascades in (40ms steps, capped
            <300ms); StaggerItem carries the list key, Panel keeps its classes. */}
        <div className="space-y-3">
          <h3 className="text-sm font-semibold uppercase tracking-wider text-tertiary">
            {t('examsim.review.title')}
          </h3>

          <MotionSurface id="exam-sim.page.list" className="space-y-3">
            {gradedReport.results.map((res, idx) => (
              <MotionItem key={res.cardId}>
                <Panel className="p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-faint">
                      {t('examsim.review.q', { index: idx + 1 })} · {bloomLabel(res.bloomLevel)}
                    </span>
                    {res.correct ? (
                      <span className="flex items-center gap-1 text-xs font-semibold text-status-success-text dark:text-status-success-text">
                        <CheckCircle2 className="h-3.5 w-3.5" /> {t('exam.review.right')}
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 text-xs font-semibold text-danger-text dark:text-danger-text">
                        <XCircle className="h-3.5 w-3.5" /> {t('exam.review.wrong')}
                      </span>
                    )}
                  </div>

                  <div className="text-sm font-medium">{res.prompt}</div>

                  <div className="grid gap-2 text-xs pt-1 sm:grid-cols-2">
                    <div className="rounded bg-neutral-50 p-2 dark:bg-neutral-900/50">
                      <span className="font-semibold text-faint block mb-0.5">
                        {t('exam.review.yourAnswer')}
                      </span>
                      <span
                        className={
                          res.correct
                            ? 'text-status-success-text dark:text-status-success-text'
                            : 'text-danger-text dark:text-danger-text'
                        }
                      >
                        {res.userAnswer || t('exam.review.blank')}
                      </span>
                    </div>
                    <div className="rounded bg-neutral-50 p-2 dark:bg-neutral-900/50">
                      <span className="font-semibold text-faint block mb-0.5">
                        {t('exam.review.correctAnswer')}
                      </span>
                      <span className="font-medium text-secondary">
                        {res.correctAnswer || t('examsim.review.seeReference')}
                      </span>
                    </div>
                  </div>

                  {!res.correct && (
                    <div className="pt-1">
                      <Link
                        href={`/voice-tutor?topic=${encodeURIComponent(res.prompt)}&cardId=${res.cardId}`}
                        className="inline-flex items-center gap-1 text-xs font-medium text-ac-text hover:underline dark:text-indigo-400"
                      >
                        <Mic className="h-3 w-3" /> {t('examsim.review.drill')}
                      </Link>
                    </div>
                  )}
                </Panel>
              </MotionItem>
            ))}
          </MotionSurface>
        </div>

        {/* Retake Button — entrance beat 4 */}
        <MotionSurface id="exam-sim.page" delayS={staggerDelay(4)} className="pt-2 text-center">
          <Button
            variant="ghost"
            onClick={() => {
              setGradedReport(null)
              setInExam(false)
            }}
          >
            <RefreshCw className="h-4 w-4 me-2" />
            {t('exam.result.again')}
          </Button>
        </MotionSurface>
      </div>
    )
  }

  return null
}
