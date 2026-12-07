'use client'

/**
 * Courses: the catalogue and the built-in starter library (works offline on Web, Windows and
 * Android OPFS with zero CLI or AI setup required). Layout: the primary action first, the resume
 * hero, one stats strip, the language filter above the tracks, then the tracks. Every word comes
 * from the `courses.index.*` lane (./courses-lane-catalogs).
 */
import { useState } from 'react'
import Link from 'next/link'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { BookOpen, Download, FileUp, GraduationCap, Library, Sparkles } from 'lucide-react'
import { useStoredSetting } from '@/lib/settings-store'
import { CourseLanguageFilter } from '@/components/CourseLanguageFilter'
import { filterByLanguage, trackLanguageState } from '@learning-hub/core/courses'
import { curriculumApi, curriculumKeys, type CatalogCourse } from '@/lib/curriculum-api'
import { apiGet, apiSend } from '@/lib/transport'
import { EmptyState, PageHeader, Panel, Sheet } from '@/ui'
import { LoadFailure } from '@/ui/LoadFailure'
import { queryKeys } from '@/lib/query-keys'
import { staggerDelay } from '@/lib/motion'
import { SectionHeader } from '@/components/ui/section-header'
import { reportWriteFailure } from '@/lib/write-failure'
import { useAppTranslator } from '@/lib/use-app-translator'
import { MotionSurface, MotionItem } from '@/motion'
import {
  CatalogSkeleton,
  CourseCard,
  ContinueHero,
  CourseStatStrip,
  StarterGrid,
  type CatalogStats,
  type StarterCourseItem,
} from './course-index-parts'
import './courses-lane-catalogs'

interface StarterStatusResponse {
  ok: boolean
  seededQuotes: number
  seededMnemonics: number
  courses: StarterCourseItem[]
}

