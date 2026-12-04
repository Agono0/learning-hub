'use client'

import { Suspense } from 'react'
import { useIdParam } from '@/lib/use-id-param'
import { useStoredSetting } from '@/lib/settings-store'
import { Skeleton } from '@/ui'
import { CourseStaffPage } from '@/components/CourseStaffPage'
import { CourseAssignmentPanel } from '@/components/CourseAssignmentPanel'
import { CourseTeacherSubmissionsPanel } from '@/components/CourseTeacherSubmissionsPanel'
import { CourseGradingPanel } from '@/components/CourseGradingPanel'
import { CourseMarkScalePanel } from '@/components/CourseMarkScalePanel'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../courses-lane-catalogs'

/** The assignments desk: set the work, see every submission for it, and grade the one a learner opens. */
function Desk() {
  const locale = useStoredSetting<string>('language.locale')
  const t = useAppTranslator(locale)
  const assignmentId = useIdParam('assignmentId')
  const submissionId = useIdParam('submissionId')
  return (
    <CourseStaffPage
      desk="assignments"
      title={t.t('l9.staff.assign.title')}
      intro={t.t('l9.staff.assign.intro')}
    >
      {(courseId) => (
        <>
          <CourseAssignmentPanel courseId={courseId} locale={locale} />
          <CourseTeacherSubmissionsPanel
            assignmentId={assignmentId}
            courseId={courseId}
            locale={locale}
          />
          <CourseMarkScalePanel courseId={courseId} assignmentId={assignmentId} locale={locale} />
          {submissionId !== null ? (
            <CourseGradingPanel submissionId={submissionId} courseId={courseId} locale={locale} />
          ) : (
            <p className="text-sm text-tertiary">{t.t('l9.staff.needSubmission')}</p>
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
