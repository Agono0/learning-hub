'use client'

import React from 'react'

/**
 * Final exam (?id= course). Answer everything, then submit once: the server
 * grades every question and returns per-question feedback. The time limit is
 * shown as guidance only — a calm exam measures knowledge, not panic.
 */
import { Suspense, useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Award, CheckCircle2, ChevronLeft, Clock, XCircle } from 'lucide-react'
import { curriculumApi, curriculumKeys, type ExamResult } from '@/lib/curriculum-api'
import { useIdParam } from '@/lib/use-id-param'
import { Badge, Button, ButtonLink, Callout, EmptyState, PageHeader, Panel, Skeleton } from '@/ui'
import { LoadFailure } from '@/ui/LoadFailure'
import { Markdown } from '@/ui/Markdown'
import {
  ExerciseInput,
  defaultAnswer,
  isAnswerReady,
  toExamAnswer,
  type AnswerValue,
} from '@/ui/exercises'
import { useGsapCountUp } from '@/lib/useGsapCountUp'
import { reportWriteFailure } from '@/lib/write-failure'
import { MotionSurface } from '@/motion'
import { ReportMarkedAnswer } from '@/components/course-authoring/ReportMarkedAnswer'
import { motionOK } from '@/lib/motion'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../courses-lane-catalogs'

/**
 * A sentence with one live element in it (the counting-up score). The translator fills the slot with a
 * marker, the sentence is cut there, and the element goes in between, so the word order is whatever
 * the language's own template says.
 */
const SLOT = '\u0001'
function withSlot(sentence: string, node: React.ReactNode): React.ReactNode {
  const [before = '', after = ''] = sentence.split(SLOT)
  return (
    <>
      {before}
      {node}
      {after}
    </>
  )
}

/**
 * GSAP moment for this page: the exam score counts up from the previous value
 * on the result banner. SSR and reduced-motion render the final number (the
 * hook only rewrites textContent client-side when motionOK()).
 */
function CountUp({ value }: { value: number }) {
  const ref = useGsapCountUp(value)
  return <span ref={ref}>{value}</span>
}

/** Loading skeleton shaped like the exam page (header + question panels). */
function ExamSkeleton() {
  return (
    <div className="space-y-4" aria-hidden>
      <Skeleton className="h-9 w-72" />
      <Skeleton className="h-32 w-full" />
      <Skeleton className="h-32 w-full" />
    </div>
  )
}

