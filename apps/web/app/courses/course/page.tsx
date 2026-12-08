'use client'

import React from 'react'

/**
 * Course overview (?id=): what you'll learn, the syllabus with your progress,
 * projects (tick their checklists), the final exam and the certificate.
 * Lessons whose prerequisites you haven't mastered yet are marked
 * "recommended later" — never blocked.
 */
import { Suspense, useMemo, useState } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  CircleDot,
  ClipboardCopy,
  Download,
  FileQuestion,
  Hammer,
  Lock,
  Play,
  Shuffle,
  Sparkles,
} from 'lucide-react'
import { curriculumApi, curriculumKeys, type CourseOverview } from '@/lib/curriculum-api'
import { writeClipboardText } from '@/lib/clipboard'
import { useIdParam } from '@/lib/use-id-param'
import { CourseLanguageLine } from '@/components/CourseLanguageLine'
import { CourseTeachingLine } from '@/components/CourseTeachingLine'
import { CourseTeachingSystemPanel } from '@/components/CourseTeachingSystemPanel'
import { CourseKeepsSection } from '@/components/CourseKeepsSection'
import { CourseAnnouncementsPanel } from '@/components/CourseAnnouncementsPanel'
import { CourseBankPinPanel } from '@/components/CourseBankPinPanel'
import { ExamAttemptsPanel } from '@/components/ExamAttemptsPanel'
import { PassMarkPanel } from '@/components/PassMarkPanel'
import { CertificatePanel } from '@/components/CertificatePanel'
import { RecertificationPanel } from '@/components/RecertificationPanel'
import { CompletionAuditPanel } from '@/components/CompletionAuditPanel'
import { CourseOutlinePanel } from '@/components/CourseOutlinePanel'
import { PlacementLink } from '@/components/PlacementLink'
import { LearnerExportPanel } from '@/components/LearnerExportPanel'
import { LearnerRecordPanel } from '@/components/LearnerRecordPanel'
import { CourseEnrolmentPanel } from '@/components/CourseEnrolmentPanel'
import { CourseLifecyclePanel } from '@/components/CourseLifecyclePanel'
import { AuthoringLogSection } from '@/components/AuthoringLogPanel'
import { useStoredSetting } from '@/lib/settings-store'
import { languageState } from '@learning-hub/core/courses'
import { CoveragePaceCard } from '@/components/CoveragePaceCard'
import { apiDownload, apiGet } from '@/lib/transport'
import {
  Badge,
  Button,
  Callout,
  EmptyState,
  PageHeader,
  Panel,
  ProgressBar,
  ProgressRing,
  Sheet,
  Skeleton,
  TextArea,
} from '@/ui'
import { LoadFailure } from '@/ui/LoadFailure'
import { Markdown } from '@/ui/Markdown'
import { staggerDelay } from '@/lib/motion'
import { useGsapReveal } from '@/lib/useGsapReveal'
import { reportWriteFailure } from '@/lib/write-failure'
import { MotionSurface } from '@/motion'
import '../courses-lane-catalogs'
import { useCoursesT } from '../use-courses-t'

type Lesson = CourseOverview['modules'][number]['lessons'][number]

/** Literal keys, so the catalog checks can see every one of them. */
const LEVEL_KEY: Record<string, string> = {
  beginner: 'cls.level.beginner',
  intermediate: 'cls.level.intermediate',
  advanced: 'cls.level.advanced',
}

const LESSON_STATUS_KEY = {
  completed: 'cls.course.status.completed',
  in_progress: 'cls.course.status.in_progress',
  not_started: 'cls.course.status.not_started',
} as const

