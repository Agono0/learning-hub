'use client'

/**
 * Enrolling in a course and leaving it (spec LMS-083). The panel states the rule before the learner
 * acts: open, by invite or by approval, and says so plainly when the course is a draft or archived.
 * Leaving states the 90 day window in the same words the server uses. Logical CSS mirrors in Arabic.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { CourseLanguageLine } from '@/components/CourseLanguageLine'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export type EnrolmentAvailability =
  | { kind: 'enrolled' }
  | { kind: 'pending' }
  | { kind: 'open' }
  | { kind: 'by_invite' }
  | { kind: 'by_approval' }
  | { kind: 'closed'; reason: 'not_published' | 'archived' | 'unstaffed' }

export interface EnrolmentRecordView {
  state: 'active' | 'requested' | 'left'
  enrolledAt: number | null
  requestedAt: number | null
  leftAt: number | null
  lastActivityAt: number | null
}

export interface CourseEnrolmentView {
  courseId: number
  title: string
  language?: string | null
  availability: EnrolmentAvailability
  record: EnrolmentRecordView | null
  leaveStatement: string
  lessonAccess: { open: boolean; reason?: string }
}

export interface LearnerCourseRow {
  courseId: number
  title: string
  state: 'active' | 'requested' | 'left'
  lastActivityAt: number | null
  progressReadable: boolean
}

/** One plain line for a refusal. The server names the rule, the panel words it. */
export function enrolmentErrorKey(code: unknown): string {
  if (code === 'not_published') return 'l9.enrol.err.notPublished'
  if (code === 'archived') return 'l9.enrol.err.archived'
  if (code === 'invite_required') return 'l9.enrol.err.invite'
  if (code === 'already_enrolled') return 'l9.enrol.err.already'
  if (code === 'already_requested') return 'l9.enrol.err.pending'
  if (code === 'not_active') return 'l9.enrol.err.notActive'
  if (code === 'unstaffed') return 'l9.enrol.err.unstaffed'
  return 'l9.enrol.err.generic'
}

/** The sentence the page shows before the action, from the availability the server reports. */
export function availabilityKey(availability: EnrolmentAvailability): string {
  if (availability.kind === 'closed') {
    if (availability.reason === 'not_published') return 'l9.enrol.draft'
    // No teacher is left: the course takes no new learner and says so (LMS-205).
    return availability.reason === 'unstaffed' ? 'l9.enrol.unstaffed' : 'l9.enrol.archived'
  }
  if (availability.kind === 'by_invite') return 'l9.enrol.byInvite'
  if (availability.kind === 'by_approval') return 'l9.enrol.byApproval'
  if (availability.kind === 'enrolled') return 'l9.enrol.enrolled'
  if (availability.kind === 'pending') return 'l9.enrol.pending'
  return 'l9.enrol.open'
}

export function stateKey(state: LearnerCourseRow['state']): string {
  if (state === 'requested') return 'l9.enrol.stateRequested'
  if (state === 'left') return 'l9.enrol.stateLeft'
  return 'l9.enrol.stateActive'
}

export function CourseList({ courses, t }: { courses: LearnerCourseRow[]; t: Translator }) {
  if (courses.length === 0) {
    return (
      <p role="status" className="text-sm text-faint">
        {t.t('l9.enrol.empty')}
      </p>
    )
  }
  return (
    <ul className="space-y-2" data-testid="course-list">
      {courses.map((course) => (
        <li
          key={course.courseId}
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-3 backdrop-blur"
        >
          <span className="text-sm font-medium">{course.title}</span>
          <span className="text-xs text-faint">
            {t.t(stateKey(course.state))}
            {course.state === 'left' && !course.progressReadable
              ? ` · ${t.t('l9.enrol.gone')}`
              : ''}
          </span>
        </li>
      ))}
    </ul>
  )
}

