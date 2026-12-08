'use client'

/**
 * The teacher's side of handing in (spec LMS-093, LMS-094). Every version is listed with its time,
 * its late mark and whether it is the graded one; grading states the version, reopening is recorded,
 * an extension is given with a new time, and the course's late policy is edited in one place that
 * states when it stops changing. Logical CSS mirrors the panel in Arabic.
 */
import React, { useCallback, useEffect, useState } from 'react'
import Link from 'next/link'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'
import { TemporalInput } from '@/components/ui/temporal-input'

export interface TeacherSubmissionRow {
  id: number
  userId: string
  submittedAt: number
  versionNo: number
  graded: boolean
  late: boolean
  reference: string
}

export interface LatePolicyView {
  kind: 'none' | 'deduct_per_day' | 'cutoff' | 'feedback_only'
  line: string
  locked: boolean
  lockedStatement: string
}

/** One plain line for a refusal. */
export function teacherErrorKey(code: unknown): string {
  if (code === 'policy_locked') return 'l9.late.err.locked'
  return 'l9.tch.err.generic'
}

/** The policy line and its lock, from the server, never re-worded here. */
export function LatePolicyLine({ policy }: { policy: LatePolicyView }) {
  return (
    <div className="space-y-1" data-testid="late-policy">
      <p className="text-sm">{policy.line}</p>
      {policy.locked ? <p className="text-xs text-faint">{policy.lockedStatement}</p> : null}
    </div>
  )
}

/**
 * Where a version is read: the second-mark desk and the released result. Both take the submission
 * from the URL, so the row that lists a version is the one place that can hand it to them.
 */
export function deskHref(
  desk: 'gradebook' | 'moderation',
  ids: { courseId: number; assignmentId?: number | null; submissionId: number },
): string {
  const query = new URLSearchParams({
    courseId: String(ids.courseId),
    submissionId: String(ids.submissionId),
  })
  if (ids.assignmentId != null) query.set('assignmentId', String(ids.assignmentId))
  return `/courses/${desk}?${query.toString()}`
}

export function TeacherSubmissionList({
  rows,
  gradedId,
  onGrade,
  courseId = null,
  assignmentId = null,
  t,
}: {
  rows: TeacherSubmissionRow[]
  gradedId: number | null
  onGrade?: (row: TeacherSubmissionRow) => void
  /** The course the desk is open on. With no course there is nowhere to link a version to. */
  courseId?: number | null
  assignmentId?: number | null
  t: Translator
}) {
  if (rows.length === 0) {
    return (
      <p role="status" className="text-sm text-faint">
        {t.t('l9.tch.empty')}
      </p>
    )
  }
  return (
    <ul className="space-y-2" data-testid="teacher-submissions">
      {rows.map((row) => (
        <li
          key={row.id}
          className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-3 backdrop-blur"
        >
          <span className="text-sm font-medium">
            {row.userId} · {t.t('l9.ver.version')} {row.versionNo}
          </span>
          <span className="text-xs text-faint">
            {new Date(row.submittedAt).toISOString()} ·{' '}
            {row.late ? t.t('l9.tch.late') : t.t('l9.tch.onTime')}
            {row.id === gradedId ? ` · ${t.t('l9.tch.graded')}` : ''}
          </span>
          {onGrade && row.id !== gradedId ? (
            <Button type="button" variant="secondary" onClick={() => onGrade(row)}>
              {t.t('l9.tch.grade')}
            </Button>
          ) : null}
          {/*
           * The two desks that read one version take its id from the URL and from nowhere else, and
           * nothing linked to them: they rendered only for a hand-typed address. The version row is
           * where a teacher already is, so the way in belongs on it.
           */}
          {courseId !== null ? (
            <span className="flex flex-wrap items-center gap-2">
              <Link
                className="btn-ghost [@media(pointer:coarse)]:min-h-11"
                href={deskHref('moderation', { courseId, assignmentId, submissionId: row.id })}
              >
                {t.t('l9.tch.secondMark')}
              </Link>
              <Link
                className="btn-ghost [@media(pointer:coarse)]:min-h-11"
                href={deskHref('gradebook', { courseId, assignmentId, submissionId: row.id })}
              >
                {t.t('l9.tch.result')}
              </Link>
            </span>
          ) : null}
        </li>
      ))}
    </ul>
  )
}

