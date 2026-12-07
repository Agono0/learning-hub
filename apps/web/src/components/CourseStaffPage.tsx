'use client'

import React from 'react'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { curriculumApi, curriculumKeys } from '@/lib/curriculum-api'
import { useIdParam } from '@/lib/use-id-param'
import { useStoredSetting } from '@/lib/settings-store'
import { Panel, Skeleton } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export type StaffDesk = 'assignments' | 'gradebook' | 'moderation'

const DESKS: { desk: StaffDesk; titleKey: string }[] = [
  { desk: 'assignments', titleKey: 'l9.staff.assign.title' },
  { desk: 'gradebook', titleKey: 'l9.staff.gb.title' },
  { desk: 'moderation', titleKey: 'l9.staff.mod.title' },
]

/**
 * The teaching desk's frame: one course, three desks. Course pages are query-param pages
 * (`?courseId=`) because the native apps ship a static export, so an id that only exists at
 * runtime cannot be a route segment. This shell decides what to show once a course is picked; it
 * never decides who may teach. Every panel under it sends its writes as the signed-in account, and
 * the server refuses a caller it does not verify, so a learner who reaches these pages sees the
 * refusal the server gave, not a fake teacher view.
 */
export function CourseStaffPage({
  desk,
  title,
  intro,
  children,
}: {
  desk: StaffDesk
  title: string
  intro: string
  children: (courseId: number) => React.ReactNode
}) {
  const courseId = useIdParam('courseId')
  const locale = useStoredSetting<string>('language.locale')
  const t = useAppTranslator(locale)
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: curriculumKeys.courses(),
    queryFn: () => curriculumApi.courses(),
  })
  const courses = data ?? []
  const course = courses.find((c) => c.id === courseId) ?? null
  const href = (d: StaffDesk) => `/courses/${d}${courseId === null ? '' : `?courseId=${courseId}`}`

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <header className="space-y-2">
        <Link
          href="/courses"
          className="inline-flex items-center text-sm text-tertiary hover:underline"
        >
          {t.t('l9.staff.back')}
        </Link>
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        <p className="text-sm text-secondary">{intro}</p>
      </header>

      <nav aria-label={t.t('l9.staff.desks')} className="flex flex-wrap gap-2">
        {DESKS.map((d) => (
          <Link
            key={d.desk}
            href={href(d.desk)}
            aria-current={d.desk === desk ? 'page' : undefined}
            className={`${d.desk === desk ? 'btn' : 'btn-ghost'} [@media(pointer:coarse)]:min-h-11`}
          >
            {t.t(d.titleKey)}
          </Link>
        ))}
      </nav>

      {courseId === null ? (
        <Panel title={t.t('l9.staff.pickCourse')}>
          <p className="text-sm text-secondary">{t.t('l9.staff.pickCourse.intro')}</p>
          {isLoading ? (
            <div className="space-y-2" aria-busy="true">
              <Skeleton className="h-6 w-40" />
              <Skeleton className="h-6 w-56" />
              <p role="status" className="text-sm text-faint">
                {t.t('l9.staff.loading')}
              </p>
            </div>
          ) : error ? (
            <LocalizedLoadFailure
              error={error}
              what={t.t('failure.what.courseStaff')}
              onRetry={() => void refetch()}
            />
          ) : courses.length === 0 ? (
            <p className="text-sm text-faint">{t.t('l9.staff.noCourses')}</p>
          ) : (
            <ul className="divide-y divide-neutral-200 dark:divide-(--hub-border)">
              {courses.map((c) => (
                <li key={c.id}>
                  <Link
                    prefetch={false}
                    href={`/courses/${desk}?courseId=${c.id}`}
                    className="flex min-h-11 items-center gap-2 py-2 text-sm hover:underline"
                  >
                    <span aria-hidden>{c.emoji}</span>
                    <span className="font-medium">{c.title}</span>
                    {c.track?.title && (
                      <span className="text-xs text-tertiary">{c.track.title}</span>
                    )}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      ) : (
        <>
          {course && (
            <p className="text-sm text-tertiary">
              <span aria-hidden>{course.emoji}</span> {course.title}
            </p>
          )}
          {children(courseId)}
        </>
      )}
    </div>
  )
}