export function CourseEnrolmentPanel({
  courseId,
  locale: requestedLocale,
}: {
  courseId: number | null
  locale?: string
}) {
  const t = useAppTranslator(requestedLocale)
  const locale = t.locale
  const [view, setView] = useState<CourseEnrolmentView | null>(null)
  const [courses, setCourses] = useState<LearnerCourseRow[]>([])
  const [inviteCode, setInviteCode] = useState('')
  const [load, setLoad] = useState<'loading' | 'error' | 'ok'>('loading')
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const refresh = useCallback(async () => {
    try {
      if (courseId === null) {
        const res = await apiGet<{ courses: LearnerCourseRow[] }>('/api/curriculum/enrolments')
        setCourses(res.courses ?? [])
      } else {
        const res = await apiGet<{ view: CourseEnrolmentView }>(
          `/api/curriculum/enrolments?courseId=${courseId}`,
        )
        setView(res.view)
      }
      setLoad('ok')
    } catch {
      setLoad('error')
    }
  }, [courseId])

  useEffect(() => {
    setLoad('loading')
    void refresh()
  }, [refresh])

  const post = async (payload: Record<string, unknown>, done: string) => {
    setBusy(true)
    try {
      await apiSend('/api/curriculum/enrolments', 'POST', payload)
      setNote(t.t(done))
      await refresh()
    } catch (err) {
      setNote(t.t(enrolmentErrorKey((err as { detail?: { code?: string } })?.detail?.code)))
    } finally {
      setBusy(false)
    }
  }

  const body = () => {
    if (load === 'loading') {
      return (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.enrol.loading')}
        </p>
      )
    }
    if (load === 'error') {
      return (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.enrol.error')}
        </p>
      )
    }
    if (courseId === null || view === null) return <CourseList courses={courses} t={t} />
    const record = view.record
    const canEnrol =
      view.availability.kind === 'open' ||
      view.availability.kind === 'by_invite' ||
      view.availability.kind === 'by_approval'
    return (
      <div className="space-y-3">
        <p className="text-sm">{t.t(availabilityKey(view.availability))}</p>
        {canEnrol ? (
          <>
            <CourseLanguageLine
              language={view.language ?? null}
              appLanguage={locale}
              locale={locale}
              showStance={false}
              testId="enrol-language"
            />
            <form
              onSubmit={(e) => {
                e.preventDefault()
                void post(
                  {
                    action: 'enrol',
                    courseId: view.courseId,
                    invited: inviteCode.trim() ? true : undefined,
                  },
                  view.availability.kind === 'by_approval'
                    ? 'l9.enrol.requestedNote'
                    : 'l9.enrol.enrolledNote',
                )
              }}
              className="flex flex-wrap items-end gap-2"
            >
              {view.availability.kind === 'by_invite' ? (
                <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
                  {t.t('l9.enrol.inviteCode')}
                  <input
                    value={inviteCode}
                    onChange={(e) => setInviteCode(e.target.value)}
                    className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                  />
                </label>
              ) : null}
              <Button type="submit" disabled={busy}>
                {t.t(
                  view.availability.kind === 'by_approval' ? 'l9.enrol.request' : 'l9.enrol.enrol',
                )}
              </Button>
            </form>
          </>
        ) : null}
        {record?.state === 'active' ? (
          <div className="space-y-1">
            {!view.lessonAccess.open && view.lessonAccess.reason === 'archived' ? (
              <p className="text-xs text-faint">{t.t('l9.enrol.lessonBlocked')}</p>
            ) : null}
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() =>
                void post({ action: 'leave', courseId: view.courseId }, 'l9.enrol.left')
              }
            >
              {t.t('l9.enrol.leave')}
            </Button>
          </div>
        ) : null}
        <p className="text-xs text-faint">{view.leaveStatement || t.t('l9.enrol.window')}</p>
      </div>
    )
  }

  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir}>
      <div className="space-y-1">
        <h2 className="text-base font-semibold">
          {courseId === null ? t.t('l9.enrol.listTitle') : view?.title || t.t('l9.enrol.title')}
        </h2>
        <p className="text-xs text-faint">{t.t('l9.enrol.intro')}</p>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      {body()}
    </Panel>
  )
}
