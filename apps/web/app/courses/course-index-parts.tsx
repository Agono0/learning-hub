'use client'

/**
 * The parts of the courses catalogue index (`/courses`, issue #2235 piece 1). They live outside
 * page.tsx because a Next page file exports only its page; the tests render these directly.
 * Every visible word comes from the `courses.index.*` lane (./courses-lane-catalogs registers it).
 */
import Link from 'next/link'
import { Award, CheckCircle2, Download, Play } from 'lucide-react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { type CatalogCourse } from '@/lib/curriculum-api'
import { Badge, BentoTile, ProgressRing, Skeleton } from '@/ui'
import { useGsapReveal } from '@/lib/useGsapReveal'
import './courses-lane-catalogs'

export interface StarterCourseItem {
  slug: string
  title: string
  subtitle: string
  emoji: string
  track: string
  level: string
  estHours: number
  lessonsCount: number
  exercisesCount: number
  installed: boolean
  courseId: number | null
}

export interface InstallMutation {
  isPending: boolean
  mutate: (slugs: string[]) => void
}

/** A course in the catalogue. The ring is the one progress picture on the card; the line says the count. */
export function CourseCard({ course, t }: { course: CatalogCourse; t: Translator }) {
  const percent = Math.round(course.progress.fraction * 100)
  return (
    <Link
      // One card per course in a catalog that can run to dozens: prefetching every card would
      // fetch a route per row for a visitor who opens one. The card is still a link, so a click
      // works and hover-triggered prefetch is what the browser does anyway.
      prefetch={false}
      href={`/courses/course?id=${course.id}`}
      className="panel flex min-w-0 items-center gap-3 transition-colors hover:border-indigo-400/60"
    >
      <span
        className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-indigo-600/10 text-2xl"
        aria-hidden
      >
        {course.emoji ?? '📘'}
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <div dir="auto" className="break-words font-medium text-pretty">
          {course.title}
        </div>
        {course.subtitle && (
          <div dir="auto" className="break-words text-xs text-pretty text-tertiary">
            {course.subtitle}
          </div>
        )}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 pt-0.5 text-xs text-tertiary">
          {course.level && <Badge>{course.level}</Badge>}
          <span className="tnum">
            {t.t('courses.index.cardProgress', {
              done: course.progress.completed,
              total: course.progress.total,
            })}
          </span>
          {course.estHours ? (
            <span>{t.t('courses.index.hours', { hours: course.estHours })}</span>
          ) : null}
          {course.certified && (
            <Badge tone="success">
              <Award className="h-3 w-3" aria-hidden /> {t.t('courses.index.certified')}
            </Badge>
          )}
          {/* No teacher is left: the card says so and the course takes no new learner (LMS-205). */}
          {course.unstaffed && <Badge tone="warning">{t.t('l9.teach.badge')}</Badge>}
        </div>
      </div>
      <ProgressRing
        value={course.progress.fraction}
        label={t.t('courses.index.ringLabel', { title: course.title, percent })}
      />
    </Link>
  )
}

/**
 * The resume hero: the lesson to pick up, with the course named once under it. The progress is
 * stated once, as a line, so the kicker and the card below do not repeat the course name or count.
 */
export function ContinueHero({ course, t }: { course: CatalogCourse; t: Translator }) {
  return (
    <BentoTile
      hero
      size="lg"
      tall
      aria-labelledby="courses-continue-title"
      className="flex flex-col"
    >
      <p className="text-xs font-medium tracking-wider text-ac-text uppercase">
        {t.t('courses.index.continueKicker')}
      </p>
      <h2
        id="courses-continue-title"
        className="mt-3 max-w-[24ch] text-3xl leading-tight font-bold tracking-tight text-balance text-strong sm:text-4xl"
      >
        {course.nextLesson ? course.nextLesson.title : course.title}
      </h2>
      <p className="mt-3 flex items-center gap-2 text-sm text-secondary">
        <span aria-hidden>{course.emoji ?? '📘'}</span>
        <span dir="auto" className="break-words">
          {course.title}
        </span>
      </p>
      <p className="tnum mt-2 text-sm text-secondary">
        {t.t('courses.index.heroProgress', {
          done: course.progress.completed,
          total: course.progress.total,
        })}
      </p>
      {course.nextLesson && (
        <div className="mt-auto pt-6">
          <Link
            href={`/courses/lesson?id=${course.nextLesson.id}`}
            className="btn h-12 px-6 text-base"
          >
            <Play className="h-4 w-4" aria-hidden /> {t.t('courses.index.resume')}
          </Link>
        </div>
      )}
    </BentoTile>
  )
}

