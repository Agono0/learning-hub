'use client'

import React from 'react'

/**
 * Lesson player (?id=). The order is deliberate:
 *   summary (advance organizer, Ausubel 1960) → theory → worked examples
 *   revealed step by step, predicting each next step first (worked-example +
 *   self-explanation effects) → key terms hidden until tapped (retrieval, not
 *   re-reading) → practice (every exercise is a scheduled review card) →
 *   reflection prompts (elaboration) → complete.
 * No study time is counted or sent: a lesson view is a completion event (LMS-206 rule 1).
 */
import { Suspense, useEffect, useState } from 'react'
import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  BookMarked,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  GraduationCap,
  Lock,
  PartyPopper,
  Sparkles,
} from 'lucide-react'
import { curriculumApi, curriculumKeys, type LessonView } from '@/lib/curriculum-api'
import { useIdParam } from '@/lib/use-id-param'
import { Badge, Button, Callout, EmptyState, Panel, Skeleton } from '@/ui'
import { LoadFailure } from '@/ui/LoadFailure'
import { Markdown } from '@/ui/Markdown'
import { ExercisePractice } from '@/ui/exercises'
import { ContentBlock, ContentText } from '@/components/ContentText'
import { staggerDelay } from '@/lib/motion'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { reportWriteFailure } from '@/lib/write-failure'
import { useStoredSetting } from '@/lib/settings-store'
import { LessonDiscussion } from './LessonDiscussion'
import { UnitFeedbackAction } from '@/components/UnitFeedbackAction'
import { MotionSurface } from '@/motion'
import { useCoursesT } from '../use-courses-t'

type Content = NonNullable<LessonView['lesson']['content']>

/**
 * Opening a lesson reports that it started, and nothing else: no timer, no time on page, no scroll
 * depth (LMS-206 rule 1). A lesson view is a completion event, not a recording of the session.
 */
function useLessonStart(lessonId: number | null) {
  useEffect(() => {
    if (lessonId === null) return
    void curriculumApi.lessonAction(lessonId, { action: 'start' })
  }, [lessonId])
}

function WorkedExample({
  example,
  index,
}: {
  example: NonNullable<Content['workedExamples']>[number]
  index: number
}) {
  const t = useCoursesT()
  const [shown, setShown] = useState(0)
  const allShown = shown >= example.steps.length
  // ClayIn gives the panel a one-shot rise on mount; the step-reveal state below
  // never re-triggers it (delayS is stable). SSR-safe: final state rendered
  // server-side, hidden state applied imperatively client-side only when
  // motionOK() allows.
  return (
    <MotionSurface id="courses.lesson.page" delayS={staggerDelay(1 + index)}>
      <Panel title={example.title ?? t.t('cls.lesson.workedExample', { n: index + 1 })}>
        <Markdown>{example.problem}</Markdown>
        <ol className="space-y-2">
          {example.steps.slice(0, shown).map((step, i) => (
            <li
              key={i}
              className="flex gap-2 rounded-xl bg-neutral-50 px-3 py-2 text-sm dark:bg-(--hub-panel)"
            >
              <span className="font-semibold tabular-nums text-ac-text">{i + 1}.</span>
              <Markdown className="min-w-0 flex-1">{step}</Markdown>
            </li>
          ))}
        </ol>
        {!allShown ? (
          <div className="space-y-1">
            <p className="text-xs text-tertiary">{t.t('cls.lesson.predict', { n: shown + 1 })}</p>
            <Button
              variant="ghost"
              icon={<Eye className="h-4 w-4" />}
              onClick={() => setShown((s) => s + 1)}
            >
              {t.t('cls.lesson.showStep', { n: shown + 1, total: example.steps.length })}
            </Button>
          </div>
        ) : (
          example.answer && (
            <Callout tone="success" title={t.t('cls.lesson.answer')}>
              <Markdown>{example.answer}</Markdown>
            </Callout>
          )
        )}
      </Panel>
    </MotionSurface>
  )
}