function Exam() {
  const id = useIdParam()
  const locale = useStoredSetting<string>('language.locale')
  const t = useAppTranslator(locale)
  const qc = useQueryClient()
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: curriculumKeys.exam(id ?? 0),
    queryFn: () => curriculumApi.exam(id!),
    enabled: id !== null,
  })
  const [answers, setAnswers] = useState<(AnswerValue | undefined)[]>([])
  const [result, setResult] = useState<ExamResult | null>(null)
  const submit = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.exam'),
    mutationFn: () =>
      curriculumApi.submitExam(
        id!,
        data!.exercises.map((e, i) => toExamAnswer(e, answers[i])),
      ),
    onSuccess: (r) => {
      setResult(r)
      void qc.invalidateQueries({ queryKey: curriculumKeys.all })
      window.scrollTo({ top: 0, behavior: motionOK() ? 'smooth' : 'auto' })
    },
  })

  // NTI-124: a reminder links to the exam itself with `&exam=<id>`. When that id is one
  // of the exam dates tied to this course, the exam header is highlighted and scrolled
  // to; when it is not, the page says so and offers the course view, which is what the
  // link did before this existed. The match is decided by the course's own exam rows
  // (`examIds` on the response), never by the id in the URL on its own.
  const [requestedExam, setRequestedExam] = useState<number | null>(null)
  const examRef = useRef<HTMLDivElement | null>(null)
  useEffect(() => {
    const raw = new URLSearchParams(window.location.search).get('exam')
    const n = raw === null ? NaN : Number(raw)
    setRequestedExam(Number.isInteger(n) && n > 0 ? n : null)
  }, [])
  const examIds = data?.examIds ?? []
  const examMatches = requestedExam !== null && examIds.includes(requestedExam)
  useEffect(() => {
    if (examMatches)
      examRef.current?.scrollIntoView({ block: 'start', behavior: motionOK() ? 'smooth' : 'auto' })
  }, [examMatches])

  if (id === null)
    return (
      <EmptyState
        title={t.t('cls.exam.noCourse')}
        action={
          <Link className="btn" href="/courses">
            {t.t('cls.exam.allCourses')}
          </Link>
        }
      />
    )
  if (isLoading) return <ExamSkeleton />
  if (error)
    return (
      <LoadFailure error={error} what="failure.what.currentExam" onRetry={() => void refetch()} />
    )
  if (!data) return <Callout tone="danger">{t.t('cls.exam.noExam')}</Callout>

  const unanswered = data.exercises.filter(
    (e, i) => !isAnswerReady(e, answers[i] ?? defaultAnswer(e)),
  ).length

  return (
    <div className="mx-auto max-w-3xl space-y-4">
      <Link
        href={`/courses/course?id=${id}`}
        className="inline-flex items-center [@media(pointer:coarse)]:min-h-11 text-sm text-tertiary hover:underline"
      >
        <ChevronLeft className="inline h-4 w-4 align-text-bottom rtl:-scale-x-100" aria-hidden />
        {t.t('cls.exam.back')}
      </Link>
      {/* Entrance beat: header first. SSR-safe — ClayIn renders the final state
          server-side and animates client-side only when motionOK() allows. */}
      {requestedExam !== null && !examMatches && (
        <Callout tone="neutral" title={t.t('cls.exam.wrongTitle')}>
          {t.t('cls.exam.wrongBody', { n: requestedExam })}{' '}
          <Link className="underline" href={`/courses/course?id=${id}`}>
            {t.t('cls.exam.openCourse')}
          </Link>
        </Callout>
      )}
      <MotionSurface id="courses.exam.page">
        <div
          ref={examRef}
          data-testid="exam-header"
          data-highlighted={examMatches ? 'true' : 'false'}
          className={examMatches ? 'rounded-xl ring-2 ring-(--ac-strong) ring-offset-2' : undefined}
        >
          <PageHeader
            title={t.t('cls.exam.title')}
            subtitle={
              t.t('cls.exam.subtitle', {
                count: data.exercises.length,
                pass: data.passScore === null ? 'none' : String(Math.round(data.passScore * 100)),
              }) +
              (data.bestScore !== null
                ? t.t('cls.exam.best', { best: Math.round(data.bestScore * 100) })
                : '')
            }
            icon={
              data.minutes ? (
                <Clock
                  className="h-5 w-5 text-faint"
                  aria-label={t.t('cls.exam.aboutMinutes', { n: data.minutes })}
                />
              ) : undefined
            }
          />
        </div>
      </MotionSurface>

      {result && (
        <MotionSurface id="courses.exam.page">
          <Callout
            tone={result.passed ? 'success' : 'warning'}
            title={
              result.passed
                ? withSlot(
                    t.t('cls.exam.passed', { score: SLOT }),
                    <CountUp value={Math.round(result.score * 100)} />,
                  )
                : withSlot(
                    t.t('cls.exam.failed', {
                      score: SLOT,
                      need:
                        result.passScore === null
                          ? 'none'
                          : String(Math.round(result.passScore * 100)),
                    }),
                    <CountUp value={Math.round(result.score * 100)} />,
                  )
            }
          >
            {result.passed ? (
              result.certificate?.eligible ? (
                <Link
                  href={`/courses/certificate?id=${id}`}
                  className="mt-2 inline-flex items-center gap-1 font-medium underline"
                >
                  <Award className="h-4 w-4" /> {t.t('cls.exam.claim')}
                </Link>
              ) : (
                <p>
                  {t.t('cls.exam.certMissing', {
                    missing: (result.certificate?.missing ?? []).join('; '),
                  })}
                </p>
              )
            ) : (
              <p>{t.t('cls.exam.retryAdvice')}</p>
            )}
          </Callout>
          {/* A failed attempt asks the learner to practise and retry, so practice is the one primary
              action and the way back stays quiet under it. A pass keeps only the quiet link. */}
          <div className="mt-3 flex flex-col items-start gap-2" data-testid="exam-next-steps">
            {!result.passed && (
              <ButtonLink href={`/review?courseId=${id}`} data-testid="exam-next-practice">
                {t.t('cls.exam.nextPractice')}
              </ButtonLink>
            )}
            <ButtonLink href={`/courses/course?id=${id}`} variant="ghost">
              {t.t('cls.exam.nextCourse')}
            </ButtonLink>
          </div>
        </MotionSurface>
      )}

      {data.minutes && !result && (
        <p className="text-xs text-tertiary">{t.t('cls.exam.suggested', { n: data.minutes })}</p>
      )}

      {/* Question panels reveal on scroll (once) — a calm exam reads section by
          section; in-view panels reveal immediately, inputs stay fully
          interactive. SSR-safe via the foundation's imperative hiding. */}
      {data.exercises.map((exercise, i) => {
        const r = result?.results[i]
        return (
          <MotionSurface id="courses.exam.page" when="view" key={i}>
            <Panel
              title={
                <span className="text-tertiary">{t.t('cls.exam.question', { n: i + 1 })}</span>
              }
              actions={
                r ? (
                  r.correct ? (
                    <CheckCircle2
                      className="h-5 w-5 text-status-success-text"
                      aria-label={t.t('cls.exam.correct')}
                    />
                  ) : (
                    <XCircle
                      className="h-5 w-5 text-danger-text"
                      aria-label={t.t('cls.exam.incorrect')}
                    />
                  )
                ) : !isAnswerReady(exercise, answers[i] ?? defaultAnswer(exercise)) ? (
                  <Badge tone="warning" data-testid="unanswered-marker">
                    {t.t('cls.exam.unanswered')}
                  </Badge>
                ) : undefined
              }
            >
              <Markdown>{exercise.prompt}</Markdown>
              <ExerciseInput
                exercise={exercise}
                value={answers[i] ?? defaultAnswer(exercise)}
                disabled={Boolean(result) || submit.isPending}
                onChange={(v) =>
                  setAnswers((a) => {
                    const next = [...a]
                    next[i] = v
                    return next
                  })
                }
              />
              {r && (
                <div className="space-y-1 text-sm">
                  {r.feedback.map((f, j) => (
                    <p key={j}>{f}</p>
                  ))}
                  {r.explanation && <Markdown className="text-secondary">{r.explanation}</Markdown>}
                  {data.itemKeys?.[i] ? <ReportMarkedAnswer itemId={data.itemKeys[i]!} /> : null}
                </div>
              )}
            </Panel>
          </MotionSurface>
        )
      })}

      {!result ? (
        <div className="flex flex-wrap items-center gap-3">
          <Button loading={submit.isPending} onClick={() => submit.mutate()}>
            {t.t('cls.exam.submit')}
          </Button>
          {unanswered > 0 && (
            <span className="text-xs text-tertiary" data-testid="unanswered-summary">
              {t.t('cls.exam.unansweredSummary', { n: unanswered })}
            </span>
          )}
        </div>
      ) : (
        <Button
          variant="ghost"
          onClick={() => {
            setResult(null)
            setAnswers([])
          }}
        >
          {t.t('cls.exam.retake')}
        </Button>
      )}
    </div>
  )
}

export default function ExamPage() {
  return (
    <Suspense fallback={<ExamSkeleton />}>
      <Exam />
    </Suspense>
  )
}
