'use client'

import { Suspense, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { formatDate } from '@learning-hub/core/i18n/index'
import { useIdParam } from '@/lib/use-id-param'
import { useStoredSetting } from '@/lib/settings-store'
import { apiGet } from '@/lib/transport'
import { curriculumKeys } from '@/lib/curriculum-api'
import { assignmentsView } from '@/lib/assignment-desks'
import { Button, ButtonLink, EmptyState, Panel, Skeleton } from '@/ui'
import { CourseStaffPage } from '@/components/CourseStaffPage'
import { CourseAssignmentPanel } from '@/components/CourseAssignmentPanel'
import { CourseSubmissionPanel } from '@/components/CourseSubmissionPanel'
import { CourseTeacherSubmissionsPanel } from '@/components/CourseTeacherSubmissionsPanel'
import { CourseGradingPanel } from '@/components/CourseGradingPanel'
import { CourseMarkScalePanel } from '@/components/CourseMarkScalePanel'
import { useAppTranslator } from '@/lib/use-app-translator'
import '../courses-lane-catalogs'

/**
 * The assignments route, for both of the people it serves. Course staff get the desk: author the
 * work, read every submission for it, grade the one they open. A learner gets their own work: the
 * published assignments of the courses they are enrolled in, with the composer mounted on the one
 * they open. The server decides which list each caller gets (`?mine=1` answers with the caller's
 * role and their own work), so this page renders a branch it was told it may render instead of
 * hiding a teacher view behind a client-side condition.
 */
interface WorkAssignment {
  id: number
  courseId: number
  title: string
  dueAt: number | null
  zone: string | null
  pointsMax: number | null
  judgingBasis: string
  resubmissionStatement: string
}

interface WorkCourse {
  courseId: number
  title: string
  assignments: WorkAssignment[]
}

interface MineResponse {
  ok: true
  role: 'publisher' | 'learner'
  work: WorkCourse[]
}

const WORK_KEY = [...curriculumKeys.all, 'assignments', 'mine'] as const

/** The staff desk: set the work, see every submission for it, and grade the one a learner opens. */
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

/** One assignment in the learner's list: what it asks for, and the way in to hand it over. */
function WorkRow({
  assignment,
  locale,
  open,
  onOpen,
}: {
  assignment: WorkAssignment
  locale?: string
  open: boolean
  onOpen: () => void
}) {
  const t = useAppTranslator(locale)
  const due =
    assignment.dueAt === null || assignment.zone === null
      ? t.t('l9.work.noDue')
      : t.t('l9.work.due', { date: formatDate(new Date(assignment.dueAt), locale ?? 'en') })
  return (
    <li className="space-y-2 border-b border-neutral-200 py-3 last:border-b-0 dark:border-(--hub-border)">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-medium">{assignment.title}</p>
          <p className="text-xs text-faint">
            {due} · {assignment.judgingBasis}
          </p>
          <p className="text-xs text-faint">{assignment.resubmissionStatement}</p>
        </div>
        <Button
          type="button"
          variant={open ? 'secondary' : 'primary'}
          onClick={onOpen}
          aria-expanded={open}
        >
          {open ? t.t('l9.work.close') : t.t('l9.work.open')}
        </Button>
      </div>
      {open ? (
        <CourseSubmissionPanel assignmentId={assignment.id} locale={locale} />
      ) : (
        <p className="text-xs text-faint">{t.t('l9.work.openHint')}</p>
      )}
    </li>
  )
}

/** The learner's work: one panel per enrolled course, the composer on the assignment they open. */
function LearnerWork({ work, locale }: { work: WorkCourse[]; locale?: string }) {
  const t = useAppTranslator(locale)
  const initial = useIdParam('assignmentId')
  const [openId, setOpenId] = useState<number | null>(initial)

  if (work.length === 0) {
    return (
      <div className="mx-auto max-w-4xl space-y-5">
        <h1 className="text-2xl font-bold tracking-tight">{t.t('l9.work.title')}</h1>
        <EmptyState
          title={t.t('l9.work.empty.title')}
          description={t.t('l9.work.empty.intro')}
          action={<ButtonLink href="/courses">{t.t('l9.work.browse')}</ButtonLink>}
        />
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight">{t.t('l9.work.title')}</h1>
        <p className="text-sm text-secondary">{t.t('l9.work.intro')}</p>
      </header>
      {work.map((course) => (
        <Panel key={course.courseId} title={course.title} className="space-y-1">
          {course.assignments.length === 0 ? (
            <p className="text-sm text-faint">{t.t('l9.work.course.empty')}</p>
          ) : (
            <ul>
              {course.assignments.map((assignment) => (
                <WorkRow
                  key={assignment.id}
                  assignment={assignment}
                  locale={locale}
                  open={openId === assignment.id}
                  onOpen={() => setOpenId(openId === assignment.id ? null : assignment.id)}
                />
              ))}
            </ul>
          )}
        </Panel>
      ))}
    </div>
  )
}

/** Which of the two this caller is, from the server's own answer rather than from the client. */
function AssignmentsRoute() {
  const locale = useStoredSetting<string>('language.locale')
  const t = useAppTranslator(locale)
  const mine = useQuery({
    queryKey: WORK_KEY,
    queryFn: () => apiGet<MineResponse>('/api/curriculum/assignments?mine=1'),
  })

  if (mine.isLoading) {
    return (
      <div className="mx-auto max-w-4xl space-y-3" aria-busy="true">
        <Skeleton className="h-9 w-64" />
        <Skeleton className="h-24 w-full" />
        <p role="status" className="text-sm text-faint">
          {t.t('l9.work.loading')}
        </p>
      </div>
    )
  }
  if (mine.isError || !mine.data) {
    return (
      <div className="mx-auto max-w-4xl">
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.work.error')}
        </p>
      </div>
    )
  }
  // Being staff does not mean you are not also a learner in your own course: the branch follows the
  // work the server returned, so the owner of a single-user install, enrolled in their own course,
  // gets the composer as well as the desk.
  const work = mine.data.work ?? []
  const view = assignmentsView(mine.data.role, work)
  if (view === 'work') return <LearnerWork work={work} locale={locale} />
  const withWork = work.filter((course) => course.assignments.length > 0)
  return (
    <>
      <Desk />
      {view === 'staff-and-work' ? <LearnerWork work={withWork} locale={locale} /> : null}
    </>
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
      <AssignmentsRoute />
    </Suspense>
  )
}