function LessonRow({ lesson }: { lesson: Lesson }) {
  const t = useCoursesT()
  const Icon =
    lesson.status === 'completed'
      ? CheckCircle2
      : lesson.status === 'in_progress'
        ? CircleDot
        : lesson.locked
          ? Lock
          : Circle
  return (
    <li>
      <Link
        // A lesson row in a list of lessons: the next one is a click away, not a guess.
        prefetch={false}
        href={`/courses/lesson?id=${lesson.id}`}
        className="flex items-center gap-3 rounded-xl px-2 py-2.5 hover:bg-neutral-50 dark:hover:bg-(--hub-panel-2)"
      >
        <Icon
          className={`h-5 w-5 shrink-0 ${lesson.status === 'completed' ? 'text-status-success-text' : lesson.status === 'in_progress' ? 'text-ac-text' : 'text-faint'}`}
          aria-hidden
        />
        <span className="min-w-0 flex-1">
          <span dir="auto" className="block truncate text-sm">
            {lesson.title}
          </span>
          <span className="block text-xs text-tertiary">
            {lesson.estMinutes ? `${t.t('cls.course.minutes', { n: lesson.estMinutes })} · ` : ''}
            {t.t('cls.course.exercises', { n: lesson.exercises })}
            {lesson.locked && ` · ${t.t('cls.course.recommendedAfter')}`}
          </span>
        </span>
        <span className="sr-only">{t.t(LESSON_STATUS_KEY[lesson.status])}</span>
        <ChevronRight className="h-4 w-4 text-faint rtl:-scale-x-100" aria-hidden />
      </Link>
    </li>
  )
}

function ImproveSheet({
  courseId,
  open,
  onClose,
}: {
  courseId: number
  open: boolean
  onClose: () => void
}) {
  const t = useCoursesT()
  const [request, setRequest] = useState('')
  const [copied, setCopied] = useState(false)
  const [copyFailed, setCopyFailed] = useState(false)
  const build = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.course'),
    mutationFn: () => curriculumApi.improvePrompt(courseId, request),
  })
  return (
    <Sheet
      open={open}
      onClose={onClose}
      title={t.t('cls.course.improve')}
      footer={
        build.data ? (
          <Link href="/courses/new?mode=import" className="btn">
            {t.t('cls.course.pasteReply')}
          </Link>
        ) : (
          <Button
            loading={build.isPending}
            disabled={request.trim().length < 3}
            onClick={() => build.mutate()}
          >
            {t.t('cls.course.buildPrompt')}
          </Button>
        )
      }
    >
      <div className="space-y-3">
        <p className="text-sm text-tertiary">{t.t('cls.course.improveHint')}</p>
        <TextArea
          label={t.t('cls.course.changeLabel')}
          placeholder={t.t('cls.course.changeExample')}
          value={request}
          onChange={(e) => setRequest(e.target.value)}
        />
        {build.data && (
          <div className="space-y-2">
            <Button
              variant="ghost"
              icon={<ClipboardCopy className="h-4 w-4" />}
              onClick={async () => {
                const ok = await writeClipboardText(build.data!)
                setCopied(ok)
                setCopyFailed(!ok)
              }}
            >
              {copied
                ? t.t('cls.course.copied')
                : copyFailed
                  ? t.t('clipboard.copyFailed')
                  : t.t('cls.course.copyPrompt')}
            </Button>
            <textarea
              readOnly
              aria-label={t.t('cls.course.promptLabel')}
              className="input h-32 font-mono text-xs"
              value={build.data}
            />
          </div>
        )}
      </div>
    </Sheet>
  )
}

