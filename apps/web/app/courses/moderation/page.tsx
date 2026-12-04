'use client'

import { Suspense } from 'react'
import { useIdParam } from '@/lib/use-id-param'
import { useStoredSetting } from '@/lib/settings-store'
import { Skeleton } from '@/ui'
import { CourseStaffPage } from '@/components/CourseStaffPage'
import { CourseModerationPanel } from '@/components/CourseModerationPanel'
import { CourseGradingPanel } from '@/components/CourseGradingPanel'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../courses-lane-catalogs'

/** The second-marking desk: a stated submission, its second mark, the adjudication and the release. */
function Desk() {
  const locale = useStoredSetting<string>('language.locale')
  const t = useAppTranslator(locale)
  const assignmentId = useIdParam('assignmentId')
  const submissionId = useIdParam('submissionId')
  return (
    <CourseStaffPage
      desk="moderation"
      title={t.t('l9.staff.mod.title')}
      intro={t.t('l9.staff.mod.intro')}
    >
      {(courseId) => (
        <>
          <CourseModerationPanel
            submissionId={submissionId}
            assignmentId={assignmentId}
            locale={locale}
          />
          {submissionId !== null && (
            <CourseGradingPanel submissionId={submissionId} courseId={courseId} locale={locale} />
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