function KeyTerms({ terms }: { terms: NonNullable<Content['keyTerms']> }) {
  const tr = useCoursesT()
  const [open, setOpen] = useState<Set<number>>(new Set())
  // One-shot panel rise on mount (ClayIn); term toggles below never re-trigger
  // it. SSR-safe: final state server-side, imperative hide client-side only
  // when motionOK() allows.
  return (
    <MotionSurface id="courses.lesson.page" delayS={staggerDelay(1)}>
      <Panel
        title={
          <span className="flex items-center gap-2">
            <BookMarked className="h-4 w-4" /> {tr.t('cls.lesson.keyTerms')}
          </span>
        }
      >
        <dl className="grid gap-2 sm:grid-cols-2">
          {terms.map((t, i) => (
            <button
              key={i}
              type="button"
              aria-expanded={open.has(i)}
              onClick={() =>
                setOpen((s) => new Set(s.has(i) ? [...s].filter((x) => x !== i) : [...s, i]))
              }
              className="rounded-xl border border-neutral-200 p-3 text-start dark:border-(--hub-border)"
            >
              <dt className="font-medium">{t.term}</dt>
              <dd
                className={open.has(i) ? 'mt-1 text-sm text-secondary' : 'mt-1 text-xs text-faint'}
              >
                {open.has(i) ? t.definition : tr.t('cls.lesson.whatMeans')}
              </dd>
            </button>
          ))}
        </dl>
      </Panel>
    </MotionSurface>
  )
}

/**
 * Practice block. GSAP moment for this page: the exercise cards rise in with a
 * capped stagger when the section scrolls into view (the section itself is not
 * framer-animated — one animation owner per element).
 */
function PracticeSection({
  exercises,
  answered,
  onAnswered,
}: {
  exercises: LessonView['exercises']
  answered: number
  onAnswered: () => void
}) {
  const revealRef = useGsapReveal<HTMLElement>()
  const t = useCoursesT()
  return (
    <section ref={revealRef} className="space-y-3" aria-label={t.t('cls.lesson.practice')}>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="text-lg font-semibold">{t.t('cls.lesson.practice')}</h2>
        <span className="text-xs text-tertiary">
          {t.t('cls.lesson.answered', { done: answered, total: exercises.length })}
        </span>
      </div>
      {exercises.map((e, i) => (
        <ExercisePractice
          key={e.cardId}
          cardId={e.cardId}
          exercise={e.exercise}
          index={i + 1}
          total={exercises.length}
          onAnswered={onAnswered}
        />
      ))}
    </section>
  )
}