export interface CatalogStats {
  lessonsDone: number
  inProgress: number
  certified: number
}

/** The three numbers the catalogue states, in one strip instead of three tiles. */
export function CourseStatStrip({ stats, t }: { stats: CatalogStats; t: Translator }) {
  const cells: Array<{ label: string; value: number }> = [
    { label: t.t('courses.index.statLessonsDone'), value: stats.lessonsDone },
    { label: t.t('courses.index.statInProgress'), value: stats.inProgress },
    { label: t.t('courses.index.statCertified'), value: stats.certified },
  ]
  return (
    <section
      aria-label={t.t('courses.index.statsLabel')}
      className="panel grid grid-cols-3 divide-x divide-neutral-200 dark:divide-(--hub-border)"
    >
      {cells.map((cell) => (
        <div key={cell.label} className="min-w-0 px-3 py-3 text-center sm:px-5">
          <p className="text-xs tracking-wider text-tertiary uppercase">{cell.label}</p>
          <p className="tnum mt-1 text-3xl font-bold text-strong">{cell.value}</p>
        </div>
      ))}
    </section>
  )
}

/** One row of the built-in starter library. The text takes the row's free width and wraps; the action keeps its size. */
export function StarterRow({
  sc,
  installMutation,
  t,
}: {
  sc: StarterCourseItem
  installMutation: InstallMutation
  t: Translator
}) {
  const counts = t.t('courses.index.starterCounts', {
    lessons: t.t('courses.index.lessonsPlural', { count: sc.lessonsCount }),
    exercises: t.t('courses.index.exercisesPlural', { count: sc.exercisesCount }),
  })
  return (
    <div className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)">
      <div className="flex min-w-0 grow basis-56 items-start gap-3">
        <span
          className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-indigo-600/10 text-xl"
          aria-hidden
        >
          {sc.emoji}
        </span>
        <div className="min-w-0 flex-1 space-y-1">
          <div dir="auto" className="break-words font-medium text-pretty">
            {sc.title}
          </div>
          <div dir="auto" className="text-xs break-words text-pretty text-tertiary">
            {sc.subtitle}
          </div>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1.5 pt-0.5 text-xs text-tertiary">
            <Badge>{sc.track}</Badge>
            <Badge>{sc.level}</Badge>
            <span>
              {counts}
              {sc.estHours ? ` · ${t.t('courses.index.hours', { hours: sc.estHours })}` : ''}
            </span>
          </div>
        </div>
      </div>
      {sc.installed && sc.courseId ? (
        <Link href={`/courses/course?id=${sc.courseId}`} className="btn-ghost shrink-0 text-xs">
          <CheckCircle2 className="h-3.5 w-3.5 text-status-success-text" aria-hidden />{' '}
          {t.t('courses.index.openCourse')}
        </Link>
      ) : (
        <button
          className="btn shrink-0 text-xs"
          disabled={installMutation.isPending}
          onClick={() => installMutation.mutate([sc.slug])}
        >
          <Download className="h-3.5 w-3.5" aria-hidden /> {t.t('courses.index.install')}
        </button>
      )}
    </div>
  )
}

/**
 * The starter-course list. GSAP moment for this page: the rows rise in with a
 * capped stagger on first scroll into view. The rows carry no framer animation
 * (one animation owner per element; the section blocks above are the owners).
 */
export function StarterGrid({
  courses,
  installMutation,
  t,
}: {
  courses: StarterCourseItem[]
  installMutation: InstallMutation
  t: Translator
}) {
  const revealRef = useGsapReveal<HTMLDivElement>()
  return (
    <div ref={revealRef} className="space-y-3">
      {courses.map((sc) => (
        <StarterRow key={sc.slug} sc={sc} installMutation={installMutation} t={t} />
      ))}
    </div>
  )
}

/** Loading skeleton shaped like the catalogue (resume hero + stats strip + card grid). */
export function CatalogSkeleton() {
  return (
    <div className="space-y-5" aria-hidden>
      <Skeleton className="h-28 w-full" />
      <Skeleton className="h-20 w-full" />
      <div className="grid gap-2 md:grid-cols-2">
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
        <Skeleton className="h-20 w-full" />
      </div>
    </div>
  )
}