export function CourseTeacherSubmissionsPanel({
  assignmentId,
  courseId,
  locale,
}: {
  assignmentId: number | null
  courseId: number | null
  locale?: string
}) {
  const t = useAppTranslator(locale)
  const [rows, setRows] = useState<TeacherSubmissionRow[]>([])
  const [policy, setPolicy] = useState<LatePolicyView | null>(null)
  const [gradedId, setGradedId] = useState<number | null>(null)
  const [kind, setKind] = useState<LatePolicyView['kind']>('none')
  const [perDay, setPerDay] = useState('2')
  const [newDue, setNewDue] = useState('')
  const [extLearner, setExtLearner] = useState('')
  const [load, setLoad] = useState<'loading' | 'error' | 'ok'>('loading')
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const learnerIds = Array.from(new Set(rows.map((r) => r.userId)))

  const refresh = useCallback(async () => {
    if (assignmentId === null) return
    try {
      const res = await apiGet<{
        submissions: TeacherSubmissionRow[]
        gradedId: number | null
        latePolicy: LatePolicyView
      }>(`/api/curriculum/assignments?submissionsFor=${assignmentId}`)
      setRows(res.submissions ?? [])
      setGradedId(res.gradedId ?? null)
      setPolicy(res.latePolicy)
      setKind(res.latePolicy.kind)
      setLoad('ok')
    } catch {
      setLoad('error')
    }
  }, [assignmentId])

  useEffect(() => {
    setLoad('loading')
    void refresh()
  }, [refresh])

  const act = async (payload: Record<string, unknown>, done: string) => {
    setBusy(true)
    try {
      await apiSend('/api/curriculum/assignments', 'POST', payload)
      setNote(t.t(done))
      await refresh()
    } catch (err) {
      setNote(t.t(teacherErrorKey((err as { detail?: { code?: string } })?.detail?.code)))
    } finally {
      setBusy(false)
    }
  }

  if (assignmentId === null) return null
  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir}>
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.tch.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.tch.intro')}</p>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      {load === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.tch.loading')}
        </p>
      ) : load === 'error' ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.tch.error')}
        </p>
      ) : (
        <>
          <TeacherSubmissionList
            rows={rows}
            gradedId={gradedId}
            courseId={courseId}
            assignmentId={assignmentId}
            t={t}
            onGrade={(row) =>
              void act({ action: 'grade', assignmentId, submissionId: row.id }, 'l9.tch.graded')
            }
          />
          <Button
            type="button"
            variant="secondary"
            disabled={busy}
            onClick={() => void act({ action: 'reopen', assignmentId }, 'l9.tch.reopened')}
          >
            {t.t('l9.tch.reopen')}
          </Button>
          {policy ? <LatePolicyLine policy={policy} /> : null}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void act(
                {
                  action: 'extension',
                  assignmentId,
                  userId: extLearner || learnerIds[0] || '',
                  newDueAt: newDue ? new Date(newDue).getTime() : Date.now(),
                },
                'l9.tch.granted',
              )
            }}
            className="flex flex-wrap items-end gap-2"
          >
            <label className="w-36 space-y-1 text-xs text-faint">
              {t.t('l9.tch.learner')}
              <select
                value={extLearner || learnerIds[0] || ''}
                onChange={(e) => setExtLearner(e.target.value)}
                className="[@media(pointer:coarse)]:min-h-11 w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current"
              >
                {learnerIds.map((id) => (
                  <option key={id} value={id}>
                    {id}
                  </option>
                ))}
              </select>
            </label>
            <label className="field-grow space-y-1 text-xs text-faint">
              {t.t('l9.tch.extension')} · {t.t('l9.tch.newDue')}
              <TemporalInput
                type="datetime-local"
                value={newDue}
                onChange={(e) => setNewDue(e.target.value)}
                className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
              />
            </label>
            <Button
              type="submit"
              variant="secondary"
              disabled={busy || !newDue || learnerIds.length === 0}
            >
              {t.t('l9.tch.grant')}
            </Button>
          </form>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void act(
                {
                  action: 'latePolicy',
                  courseId,
                  kind,
                  deductionPerDay: Number(perDay) || 0,
                },
                'l9.late.saved',
              )
            }}
            className="space-y-2"
          >
            <label className="block space-y-1 text-xs text-faint">
              {t.t('l9.late.title')}
              <select
                value={kind}
                onChange={(e) => setKind(e.target.value as LatePolicyView['kind'])}
                className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
              >
                {(['none', 'deduct_per_day', 'cutoff', 'feedback_only'] as const).map((option) => (
                  <option key={option} value={option}>
                    {t.t(
                      `l9.late.${option === 'deduct_per_day' ? 'deduct' : option === 'feedback_only' ? 'feedback' : option}`,
                    )}
                  </option>
                ))}
              </select>
            </label>
            {kind === 'deduct_per_day' ? (
              <label className="block space-y-1 text-xs text-faint">
                {t.t('l9.late.perDay')}
                <input
                  type="number"
                  min={0}
                  value={perDay}
                  onChange={(e) => setPerDay(e.target.value)}
                  className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                />
              </label>
            ) : null}
            <Button type="submit" variant="secondary" disabled={busy || policy?.locked}>
              {t.t('l9.late.save')}
            </Button>
          </form>
        </>
      )}
    </Panel>
  )
}