function Lesson() {
  const id = useIdParam()
  const qc = useQueryClient()
  const locale = useStoredSetting<string>('language.locale')
  const t = useCoursesT()
  useLessonStart(id)
  const [reflections, setReflections] = useState<string[]>([])
  const [answered, setAnswered] = useState(0)
  const [pretestOpen, setPretestOpen] = useState(false)
  const [pretestDone, setPretestDone] = useState(false)
  // Whether the reflection answers are on the server, said next to the fields they belong to.
  const [reflectState, setReflectState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle')
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: curriculumKeys.lesson(id ?? 0),
    queryFn: () => curriculumApi.lesson(id!),
    enabled: id !== null,
  })

  const complete = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.lessonProgress'),
    mutationFn: () => curriculumApi.lessonAction(id!, { action: 'complete', reflections }),
    onSuccess: () => qc.invalidateQueries({ queryKey: curriculumKeys.all }),
  })

  // A reflection is the only durable thing a learner writes on this page, so it is saved when the
  // field is left rather than only when the lesson is marked complete three sections further down.
  const saveReflections = useMutation({
    onMutate: () => setReflectState('saving'),
    mutationFn: (values: string[]) =>
      curriculumApi.lessonAction(id!, { action: 'reflect', reflections: values }),
    onSuccess: () => setReflectState('saved'),
    onError: () => setReflectState('error'),
  })

  if (id === null)
    return (
      <EmptyState
        title={t.t('cls.lesson.none')}
        action={
          <Link className="btn" href="/courses">
            {t.t('cls.exam.allCourses')}
          </Link>
        }
      />
    )
  if (isLoading)
    return (
      <div className="space-y-4" aria-busy="true" aria-label={t.t('cls.lesson.loading')}>
        <Skeleton className="h-9 w-72" />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    )
  if (error)
    return (
      <LoadFailure error={error} what="failure.what.currentLesson" onRetry={() => void refetch()} />
    )
  if (!data) return <Callout tone="danger">{t.t('cls.lesson.notFound')}</Callout>

  const { lesson, course, module, exercises } = data
  const content = lesson.content ?? { body: '' }
  const prompts = content.reflection ?? []
  const done = data.status === 'completed' || complete.isSuccess

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <nav
        className="flex min-w-0 flex-wrap items-center gap-1 text-sm text-tertiary"
        aria-label={t.t('cls.lesson.breadcrumb')}
      >
        <Link
          href={`/courses/course?id=${course.id}`}
          className="inline-flex min-w-0 max-w-full items-center truncate [@media(pointer:coarse)]:min-h-11 hover:underline"
        >
          {course.emoji} {course.title}
        </Link>
        <span className="inline-flex min-w-0 max-w-full items-center gap-1">
          <span aria-hidden>/</span>
          <span dir="auto" className="min-w-0 truncate">
            {module.title}
          </span>
        </span>
      </nav>

      {/* Where the learner is, in the course: a segmented track of the course's own lessons (one
          segment per lesson, done ones filled, this one ringed). It stays on screen while the
          lesson scrolls, and each segment links to its lesson. */}
      <div className="sticky top-0 z-10 space-y-2 bg-white/95 dark:bg-(--hub-panel)/95 py-2 backdrop-blur supports-[backdrop-filter]:bg-surface/80">
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-tertiary">
          {data.position.total > 0 && (
            <span>
              {t.t('cls.lesson.position', { n: data.position.index, total: data.position.total })}
            </span>
          )}
          <span>
            {t.t('cls.lesson.courseProgress', {
              done: data.courseProgress.completed,
              total: data.courseProgress.total,
            })}
          </span>
        </div>
        {data.track.length > 0 && (
          <Link
            href={`/courses/course?id=${course.id}`}
            aria-label={t.t('cls.lesson.trackLabel')}
            className="flex min-w-0 items-center rounded-md [@media(pointer:coarse)]:min-h-11"
          >
            {/* The dots are decoration: where the learner is in the course, at a glance. The
                target is this one link to the course's lesson list. Per-dot links were 8px tall,
                and widening them would have overlapped their neighbours' taps. */}
            <ol aria-hidden className="flex w-full gap-1">
              {data.track.map((step) => (
                <li key={step.id} className="min-w-0 flex-1">
                  <span
                    className={`block h-2 rounded-full [@media(pointer:coarse)]:h-3 ${
                      step.status === 'completed'
                        ? 'bg-indigo-500 dark:bg-indigo-400'
                        : 'bg-surface-elevated'
                    } ${step.current ? 'ring-2 ring-ac-text ring-offset-1 ring-offset-surface' : ''}`}
                  />
                </li>
              ))}
            </ol>
          </Link>
        )}
      </div>

      {/* Lesson rhythm: header is the first beat, then the step sections rise in
          sequence. The pretest and practice areas stay instant (they hold the
          interactive ExercisePractice components). SSR-safe: ClayIn renders the
          final state server-side and animates client-side only when motionOK(). */}
      <MotionSurface id="courses.lesson.page">
        <header className="space-y-2">
          {data.position.total > 0 && (
            <p className="text-xs text-tertiary">
              {t.t('cls.lesson.position', { n: data.position.index, total: data.position.total })}
            </p>
          )}
          <h1 dir="auto" className="text-2xl font-bold tracking-tight">
            {lesson.title}
          </h1>
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone="accent">
              {LESSON_TYPE_KEY[lesson.type] ? t.t(LESSON_TYPE_KEY[lesson.type]) : lesson.type}
            </Badge>
            {lesson.estMinutes && (
              <Badge>{t.t('cls.lesson.minutes', { n: lesson.estMinutes })}</Badge>
            )}
            {done && (
              <Badge tone="success">
                <CheckCircle2 className="h-3 w-3" /> {t.t('cls.lesson.completed')}
              </Badge>
            )}
          </div>
          {lesson.objective && (
            <p className="text-sm">
              <span className="font-medium">{t.t('cls.lesson.goal')}</span> {lesson.objective}
            </p>
          )}
        </header>
      </MotionSurface>

      {data.locked && !done && (
        <Callout
          tone="warning"
          title={
            <span className="flex items-center gap-1">
              <Lock className="h-4 w-4" /> {t.t('cls.lesson.lockedTitle')}
            </span>
          }
        >
          {t.t('cls.lesson.lockedBody')}
        </Callout>
      )}

      {content.summary && (
        <MotionSurface id="courses.lesson.page" delayS={staggerDelay(1)}>
          <Callout tone="accent" title={t.t('cls.lesson.nutshell')}>
            <Markdown>{content.summary}</Markdown>
          </Callout>
        </MotionSurface>
      )}

      {exercises.length > 0 && !done && (
        <section className="space-y-3 rounded-2xl border border-dashed border-line p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-ac-text flex items-center gap-1.5 dark:text-indigo-300">
                <Sparkles className="h-4 w-4 text-status-warning-text" />
                {t.t('cls.lesson.pretestTitle')}
              </h2>
              <p className="mt-0.5 text-xs text-faint">{t.t('cls.lesson.pretestBody')}</p>
            </div>
            {pretestOpen ? (
              <button
                type="button"
                onClick={() => setPretestOpen(false)}
                className="text-xs text-faint hover:text-strong"
              >
                {t.t('cls.lesson.pretestSkip')}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setPretestOpen(true)}
                className="btn-ghost text-xs border border-indigo-500/40 text-ac-text dark:text-indigo-300"
              >
                {t.t('cls.lesson.pretestTake')}
              </button>
            )}
          </div>

          {pretestOpen && (
            <div className="space-y-3 pt-2">
              <ExercisePractice
                cardId={exercises[0].cardId}
                exercise={exercises[0].exercise}
                isPretest
                onAnswered={() => setPretestDone(true)}
              />
              {pretestDone && (
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => setPretestOpen(false)}
                    className="btn text-xs"
                  >
                    {t.t('cls.lesson.pretestContinue')}
                  </button>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Theory sections rise in sequence (index-capped delays keep the total
          stagger under the motion law's 300ms budget). ClayIn as="section" keeps
          the original semantic tag and classes. */}
      {(content.theory ?? []).map((section, i) => (
        <MotionSurface
          id="courses.lesson.page"
          key={i}
          as="section"
          className="space-y-2"
          delayS={staggerDelay(1 + i)}
        >
          {section.heading && (
            <h2 className="text-lg font-semibold">
              <ContentText
                text={section.heading}
                courseLanguage={course.language}
                testId="theory-heading"
              />
            </h2>
          )}
          <ContentBlock text={section.body} courseLanguage={course.language} testId="theory-body">
            <Markdown>{section.body}</Markdown>
          </ContentBlock>
        </MotionSurface>
      ))}

      {(content.workedExamples ?? []).map((ex, i) => (
        <WorkedExample key={i} example={ex} index={i} />
      ))}

      {content.keyTerms && content.keyTerms.length > 0 && <KeyTerms terms={content.keyTerms} />}

      {exercises.length > 0 && (
        <PracticeSection
          exercises={exercises}
          answered={answered}
          onAnswered={() => setAnswered((n) => n + 1)}
        />
      )}

      {prompts.length > 0 && (
        <MotionSurface id="courses.lesson.page" delayS={staggerDelay(1)}>
          <Panel title={t.t('cls.lesson.reflect')}>
            <p className="text-xs text-tertiary">{t.t('cls.lesson.reflectHint')}</p>
            {prompts.map((q, i) => (
              <label key={i} className="block space-y-1">
                <span className="text-sm font-medium">{q}</span>
                <textarea
                  className="input min-h-20"
                  value={reflections[i] ?? data.progress?.reflections?.[i] ?? ''}
                  onChange={(e) =>
                    setReflections((r) => {
                      // A hole is not a value. Answering the second prompt before the first left
                      // index 0 empty, JSON.stringify wrote it as null, and the completion payload
                      // was refused with a 400 by the handler's schema before completeLesson ran -
                      // so the lesson never completed for anyone who skipped a prompt. The array is
                      // sized to the prompts and every gap is a string, which fixes it for every
                      // caller of the payload rather than only for the one that sends it.
                      const next = Array.from(
                        { length: prompts.length },
                        (_, j) => r[j] ?? data.progress?.reflections?.[j] ?? '',
                      )
                      next[i] = e.target.value
                      return next
                    })
                  }
                  onBlur={() => {
                    const values = prompts.map(
                      (_, j) => reflections[j] ?? data.progress?.reflections?.[j] ?? '',
                    )
                    if (values.some((v) => v.trim().length > 0)) saveReflections.mutate(values)
                  }}
                />
              </label>
            ))}
            <p role="status" className="text-xs text-tertiary">
              {reflectState === 'saving'
                ? t.t('cls.lesson.saving')
                : reflectState === 'saved'
                  ? t.t('cls.lesson.saved')
                  : reflectState === 'error'
                    ? t.t('cls.lesson.saveError')
                    : t.t('cls.lesson.saveHint')}
            </p>
          </Panel>
        </MotionSurface>
      )}

      {content.resources && content.resources.length > 0 && (
        <MotionSurface id="courses.lesson.page" delayS={staggerDelay(2)}>
          <Panel title={t.t('cls.lesson.goDeeper')}>
            <ul className="space-y-1 text-sm">
              {content.resources.map((r, i) => (
                <li key={i}>
                  <a
                    href={r.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-ac-text underline underline-offset-2 dark:text-indigo-300"
                  >
                    {r.title} <ExternalLink className="h-3 w-3" />
                  </a>
                  {r.kind && <span className="ms-1 text-xs text-tertiary">({r.kind})</span>}
                </li>
              ))}
            </ul>
          </Panel>
        </MotionSurface>
      )}

      <Panel title={t.t('cls.lesson.nextStep')}>
        {complete.isSuccess ? (
          <div className="flex items-center gap-2 text-sm" role="status">
            <PartyPopper className="h-5 w-5 text-status-warning-text" />
            {complete.data.xpEarned
              ? t.t('cls.lesson.completeXp', { xp: complete.data.xpEarned })
              : t.t('cls.lesson.complete')}
          </div>
        ) : !done ? (
          <div className="space-y-2">
            <p className="text-sm text-faint">{t.t('cls.lesson.nextMark')}</p>
            <Button
              icon={<CheckCircle2 className="h-4 w-4" />}
              loading={complete.isPending}
              onClick={() => complete.mutate()}
            >
              {t.t('cls.lesson.markComplete')}
            </Button>
          </div>
        ) : null}
        {done && (
          <p className="text-sm">
            {data.neighbours.next
              ? t.t('cls.lesson.upNext', { title: data.neighbours.next.title })
              : t.t('cls.lesson.nextLastLesson')}
          </p>
        )}
        <div className="flex items-center justify-between gap-2">
          {data.prevLessonId ? (
            <Link href={`/courses/lesson?id=${data.prevLessonId}`} className="btn-ghost">
              <ChevronLeft className="h-4 w-4 rtl:-scale-x-100" /> {t.t('cls.lesson.previous')}
            </Link>
          ) : (
            <span />
          )}
          {data.nextLessonId ? (
            <Link href={`/courses/lesson?id=${data.nextLessonId}`} className="btn-ghost">
              {t.t('cls.lesson.next')} <ChevronRight className="h-4 w-4 rtl:-scale-x-100" />
            </Link>
          ) : (
            <Link href={`/courses/course?id=${course.id}`} className="btn-ghost">
              {t.t('cls.exam.backShort')} <ChevronRight className="h-4 w-4 rtl:-scale-x-100" />
            </Link>
          )}
        </div>
      </Panel>

      {data.exam && (
        <Panel
          title={t.t('cls.lesson.examTitle')}
          icon={<GraduationCap className="h-5 w-5 text-ac-text dark:text-indigo-300" />}
          className="border-indigo-500/30"
        >
          <p className="text-xs text-faint">
            {t.t('cls.exam.subtitle', {
              count: data.exam.questions,
              pass:
                data.exam.passScore === null
                  ? 'none'
                  : String(Math.round(data.exam.passScore * 100)),
            })}
            {data.exam.minutes
              ? ` · ${t.t('cls.exam.aboutMinutes', { n: data.exam.minutes })}`
              : ''}
          </p>
          <p className="text-sm">
            {data.courseProgress.total > 0 &&
            data.courseProgress.completed >= data.courseProgress.total
              ? t.t('cls.lesson.examReady')
              : t.t('cls.lesson.examLater')}
          </p>
          <p className="text-xs text-faint">
            {t.t('cls.lesson.courseProgress', {
              done: data.courseProgress.completed,
              total: data.courseProgress.total,
            })}
            {data.exam.bestScore !== null
              ? ` · ${t.t('cls.lesson.examBest', { best: Math.round(data.exam.bestScore * 100) })}`
              : ''}
          </p>
          <div className="flex justify-end">
            <Link href={`/courses/exam?id=${course.id}`} className="btn">
              {t.t('cls.lesson.examOpen')} <ChevronRight className="h-4 w-4 rtl:-scale-x-100" />
            </Link>
          </div>
        </Panel>
      )}

      {/* Questions under the lesson (spec 20.9): the panel reads the threads the server lets this
          viewer read, and every action is checked again there. */}
      <LessonDiscussion courseId={course.id} lessonId={lesson.id} locale={locale} />

      {/* Notes to the author of this unit (spec 20.22 LMS-216): the unit is fixed by the page, so
          the learner writes where the confusion happened instead of naming a unit id elsewhere. */}
      <UnitFeedbackAction courseId={String(course.id)} unitId={String(lesson.id)} locale={locale} />
    </div>
  )
}

const LESSON_TYPE_KEY: Record<string, string> = {
  concept: 'cls.ltype.concept',
  practice: 'cls.ltype.practice',
  reading: 'cls.ltype.reading',
  video: 'cls.ltype.video',
  project: 'cls.ltype.project',
  review: 'cls.ltype.review',
}

export default function LessonPage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4" aria-hidden>
          <Skeleton className="h-9 w-72" />
          <Skeleton className="h-24 w-full" />
          <Skeleton className="h-40 w-full" />
        </div>
      }
    >
      <Lesson />
    </Suspense>
  )
}
