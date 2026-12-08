'use client'

/**
 * Writing an assignment (spec LMS-090). The panel asks for what to hand in, how it is judged and
 * when it is due, states the judging line before publishing, and refuses a publish that has no due
 * date or no maximum with both named. Logical CSS mirrors the panel in Arabic.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'
import { readerZone } from '@/lib/reader-day'
import { TemporalInput } from '@/components/ui/temporal-input'

export interface AssignmentView {
  id: number
  courseId: number
  title: string
  instructions: string
  dueAt: number | null
  zone: string | null
  pointsMax: number | null
  submissionKind: 'text' | 'file' | 'files' | 'project_stage'
  rubricId: string | null
  state: 'draft' | 'published'
  judgingBasis: string
}

/** One plain line for a refusal. The server names the rule, the panel words it. */
export function assignmentErrorKey(code: unknown): string {
  if (code === 'missing_fields') return 'l9.asg.err.missing'
  if (code === 'bad_points') return 'l9.asg.err.points'
  if (code === 'bad_kind') return 'l9.asg.err.kind'
  if (code === 'points_locked') return 'l9.asg.err.locked'
  return 'l9.asg.err.generic'
}

export function stateKey(state: AssignmentView['state']): string {
  return state === 'published' ? 'l9.asg.published' : 'l9.asg.draft'
}

/** The one line a learner reads: the judging basis, straight from the server. */
export function JudgingLine({ assignment, t }: { assignment: AssignmentView; t: Translator }) {
  return (
    <p className="text-xs text-faint" data-testid="judging-line">
      {t.t('l9.asg.judging')}: {assignment.judgingBasis}
    </p>
  )
}

export function AssignmentList({
  assignments,
  t,
  onEdit,
}: {
  assignments: AssignmentView[]
  t: Translator
  onEdit?: (assignment: AssignmentView) => void
}) {
  if (assignments.length === 0) {
    return (
      <p role="status" className="text-sm text-faint">
        {t.t('l9.asg.empty')}
      </p>
    )
  }
  return (
    <ul className="space-y-2" data-testid="assignment-list">
      {assignments.map((assignment) => (
        <li
          key={assignment.id}
          className="space-y-1 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-3 backdrop-blur"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-medium">{assignment.title}</span>
            <span className="flex items-center gap-2">
              <span className="text-xs text-faint">{t.t(stateKey(assignment.state))}</span>
              {onEdit ? (
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => onEdit(assignment)}
                  aria-label={`${t.t('l9.asg.edit')}: ${assignment.title}`}
                >
                  {t.t('l9.asg.edit')}
                </Button>
              ) : null}
            </span>
          </div>
          <JudgingLine assignment={assignment} t={t} />
        </li>
      ))}
    </ul>
  )
}