export default function CoursesPage() {
  const locale = useStoredSetting<string>('language.locale')
  const t = useAppTranslator(locale)
  const [languageFilter, setLanguageFilter] = useState('all')
  const qc = useQueryClient()
  const [starterOpen, setStarterOpen] = useState(false)

  const {
    data: courses,
    isLoading,
    error,
    refetch,
  } = useQuery({ queryKey: curriculumKeys.courses(), queryFn: curriculumApi.courses })

  const starterQuery = useQuery<StarterStatusResponse>({
    queryKey: ['starter-catalog'],
    queryFn: () => apiGet<StarterStatusResponse>('/api/starter'),
  })

  const installMutation = useMutation({
    onError: (err) => reportWriteFailure(err, 'failure.what.starterCourses'),
    mutationFn: (courseSlugs: string[]) =>
      apiSend('/api/starter', 'POST', { seedCore: true, courseSlugs }),
    onSuccess: () => {
      void qc.invalidateQueries({ queryKey: curriculumKeys.courses() })
      void qc.invalidateQueries({ queryKey: ['starter-catalog'] })
      void qc.invalidateQueries({ queryKey: queryKeys.decks })
      void qc.invalidateQueries({ queryKey: queryKeys.dashboard })
    },
  })

  const all: CatalogCourse[] = courses ?? []
  const active =
    all
      .filter((c) => c.nextLesson && c.progress.completed > 0)
      .sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))[0] ??
    all.find((c) => c.nextLesson)

  const stats: CatalogStats = {
    lessonsDone: all.reduce((n, c) => n + c.progress.completed, 0),
    inProgress: all.filter((c) => c.progress.completed > 0 && c.nextLesson).length,
    certified: all.filter((c) => c.certified).length,
  }

  const filtered = filterByLanguage(all, languageFilter === 'all' ? null : languageFilter)
  const byTrack = new Map<string, CatalogCourse[]>()
  for (const c of filtered.shown) {
    const key = `${c.track.emoji ?? ''} ${c.track.title}`.trim()
    byTrack.set(key, [...(byTrack.get(key) ?? []), c])
  }

  const starterCourses = starterQuery.data?.courses ?? []
  const uninstalledSlugs = starterCourses.filter((c) => !c.installed).map((c) => c.slug)
  const installing = installMutation.isPending
  const installAll = () => installMutation.mutate(uninstalledSlugs)

  // The primary action comes first: it is the only filled control, so it leads the row.
  const actions = (
    <>
      <Link href="/courses/new" className="btn">
        <Sparkles className="h-4 w-4" aria-hidden /> {t.t('courses.index.createWithAi')}
      </Link>
      <Link href="/courses/new?mode=import" className="btn-ghost">
        <FileUp className="h-4 w-4" aria-hidden /> {t.t('courses.index.import')}
      </Link>
      <button className="btn-ghost" onClick={() => setStarterOpen(true)}>
        <Library className="h-4 w-4" aria-hidden /> {t.t('courses.index.starterLibrary')}
      </button>
    </>
  )

  return (
    <div className="space-y-5">
      {/* Page entrance: the header is the first beat; SSR-safe — ClayIn renders
          the final state server-side and animates client-side only when motionOK(). */}
      <MotionSurface id="courses.page">
        <PageHeader
          icon={<GraduationCap className="h-6 w-6 text-ac-text" />}
          title={t.t('courses.index.title')}
          subtitle={t.t('courses.index.subtitle')}
          actions={actions}
        />
      </MotionSurface>

      {error ? (
        <LoadFailure error={error} what="failure.what.courseList" onRetry={() => void refetch()} />
      ) : null}
      {isLoading && <CatalogSkeleton />}

      {courses && courses.length === 0 && (
        <MotionSurface id="courses.page" delayS={staggerDelay(1)}>
          {/* No course yet, so there is nothing to filter: the language filter is not shown here. */}
          <div className="space-y-4">
            <Panel className="space-y-3 border-indigo-500/30">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0 basis-64 grow">
                  <h2 className="text-base font-semibold text-pretty">
                    {t.t('courses.index.starterHeading')}
                  </h2>
                  <p className="text-xs text-pretty text-tertiary">
                    {t.t('courses.index.starterBody')}
                  </p>
                </div>
                {uninstalledSlugs.length > 0 && (
                  <button
                    className="btn shrink-0 text-xs"
                    disabled={installing}
                    onClick={installAll}
                  >
                    <Download className="h-3.5 w-3.5" aria-hidden />{' '}
                    {installing
                      ? t.t('courses.index.installing')
                      : t.t('courses.index.installAll', { count: uninstalledSlugs.length })}
                  </button>
                )}
              </div>
              <StarterGrid courses={starterCourses} installMutation={installMutation} t={t} />
            </Panel>

            <EmptyState
              icon={<BookOpen className="h-8 w-8" aria-hidden />}
              title={t.t('courses.index.emptyTitle')}
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Link href="/courses/new" className="btn">
                    <Sparkles className="h-4 w-4" aria-hidden /> {t.t('courses.index.createWithAi')}
                  </Link>
                  <Link href="/courses/new?mode=import" className="btn-ghost">
                    <FileUp className="h-4 w-4" aria-hidden /> {t.t('courses.index.importLhcf')}
                  </Link>
                </div>
              }
            >
              {t.t('courses.index.emptyBody')}
            </EmptyState>
          </div>
        </MotionSurface>
      )}

      {active && (
        <MotionSurface id="courses.page" delayS={staggerDelay(1)}>
          <div className="space-y-3">
            <ContinueHero course={active} t={t} />
            <CourseStatStrip stats={stats} t={t} />
          </div>
        </MotionSurface>
      )}

      {/* Track sections rise in sequence; each course-card grid staggers its
          cards (40ms steps, capped by the foundation). StaggerItem renders as a
          grid so the panel Link inside still stretches to fill its cell. */}
      {courses && courses.length > 0 && (
        <CourseLanguageFilter
          value={languageFilter}
          onChange={setLanguageFilter}
          excluded={filtered.excluded}
          locale={locale}
        />
      )}

      {[...byTrack.entries()].map(([track, list], i) => (
        <MotionSurface
          id="courses.page"
          key={track}
          as="section"
          className="space-y-2"
          delayS={staggerDelay(i)}
        >
          <SectionHeader title={track} count={list.length} />
          {trackLanguageState(list.map((c) => c.language)) === 'mixed' ? (
            <p className="text-xs text-tertiary">{t.t('l9.lang.trackMixed')}</p>
          ) : null}
          <MotionSurface id="courses.page.list" className="grid gap-2 md:grid-cols-2">
            {list.map((c, ci) => (
              <MotionItem key={c.id} index={ci} className="grid">
                <CourseCard course={c} t={t} />
              </MotionItem>
            ))}
          </MotionSurface>
        </MotionSurface>
      ))}

      {courses && courses.length > 0 && (
        <p className="text-xs text-tertiary">
          {t.t('courses.index.skillsPrefix')}{' '}
          <Link href="/curriculum" className="underline underline-offset-2">
            {t.t('courses.index.skillsLink')}
          </Link>
        </p>
      )}

      <Sheet
        open={starterOpen}
        onClose={() => setStarterOpen(false)}
        title={t.t('courses.index.sheetTitle')}
        footer={
          uninstalledSlugs.length > 0 ? (
            <button className="btn" disabled={installing} onClick={installAll}>
              <Download className="h-4 w-4" aria-hidden />{' '}
              {installing
                ? t.t('courses.index.installing')
                : t.t('courses.index.installAll', { count: uninstalledSlugs.length })}
            </button>
          ) : undefined
        }
      >
        <div className="space-y-3">
          <p className="text-xs text-pretty text-faint">{t.t('courses.index.sheetBody')}</p>
          <StarterGrid courses={starterCourses} installMutation={installMutation} t={t} />
        </div>
      </Sheet>
    </div>
  )
}
