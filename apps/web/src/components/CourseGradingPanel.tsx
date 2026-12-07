'use client'

/**
 * Feedback, a corrected grade and the gradebook export (spec LMS-095 to LMS-097). The teacher picks
 * a level per criterion and writes a note against it, the panel shows the total with how it was
 * reached, and releasing needs a confirm. A correction keeps the earlier total in the history and
 * states the new one to the learner. The export lists its columns before the file is made.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface Pick {
  criterionId: string
  level: string
  points: number
}

export interface FeedbackView {
  submissionId: number
  picks: Pick[]
  notes: { criterionId: string; note: string }[]
  overallNote: string
  total: number | null
  arithmetic: string | null
  releasedAt: number | null
  readAt: number | null
  visible: boolean
}

export interface ChangeView {
  previousTotal: number
  newTotal: number
  reason: string
  notice: string
}

/** One plain line for a refusal. */
export function gradingErrorKey(code: unknown): string {
  if (code === 'orphan_note') return 'l9.grade.err.orphan'
  if (code === 'note_too_long') return 'l9.grade.err.long'
  if (code === 'no_picks') return 'l9.grade.err.picks'
  if (code === 'released') return 'l9.grade.err.released'
  if (code === 'reason_required') return 'l9.grade.err.reason'
  if (code === 'not_a_teacher') return 'l9.grade.err.role'
  if (code === 'bad_total') return 'l9.grade.err.total'
  if (code === 'already_requested') return 'l9.grade.err.requested'
  return 'l9.grade.err.generic'
}

/** What the learner reads: each note against its criterion, the total and how it was reached. */
export function FeedbackCard({ feedback, t }: { feedback: FeedbackView; t: Translator }) {
  return (
    <div className="space-y-2" data-testid="feedback-card">
      <ul className="space-y-1">
        {feedback.picks.map((pick) => {
          const note = feedback.notes.find((entry) => entry.criterionId === pick.criterionId)
          return (
            <li
              key={pick.criterionId}
              className="rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-2"
            >
              <p className="text-sm font-medium">
                {pick.criterionId} · {pick.level} · {pick.points}
              </p>
              {note ? <p className="text-xs text-faint">{note.note}</p> : null}
            </li>
          )
        })}
      </ul>
      <p className="text-sm">
        {t.t('l9.grade.total')}: {feedback.total ?? 0}
      </p>
      {feedback.arithmetic ? (
        <p className="text-xs text-faint">
          {t.t('l9.grade.arithmetic')}: {feedback.arithmetic}
        </p>
      ) : null}
      {feedback.overallNote ? <p className="text-sm">{feedback.overallNote}</p> : null}
    </div>
  )
}