export function CourseAssignmentPanel({
  courseId,
  locale,
}: {
  courseId: number | null
  locale?: string
}) {
  const t = useAppTranslator(locale)
  const [assignments, setAssignments] = useState<AssignmentView[]>([])
  const [title, setTitle] = useState('')
  const [instructions, setInstructions] = useState('')
  const [due, setDue] = useState('')
  const [zone, setZone] = useState(() => readerZone())
  const [points, setPoints] = useState('')
  const [kind, setKind] = useState<AssignmentView['submissionKind']>('text')
  const [load, setLoad] = useState<'loading' | 'error' | 'ok'>('loading')
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [editing, setEditing] = useState<number | null>(null)

  const refresh = useCallback(async () => {
    if (courseId === null) return
    try {
      const res = await apiGet<{ assignments: AssignmentView[] }>(
        `/api/curriculum/assignments?courseId=${courseId}`,
      )
      setAssignments(res.assignments ?? [])
      setLoad('ok')
    } catch {
      setLoad('error')
    }
  }, [courseId])

  useEffect(() => {
    setLoad('loading')
    void refresh()
  }, [refresh])

  const loadForEdit = (assignment: AssignmentView) => {
    setEditing(assignment.id)
    setTitle(assignment.title)
    setInstructions(assignment.instructions)
    setDue(assignment.dueAt ? new Date(assignment.dueAt).toISOString().slice(0, 16) : '')
    setZone(assignment.zone ?? readerZone())
    setPoints(assignment.pointsMax ? String(assignment.pointsMax) : '')
    setKind(assignment.submissionKind)
    setNote(null)
  }

  const reset = () => {
    setEditing(null)
    setTitle('')
    setInstructions('')
    setDue('')
    setPoints('')
  }

  const save = async (publish: boolean) => {
    setBusy(true)
    try {
      if (editing !== null) {
        await apiSend('/api/curriculum/assignments', 'POST', {
          action: 'update',
          id: editing,
          title: title.trim(),
          instructions,
          dueAt: due ? new Date(due).getTime() : null,
          zone: zone || null,
          pointsMax: points ? Number(points) : null,
          submissionKind: kind,
        })
        setNote(t.t('l9.asg.updated'))
      } else {
        await apiSend('/api/curriculum/assignments', 'POST', {
          action: 'create',
          courseId,
          title: title.trim(),
          instructions,
          dueAt: due ? new Date(due).getTime() : undefined,
          zone,
          pointsMax: points ? Number(points) : undefined,
          submissionKind: kind,
          publish,
        })
        setNote(t.t(publish ? 'l9.asg.publishedNote' : 'l9.asg.saved'))
      }
      reset()
      await refresh()
    } catch (err) {
      setNote(t.t(assignmentErrorKey((err as { detail?: { code?: string } })?.detail?.code)))
    } finally {
      setBusy(false)
    }
  }

  if (courseId === null) return null
  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir}>
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.asg.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.asg.intro')}</p>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault()
          void save(false)
        }}
        className="space-y-2"
      >
        <label className="block space-y-1 text-xs text-faint">
          {t.t('l9.asg.name')}
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
            className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
          />
        </label>
        <label className="block space-y-1 text-xs text-faint">
          {t.t('l9.asg.instructions')}
          <textarea
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            rows={3}
            className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
          />
        </label>
        <div className="flex flex-wrap gap-2">
          <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
            {t.t('l9.asg.due')}
            <TemporalInput
              type="datetime-local"
              value={due}
              onChange={(e) => setDue(e.target.value)}
              className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
            />
          </label>
          <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
            {t.t('l9.asg.zone')}
            <input
              value={zone}
              onChange={(e) => setZone(e.target.value)}
              className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
            />
          </label>
          <label className="w-28 space-y-1 text-xs text-faint">
            {t.t('l9.asg.points')}
            <input
              type="number"
              min={1}
              max={1000}
              value={points}
              onChange={(e) => setPoints(e.target.value)}
              className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
            />
          </label>
          <label className="space-y-1 text-xs text-faint">
            {t.t('l9.asg.kind')}
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as AssignmentView['submissionKind'])}
              className="rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
            >
              {(['text', 'file', 'files', 'project_stage'] as const).map((option) => (
                <option key={option} value={option}>
                  {t.t(`l9.asg.kind.${option}`)}
                </option>
              ))}
            </select>
          </label>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={busy || !title.trim()}>
            {t.t(editing === null ? 'l9.asg.save' : 'l9.asg.saveChanges')}
          </Button>
          {editing === null ? (
            <Button
              type="button"
              variant="secondary"
              disabled={busy || !title.trim()}
              onClick={() => void save(true)}
            >
              {t.t('l9.asg.publish')}
            </Button>
          ) : (
            <Button type="button" variant="secondary" onClick={reset}>
              {t.t('l9.asg.cancelEdit')}
            </Button>
          )}
        </div>
        {editing !== null ? <p className="text-xs text-faint">{t.t('l9.asg.locked')}</p> : null}
      </form>
      {load === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.asg.loading')}
        </p>
      ) : load === 'error' ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.asg.error')}
        </p>
      ) : (
        <AssignmentList assignments={assignments} t={t} onEdit={loadForEdit} />
      )}
    </Panel>
  )
}
