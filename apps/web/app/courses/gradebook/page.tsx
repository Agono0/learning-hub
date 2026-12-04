'use client'

import { Suspense } from 'react'
import { useIdParam } from '@/lib/use-id-param'
import { useStoredSetting } from '@/lib/settings-store'
import { Skeleton } from '@/ui'
import { CourseStaffPage } from '@/components/CourseStaffPage'
import { CourseGradebookPanel } from '@/components/CourseGradebookPanel'
import { CourseAccommodationsPanel } from '@/components/CourseAccommodationsPanel'
import { CourseResultPanel } from '@/components/CourseResultPanel'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../courses-lane-catalogs'

/** The gradebook desk: category weights, the course total, and the accommodations that apply to it. */
function Desk() {
  const locale = useStoredSetting<string>('language.locale')
  const t = useAppTranslator(locale)
  const assignmentId = useIdParam('assignmentId')
  const submissionId = useIdParam('submissionId')
  return (
    <CourseStaffPage
      desk="gradebook"
      title={t.t('l9.staff.gb.title')}
      intro={t.t('l9.staff.gb.intro')}
    >
      {(courseId) => (
        <>
          <CourseGradebookPanel courseId={courseId} locale={locale} />
          <CourseAccommodationsPanel
            courseId={courseId}
            assignmentId={assignmentId}
            role="teacher"
            locale={locale}
          />
          {submissionId !== null && (
            <CourseResultPanel submissionId={submissionId} locale={locale} />
          )}
        </>
      )}
    </CourseStaffPage>
  )
}

export default function Page() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-4xl space-y-3" aria-hidden>
          <Skeleton className="h-9 w-64" />
          <Skeleton className="h-24 w-full" />
        </div>
      }
    >
      <Desk />
    </Suspense>
  )
}