function Course() {
  const id = useIdParam()
  const locale = useStoredSetting<string>('language.locale')
  const t = useCoursesT()
  const qc = useQueryClient()
  const [improveOpen, setImproveOpen] = useState(false)
  const [toolsOpen, setToolsOpen] = useState(false)
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: curriculumKeys.course(id ?? 0),
    queryFn: () => curriculumApi.course(id!),
    enabled: id !== null,
  })
  const refresh = () => qc.invalidateQueries({ queryKey: curriculumKeys.all })
  const stage = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.course'),
    mutationFn: (v: { id: number; checked: boolean[] }) =>
      curriculumApi.setStageChecks(v.id, v.checked),
    onSuccess: refresh,
  })
  // GSAP moment: the syllabus module cards rise in with a capped stagger when
  // the section scrolls into view. The section itself is owned by the framer
  // <MotionSurface id="courses.course.page" when="view"> above it — one animation owner per element.
  const syllabusRevealRef = useGsapReveal<HTMLElement>()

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
  if (isLoading)
    return (
      <div className="space-y-4" aria-busy="true" aria-label={t.t('cls.course.loading')}>
        <Skeleton className="h-9 w-56" />
        <Skeleton className="h-4 w-80" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    )
  if (error)
    return (
      <LoadFailure error={error} what="failure.what.currentCourse" onRetry={() => void refetch()} />
    )
  if (!data) return <Callout tone="danger">{t.t('cls.course.notFound')}</Callout>

  const { course, modules, projects, exam, certificate } = data
  const next = course.nextLesson

  return (
    <div className="space-y-5">
      <Link
        href="/courses"
        className="inline-flex items-center [@media(pointer:coarse)]:min-h-11 text-sm text-tertiary hover:underline"
      >
        <ChevronLeft className="inline h-4 w-4 align-text-bottom rtl:-scale-x-100" aria-hidden />
        {t.t('cls.exam.allCourses')}
      </Link>
      {/* Entrance beats: header first, progress panel second. SSR-safe — ClayIn
          renders the final state server-side and animates client-side only when
          motionOK() allows (reduced-motion / e-ink users never see it). */}
      <MotionSurface id="courses.course.page">
        <PageHeader
          icon={
            <span className="text-2xl" aria-hidden>
              {course.emoji ?? '📘'}
            </span>
          }
          title={course.title}
          subtitle={course.subtitle ?? undefined}
        />
      </MotionSurface>

      <MotionSurface id="courses.course.page" delayS={staggerDelay(1)}>
        <Panel>
          <div className="flex items-center gap-4">
            <ProgressRing
              value={course.progress.fraction}
              size={64}
              label={t.t('cls.courses.ringLabel', {
                title: course.title,
                pct: Math.round(course.progress.fraction * 100),
              })}
            />
            <div className="min-w-0 flex-1 space-y-1">
              <div className="text-sm">
                {t.t('cls.course.progress', {
                  done: course.progress.completed,
                  total: course.progress.total,
                })}
                {course.estHours ? (
                  <span className="text-tertiary">
                    {' '}
                    · {t.t('cls.course.hoursTotal', { n: course.estHours })}
                  </span>
                ) : null}
              </div>
              <div className="flex flex-wrap gap-1">
                {course.level && (
                  <Badge>
                    {LEVEL_KEY[course.level] ? t.t(LEVEL_KEY[course.level]) : course.level}
                  </Badge>
                )}
                <Badge>{t.t(languageState(course.language).key)}</Badge>
                <Badge>{course.track.title}</Badge>
                {course.certified && (
                  <Badge tone="success">
                    <Award className="h-3 w-3" /> {t.t('cls.courses.certified')}
                  </Badge>
                )}
              </div>
            </div>
          </div>
          {next && (
            <Link href={`/courses/lesson?id=${next.id}`} className="btn w-full justify-center">
              <Play className="h-4 w-4 rtl:-scale-x-100" />{' '}
              {t.t(course.progress.completed ? 'cls.course.continue' : 'cls.course.start', {
                title: next.title,
              })}
            </Link>
          )}
          <CourseLanguageLine language={course.language} appLanguage={locale} locale={locale} />
          <Link
            href={`/review?courseId=${course.id}`}
            className="btn-ghost mt-2 w-full justify-center"
            title={t.t('cls.course.mixedHint')}
          >
            <Shuffle className="h-4 w-4" /> {t.t('cls.course.mixed')}
          </Link>
          <PlacementLink courseId={course.id} locale={locale} />
        </Panel>
      </MotionSurface>

      <MotionSurface id="courses.course.page" when="view">
        <section
          ref={syllabusRevealRef}
          className="space-y-3"
          aria-label={t.t('cls.course.syllabus')}
        >
          <h2 className="text-lg font-semibold">{t.t('cls.course.syllabus')}</h2>
          {modules.map((m, i) => {
            const done = m.lessons.filter((l) => l.status === 'completed').length
            return (
              <Panel
                key={m.id}
                title={
                  <span>
                    <span className="text-tertiary">
                      {t.t('cls.course.module', { n: i + 1 })} ·{' '}
                    </span>
                    {m.title}
                  </span>
                }
                actions={
                  <span className="text-xs text-tertiary">
                    <bdi dir="ltr">
                      {done}/{m.lessons.length}
                    </bdi>
                  </span>
                }
              >
                {m.description && (
                  <p dir="auto" className="text-sm text-tertiary">
                    {m.description}
                  </p>
                )}
                <ProgressBar
                  value={m.lessons.length ? done / m.lessons.length : 0}
                  label={t.t('cls.course.moduleProgress', { title: m.title })}
                />
                <ol className="-mx-2">
                  {m.lessons.map((l) => (
                    <LessonRow key={l.id} lesson={l} />
                  ))}
                </ol>
              </Panel>
            )
          })}
        </section>
      </MotionSurface>

      {/* Below the fold the sections reveal on scroll (once) instead of
          animating on mount — long-page choreography per the motion formula. */}
      {/* Who teaches it now, and whether anybody is left (LMS-205). A learner reads this before the
          syllabus; a departed teacher is never listed as current. */}
      <MotionSurface id="courses.course.page" when="view">
        <CourseTeachingLine courseId={course.id} locale={locale} />
        {/* How this course teaches: the course's system and the learner's own adaptation. */}
        <CourseTeachingSystemPanel courseId={course.id} locale={locale} />
      </MotionSurface>

      <MotionSurface id="courses.course.page" when="view">
        <div className="grid gap-3 md:grid-cols-2">
          {exam && (
            <Panel
              title={
                <span className="flex items-center gap-2">
                  <FileQuestion className="h-4 w-4" /> {t.t('cls.exam.title')}
                </span>
              }
            >
              <p className="text-sm text-tertiary">
                {exam.passScore === null
                  ? t.t('cls.exam.subtitle', { count: exam.questions ?? 0, pass: 'none' })
                  : t.t('cls.course.examMeta', {
                      count: exam.questions ?? 0,
                      pass: Math.round(exam.passScore * 100),
                    })}
                {exam.minutes ? ` · ${t.t('cls.course.minutes', { n: exam.minutes })}` : ''}
              </p>
              {exam.bestScore !== null && (
                <p className="text-sm">
                  {t.t('cls.course.best', {
                    score: Math.round(exam.bestScore * 100),
                    count: exam.attempts,
                  })}
                </p>
              )}
              <Link href={`/courses/exam?id=${course.id}`} className="btn-ghost">
                {exam.attempts ? t.t('cls.course.retakeExam') : t.t('cls.course.takeExam')}
              </Link>
            </Panel>
          )}
          <Panel
            title={
              <span className="flex items-center gap-2">
                <Award className="h-4 w-4" /> {t.t('cls.course.certificate')}
              </span>
            }
          >
            {certificate.issued ? (
              <Link href={`/courses/certificate?id=${course.id}`} className="btn">
                {t.t('cls.course.viewCert')}
              </Link>
            ) : certificate.eligible ? (
              <Link href={`/courses/certificate?id=${course.id}`} className="btn">
                {t.t('cls.exam.claim')}
              </Link>
            ) : (
              <ul className="list-disc space-y-1 ps-5 text-sm text-tertiary">
                {certificate.missing.map((m, i) => (
                  <li key={i}>{m}</li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </MotionSurface>

      {course.description && (
        <MotionSurface id="courses.course.page" when="view">
          <Panel title={t.t('cls.course.about')}>
            <Markdown>{course.description}</Markdown>
          </Panel>
        </MotionSurface>
      )}

      {(course.outcomes.length > 0 || course.prerequisites.length > 0) && (
        <MotionSurface id="courses.course.page" when="view">
          <div className="grid gap-3 md:grid-cols-2">
            {course.outcomes.length > 0 && (
              <Panel title={t.t('cls.course.outcomes')}>
                <ul className="space-y-1.5 text-sm">
                  {course.outcomes.map((o, i) => (
                    <li key={i} className="flex gap-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-status-success-text" />
                      {o}
                    </li>
                  ))}
                </ul>
              </Panel>
            )}
            {course.prerequisites.length > 0 && (
              <Panel title={t.t('cls.course.prereq')}>
                <ul className="list-disc space-y-1 ps-5 text-sm">
                  {course.prerequisites.map((p, i) => (
                    <li key={i}>{p}</li>
                  ))}
                </ul>
              </Panel>
            )}
          </div>
        </MotionSurface>
      )}

      {id !== null && (
        <MotionSurface id="courses.course.page" when="view">
          <CoveragePaceCard courseId={id} />
        </MotionSurface>
      )}

      {projects.length > 0 && (
        <MotionSurface id="courses.course.page" when="view">
          <section className="space-y-3" aria-label={t.t('cls.course.projects')}>
            <h2 className="flex items-center gap-2 text-lg font-semibold">
              <Hammer className="h-5 w-5" /> {t.t('cls.course.projects')}
            </h2>
            {projects.map((p) => (
              <Panel key={p.slug} title={p.title}>
                <ol className="space-y-3">
                  {p.stages.map((s, si) => (
                    <li
                      key={s.id}
                      className="rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)"
                    >
                      <div className="flex items-center gap-2 text-sm font-medium">
                        {s.completedAt ? (
                          <CheckCircle2 className="h-4 w-4 text-status-success-text" />
                        ) : (
                          <span className="text-xs text-tertiary">
                            {t.t('cls.course.stage', { n: si + 1 })}
                          </span>
                        )}
                        {s.title}
                      </div>
                      <Markdown className="mt-1 text-sm">{s.description}</Markdown>
                      {s.checklist.length > 0 && (
                        <div className="mt-2 space-y-1">
                          {s.checklist.map((item, i) => (
                            <label
                              key={i}
                              className="flex items-start gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11"
                            >
                              <input
                                type="checkbox"
                                className="mt-1 h-4 w-4"
                                checked={s.checked[i] ?? false}
                                disabled={stage.isPending}
                                onChange={(e) =>
                                  stage.mutate({
                                    id: s.id,
                                    checked: s.checklist.map((_, j) =>
                                      j === i ? e.target.checked : (s.checked[j] ?? false),
                                    ),
                                  })
                                }
                              />
                              {item}
                            </label>
                          ))}
                        </div>
                      )}
                    </li>
                  ))}
                </ol>
              </Panel>
            ))}
          </section>
        </MotionSurface>
      )}

      {/*
       * Your work: the work set in the courses this person is enrolled in, and the composer that
       * hands it in. The route and the composer both existed, but no screen in the app linked to
       * them, so a learner reached the flow only by typing the address.
       */}
      <Panel className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-secondary">{t.t('l9.work.intro')}</p>
        <Link className="btn-ghost [@media(pointer:coarse)]:min-h-11" href="/courses/assignments">
          {t.t('l9.work.title')}
        </Link>
      </Panel>

      <CourseEnrolmentPanel courseId={course.id} locale={locale} />
      <ExamAttemptsPanel courseId={course.id} locale={locale} />
      <CourseAnnouncementsPanel courseId={course.id} locale={locale} />
      <CertificatePanel courseId={course.id} locale={locale} />
      <RecertificationPanel locale={locale} />
      <LearnerRecordPanel courseId={course.id} locale={locale} />
      <LearnerExportPanel locale={locale} />

      {/* What this course never keeps (LMS-206): stated on the page, in one short section. */}
      <MotionSurface id="courses.course.page" when="view">
        <CourseKeepsSection locale={locale} />
      </MotionSurface>

      <GlossaryPanel courseId={course.id} />

      <CourseMindMap courseId={course.id} />

      <details
        className="panel"
        data-testid="course-tools"
        onToggle={(e) => setToolsOpen((e.currentTarget as HTMLDetailsElement).open)}
      >
        <summary className="flex min-h-11 cursor-pointer flex-col justify-center">
          <span className="font-semibold">{t.t('cls.course.tools')}</span>
          <span className="text-xs text-tertiary">{t.t('cls.course.toolsHint')}</span>
        </summary>
        {toolsOpen && (
          <div className="mt-4 space-y-5">
            <MotionSurface id="courses.course.page" when="view">
              <Panel title={t.t('cls.course.manage')}>
                <div className="flex flex-wrap gap-2">
                  {course.lhcf && (
                    <>
                      <Button
                        variant="ghost"
                        icon={<Sparkles className="h-4 w-4" />}
                        onClick={() => setImproveOpen(true)}
                      >
                        {t.t('cls.course.improve')}
                      </Button>
                      <Button
                        variant="ghost"
                        icon={<Download className="h-4 w-4" />}
                        onClick={() =>
                          void apiDownload(
                            `/api/curriculum/courses/${course.id}/export`,
                            `${course.slug ?? 'course'}.lhcf.json`,
                          )
                        }
                      >
                        {t.t('cls.course.exportJson')}
                      </Button>
                      <Button
                        variant="ghost"
                        icon={<Download className="h-4 w-4" />}
                        onClick={() =>
                          void apiDownload(
                            `/api/curriculum/courses/${course.id}/export?format=yaml`,
                            `${course.slug ?? 'course'}.lhcf.yaml`,
                          )
                        }
                      >
                        {t.t('cls.course.exportYaml')}
                      </Button>
                    </>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link
                    className="btn-ghost [@media(pointer:coarse)]:min-h-11"
                    href={`/courses/assignments?courseId=${course.id}`}
                  >
                    {t.t('l9.staff.assign.title')}
                  </Link>
                  <Link
                    className="btn-ghost [@media(pointer:coarse)]:min-h-11"
                    href={`/courses/gradebook?courseId=${course.id}`}
                  >
                    {t.t('l9.staff.gb.title')}
                  </Link>
                  <Link
                    className="btn-ghost [@media(pointer:coarse)]:min-h-11"
                    href={`/courses/moderation?courseId=${course.id}`}
                  >
                    {t.t('l9.staff.mod.title')}
                  </Link>
                  <Link
                    className="btn-ghost [@media(pointer:coarse)]:min-h-11"
                    href="/courses/banks"
                  >
                    {t.t('l9.bank.pin.manage')}
                  </Link>
                </div>
              </Panel>
            </MotionSurface>

            <CourseOutlinePanel courseId={course.id} locale={locale} />
            <CourseBankPinPanel courseId={course.id} locale={locale} />
            <PassMarkPanel courseId={course.id} locale={locale} />
            <CompletionAuditPanel courseId={course.id} locale={locale} />
            <CourseLifecyclePanel courseId={course.id} locale={locale} />
            <AuthoringLogSection courseId={course.id} />
          </div>
        )}
      </details>
      <ImproveSheet courseId={course.id} open={improveOpen} onClose={() => setImproveOpen(false)} />
    </div>
  )
}

/** Course glossary: key terms from every lesson, linked to lesson and card. */
function GlossaryPanel({ courseId }: { courseId: number }) {
  const t = useCoursesT()
  const { data } = useQuery<{
    ok: boolean
    entries: {
      term: string
      definition: string
      lessonId: number
      lessonTitle: string
      cardId: number | null
    }[]
  }>({
    queryKey: ['glossary', courseId],
    queryFn: () => apiGet(`/api/curriculum/glossary?courseId=${courseId}`),
  })
  const entries = data?.entries ?? []
  if (entries.length === 0) return null
  return (
    <MotionSurface id="courses.course.page" when="view">
      <Panel title={t.t('cls.course.glossary', { count: entries.length })}>
        <dl className="space-y-2">
          {entries.map((e) => (
            <div key={`${e.term}-${e.lessonId}`} className="text-sm">
              <dt className="font-medium">
                {e.term}
                <span className="ms-2 text-xs font-normal text-tertiary">
                  <Link href={`/courses/lesson?id=${e.lessonId}`} className="hover:underline">
                    {e.lessonTitle}
                  </Link>
                  {e.cardId != null && (
                    <>
                      {' · '}
                      <Link href="/decks" className="hover:underline">
                        {t.t('cls.course.hasCard')}
                      </Link>
                    </>
                  )}
                </span>
              </dt>
              <dd className="text-faint">
                <Markdown>{e.definition}</Markdown>
              </dd>
            </div>
          ))}
        </dl>
      </Panel>
    </MotionSurface>
  )
}

export default function CoursePage() {
  return (
    <Suspense
      fallback={
        <div className="space-y-4" aria-hidden>
          <Skeleton className="h-9 w-56" />
          <Skeleton className="h-4 w-80" />
          <Skeleton className="h-40 w-full" />
        </div>
      }
    >
      <Course />
    </Suspense>
  )
}

/** Node kinds in the course mind map. */
interface MindNode {
  id: string
  kind: 'course' | 'unit' | 'lesson' | 'skill' | 'note' | 'idea' | 'card'
  label: string
  refId: number
  completed?: boolean
}
interface MindEdge {
  source: string
  target: string
  type: string
}

const MIND_COLOR: Record<string, string> = {
  course: '#818cf8',
  unit: '#a5b4fc',
  lesson: '#34d399',
  skill: '#fbbf24',
}

/**
 * Course mind map (M5): units → lessons → skills with prerequisite edges
 * between the course's own skills. Same force renderer as the Graph page,
 * scoped to this course.
 */
function CourseMindMap({ courseId }: { courseId: number }) {
  const t = useCoursesT()
  const [open, setOpen] = useState(false)
  const { data } = useQuery<{ nodes: MindNode[]; edges: MindEdge[] }>({
    queryKey: ['mindmap', courseId],
    queryFn: () => apiGet(`/api/graph?courseId=${courseId}`),
    enabled: open,
  })

  return (
    <MotionSurface id="courses.course.page" when="view">
      <Panel
        title={t.t('cls.course.mindMap')}
        actions={
          <Button variant="ghost" onClick={() => setOpen((o) => !o)}>
            {open ? t.t('cls.course.hideMap') : t.t('cls.course.showMap')}
          </Button>
        }
      >
        {open && (data?.nodes.length ?? 0) > 0 && (
          <MindMapGraph nodes={data!.nodes} edges={data!.edges} />
        )}
        {open && data && data.nodes.length === 0 && (
          <p className="text-sm text-tertiary">{t.t('cls.course.noMap')}</p>
        )}
        {!open && <p className="text-xs text-tertiary">{t.t('cls.course.mapHint')}</p>}
      </Panel>
    </MotionSurface>
  )
}

const ForceGraph2D = dynamic(() => import('react-force-graph-2d'), { ssr: false })

function MindMapGraph({ nodes, edges }: { nodes: MindNode[]; edges: MindEdge[] }) {
  const graph = useMemo(
    () => ({
      nodes: nodes.map((n) => ({ ...n })),
      links: edges.map((e) => ({ ...e, source: String(e.source), target: String(e.target) })),
    }),
    [nodes, edges],
  )
  return (
    <div className="h-[420px] overflow-hidden rounded-xl border border-neutral-200 dark:border-(--hub-border)">
      <ForceGraph2D
        graphData={graph}
        nodeLabel="label"
        nodeColor={(n: object) => MIND_COLOR[(n as MindNode).kind] ?? '#94a3b8'}
        nodeVal={(n: object) =>
          (n as MindNode).kind === 'course' ? 8 : (n as MindNode).kind === 'unit' ? 5 : 3
        }
        linkColor={(e: object) =>
          (e as MindEdge).type === 'prereq' ? 'rgba(251,191,36,0.5)' : 'rgba(140,140,160,0.3)'
        }
        linkDirectionalArrowLength={3}
        width={860}
        height={410}
      />
    </div>
  )
}
