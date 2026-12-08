'use client'

/**
 * Your record in this course (spec LMS-200, LMS-201, LMS-206). Your own submissions, the feedback
 * released to you and any regrade stay readable after the course closes, with the window stated
 * as a date. A submission a teacher removed from the course view is still in your copy. The one
 * warning before the window ends shows until you have read it. A short section says what a course
 * never records about you.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface RecordSubmissionRow {
  id: number
  assignmentTitle: string
  reference: string
  versionNo: number
  submittedAt: number
  text: string | null
  files: { name: string; bytes: number }[]
  removedFromCourse: boolean
  feedback: { total: number | null; overallNote: string; releasedAt: number } | null
  corrections: { previousTotal: number; newTotal: number; reason: string; at: number }[]
}
export interface CourseRecordRow {
  courseTitle: string
  enrolled: boolean
  accessEndedAt: number | null
  endReason: 'course_ended' | 'course_retired' | 'withdrawn' | null
  retention:
    | { phase: 'active' }
    | { phase: 'readable'; expiresAt: number; daysLeft: number }
    | { phase: 'expired'; expiresAt: number }
  windowDays: number
  warningDue: boolean
  submissions: RecordSubmissionRow[]
  certificate: { code: string; issuedAt: string } | null
}

/** The window as one sentence with the date and the zone named. */
export function windowLine(rec: CourseRecordRow, t: Translator, locale: string): string {
  if (rec.retention.phase === 'active') {
    return t.t('l9.rec.window.active', { days: rec.windowDays })
  }
  const date = new Date(rec.retention.expiresAt).toLocaleDateString(locale, { timeZone: 'UTC' })
  return rec.retention.phase === 'expired'
    ? t.t('l9.rec.window.expired', { date })
    : t.t('l9.rec.window.readable', { date, days: rec.retention.daysLeft })
}

export function RecordBody({
  rec,
  t,
  locale,
}: {
  rec: CourseRecordRow
  t: Translator
  locale?: string
}) {
  return (
    <div className="space-y-3">
      <p className="text-sm" data-testid="record-window">
        {windowLine(rec, t, t.locale)} <span className="text-faint">{t.t('l9.rec.zone')}</span>
      </p>
      {rec.certificate ? (
        <p className="text-sm" data-testid="record-certificate">
          {t.t('l9.rec.certificate')} <bdi dir="ltr">{rec.certificate.code}</bdi>
        </p>
      ) : null}
      {rec.submissions.length === 0 ? (
        <p className="text-sm text-faint">{t.t('l9.rec.empty')}</p>
      ) : (
        <ul className="space-y-3">
          {rec.submissions.map((s) => (
            <li
              key={s.id}
              className="space-y-1 rounded-2xl border border-neutral-200 dark:border-white/10 p-3 text-sm"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <h3 className="font-semibold" dir="auto">
                  {s.assignmentTitle}
                </h3>
                <bdi dir="ltr" className="text-xs text-faint">
                  {s.reference}
                </bdi>
              </div>
              {s.removedFromCourse ? (
                <p className="text-xs text-faint">{t.t('l9.rec.removed')}</p>
              ) : null}
              {s.text ? (
                <p className="whitespace-pre-line" dir="auto">
                  {s.text}
                </p>
              ) : null}
              {s.files.length > 0 ? (
                <p className="text-xs text-faint" dir="auto">
                  {s.files.map((f) => f.name).join(', ')}
                </p>
              ) : null}
              {s.feedback ? (
                <div className="space-y-1">
                  <p className="font-medium">
                    {t.t('l9.rec.feedback')}
                    {s.feedback.total !== null ? ` · ${s.feedback.total}` : ''}
                  </p>
                  {s.feedback.overallNote ? <p dir="auto">{s.feedback.overallNote}</p> : null}
                  {s.corrections.map((c) => (
                    <p key={c.at} className="text-xs text-faint">
                      {t.t('l9.rec.correction', {
                        from: c.previousTotal,
                        to: c.newTotal,
                        reason: c.reason,
                      })}
                    </p>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-faint">{t.t('l9.rec.noFeedback')}</p>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

/**
 * The limits on what a course keeps are stated once, in "What this course never keeps about you"
 * (`CourseKeepsSection`, LMS-206). The record says where, in one line, instead of repeating the list.
 */
export function KeepsPointer({ t }: { t: Translator }) {
  return (
    <p className="text-xs text-faint" data-testid="keeps-pointer">
      {t.t('l9.rec.keepsPointer', { title: t.t('l9.keep.title') })}
    </p>
  )
}

export function LearnerRecordPanel({ courseId, locale }: { courseId: number; locale?: string }) {
  const t = useAppTranslator(locale)
  const [rec, setRec] = useState<CourseRecordRow | null>(null)
  const [load, setLoad] = useState<'loading' | 'error' | 'ok'>('loading')
  const [busy, setBusy] = useState(false)

  const refresh = useCallback(async () => {
    try {
      const res = await apiGet<{ record: CourseRecordRow }>(
        `/api/curriculum/learner-record?courseId=${courseId}`,
      )
      setRec(res.record)
      setLoad('ok')
    } catch {
      setLoad('error')
    }
  }, [courseId])

  useEffect(() => {
    setLoad('loading')
    void refresh()
  }, [refresh])

  const ack = async () => {
    setBusy(true)
    try {
      await apiSend('/api/curriculum/learner-record', 'POST', { action: 'ack', courseId })
      await refresh()
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir} data-testid="learner-record">
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.rec.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.rec.intro')}</p>
      </div>
      {load === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.rec.loading')}
        </p>
      ) : load === 'error' || !rec ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.rec.error')}
        </p>
      ) : (
        <>
          {rec.warningDue ? (
            <div
              role="alert"
              className="space-y-2 rounded-2xl border border-neutral-200 dark:border-white/20 p-3 text-sm"
            >
              <p>{t.t('l9.rec.warning')}</p>
              <Button type="button" disabled={busy} onClick={() => void ack()}>
                {t.t('l9.rec.warningOk')}
              </Button>
            </div>
          ) : null}
          <RecordBody rec={rec} t={t} locale={locale} />
        </>
      )}
      <KeepsPointer t={t} />
    </Panel>
  )
}