export function CourseGradingPanel({
  submissionId,
  courseId,
  locale,
}: {
  submissionId: number | null
  courseId: number | null
  locale?: string
}) {
  const t = useAppTranslator(locale)
  const [feedback, setFeedback] = useState<FeedbackView | null>(null)
  const [changes, setChanges] = useState<ChangeView[]>([])
  const [picks, setPicks] = useState<Pick[]>([
    { criterionId: 'accuracy', level: 'good', points: 10 },
  ])
  const [notes, setNotes] = useState<{ criterionId: string; note: string }[]>([])
  const [overall, setOverall] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [newTotal, setNewTotal] = useState('')
  const [reason, setReason] = useState('')
  const [exported, setExported] = useState<{ rowCount: number; columns: string[] } | null>(null)
  const [load, setLoad] = useState<'loading' | 'error' | 'ok'>('loading')
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const refresh = useCallback(async () => {
    if (submissionId === null) return
    try {
      const res = await apiGet<{
        feedback: FeedbackView | null
        draft: FeedbackView | null
        changes: ChangeView[]
      }>(`/api/curriculum/grading?submissionId=${submissionId}`)
      const shown = res.feedback ?? res.draft
      setFeedback(shown)
      setChanges(res.changes ?? [])
      if (shown) {
        setPicks(shown.picks.length > 0 ? shown.picks : picks)
        setNotes(shown.notes)
        setOverall(shown.overallNote)
      }
      setLoad('ok')
    } catch {
      setLoad('error')
    }
  }, [submissionId])

  useEffect(() => {
    setLoad('loading')
    void refresh()
  }, [refresh])

  const act = async (payload: Record<string, unknown>, done: string) => {
    setBusy(true)
    try {
      await apiSend('/api/curriculum/grading', 'POST', payload)
      setNote(t.t(done))
      await refresh()
    } catch (err) {
      setNote(t.t(gradingErrorKey((err as { detail?: { code?: string } })?.detail?.code)))
    } finally {
      setBusy(false)
    }
  }

  if (submissionId === null) return null
  const total = picks.reduce((sum, pick) => sum + pick.points, 0)
  const arithmetic = `${picks.map((p) => `${p.criterionId} ${p.level} ${p.points}`).join(' + ')} = ${total}`
  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir}>
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.grade.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.grade.intro')}</p>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      {load === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.grade.loading')}
        </p>
      ) : load === 'error' ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.grade.error')}
        </p>
      ) : (
        <>
          {feedback?.visible ? (
            <FeedbackCard feedback={feedback} t={t} />
          ) : (
            <p className="text-xs text-faint">{t.t('l9.grade.pending')}</p>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void act(
                { action: 'draft', submissionId, picks, notes, overallNote: overall },
                'l9.grade.saved',
              )
            }}
            className="space-y-2"
          >
            {picks.map((pick, index) => (
              <div key={pick.criterionId} className="flex flex-wrap items-end gap-2">
                <label className="field-grow space-y-1 text-xs text-faint">
                  {t.t('l9.grade.criterion')}
                  <input
                    value={pick.criterionId}
                    onChange={(e) =>
                      setPicks(
                        picks.map((entry, i) =>
                          i === index ? { ...entry, criterionId: e.target.value } : entry,
                        ),
                      )
                    }
                    className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                  />
                </label>
                <label className="w-28 space-y-1 text-xs text-faint">
                  {t.t('l9.grade.level')}
                  <input
                    value={pick.level}
                    onChange={(e) =>
                      setPicks(
                        picks.map((entry, i) =>
                          i === index ? { ...entry, level: e.target.value } : entry,
                        ),
                      )
                    }
                    className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                  />
                </label>
                <label className="w-20 space-y-1 text-xs text-faint">
                  {t.t('l9.grade.points')}
                  <input
                    type="number"
                    min={0}
                    value={pick.points}
                    onChange={(e) =>
                      setPicks(
                        picks.map((entry, i) =>
                          i === index ? { ...entry, points: Number(e.target.value) } : entry,
                        ),
                      )
                    }
                    className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                  />
                </label>
                <label className="field-grow space-y-1 text-xs text-faint">
                  {t.t('l9.grade.note')}
                  <input
                    value={
                      notes.find((entry) => entry.criterionId === pick.criterionId)?.note ?? ''
                    }
                    onChange={(e) =>
                      setNotes([
                        ...notes.filter((entry) => entry.criterionId !== pick.criterionId),
                        { criterionId: pick.criterionId, note: e.target.value },
                      ])
                    }
                    className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                  />
                </label>
              </div>
            ))}
            <label className="block space-y-1 text-xs text-faint">
              {t.t('l9.grade.overall')}
              <textarea
                value={overall}
                onChange={(e) => setOverall(e.target.value)}
                rows={2}
                maxLength={2000}
                className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
              />
            </label>
            <p className="text-sm">
              {t.t('l9.grade.total')}: {total}
            </p>
            <p className="text-xs text-faint">
              {t.t('l9.grade.arithmetic')}: {arithmetic}
            </p>
            <Button type="submit" disabled={busy}>
              {t.t('l9.grade.save')}
            </Button>
          </form>
          <div className="space-y-2">
            <label className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
              />
              {t.t('l9.grade.confirm')}
            </label>
            <Button
              type="button"
              variant="secondary"
              disabled={busy || !confirmed}
              onClick={() => void act({ action: 'release', submissionId }, 'l9.grade.released')}
            >
              {t.t('l9.grade.release')}
            </Button>
            <p className="text-xs text-faint">{t.t('l9.grade.releasedNote')}</p>
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void act(
                {
                  action: 'regrade',
                  submissionId,
                  newTotal: Number(newTotal),
                  reason,
                },
                'l9.grade.regraded',
              )
            }}
            className="flex flex-wrap items-end gap-2"
          >
            <label className="w-24 space-y-1 text-xs text-faint">
              {t.t('l9.grade.newTotal')}
              <input
                type="number"
                min={0}
                value={newTotal}
                onChange={(e) => setNewTotal(e.target.value)}
                className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
              />
            </label>
            <label className="field-grow space-y-1 text-xs text-faint">
              {t.t('l9.grade.reason')}
              <input
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
              />
            </label>
            <Button type="submit" variant="secondary" disabled={busy || !reason.trim()}>
              {t.t('l9.grade.regrade')}
            </Button>
          </form>
          {changes.length > 0 ? (
            <ul className="space-y-1" data-testid="grade-history">
              <p className="text-sm font-medium">{t.t('l9.grade.history')}</p>
              {changes.map((change, index) => (
                <li key={index} className="text-xs text-faint">
                  {change.notice} {change.reason}
                </li>
              ))}
            </ul>
          ) : null}
          <div className="space-y-2">
            <p className="text-xs text-faint">{t.t('l9.grade.columns')}</p>
            <Button
              type="button"
              variant="secondary"
              disabled={busy || courseId === null}
              onClick={async () => {
                setBusy(true)
                try {
                  const res = await apiSend<{ rowCount: number; columns: string[] }>(
                    '/api/curriculum/grading',
                    'POST',
                    { action: 'export', courseId },
                  )
                  setExported({ rowCount: res.rowCount, columns: res.columns })
                  setNote(
                    `${t.t('l9.grade.exported')} ${t.t('l9.grade.rows', { n: res.rowCount ?? 0 })}`,
                  )
                } catch (err) {
                  setNote(
                    t.t(gradingErrorKey((err as { detail?: { code?: string } })?.detail?.code)),
                  )
                } finally {
                  setBusy(false)
                }
              }}
            >
              {t.t('l9.grade.export')}
            </Button>
            {exported ? (
              <p className="text-xs text-faint" data-testid="export-summary">
                {exported.columns.join(', ')} · {exported.rowCount}
              </p>
            ) : null}
          </div>
        </>
      )}
    </Panel>
  )
}
