'use client'
import React, { useCallback, useEffect, useState } from 'react'
import {
  PERIODIC_KINDS,
  WEEK_STARTS,
  type PeriodicKind,
  type WeekStart,
} from '@learning-hub/core/note-system/index'
import type { Page } from '@learning-hub/core/pages/index'
import { periodicNotes } from '@/lib/notes-system-api'
import { localDateString } from './DailyNotes'
import { useNotesText } from './useNotesText'
import './pages-lane-catalogs'
import { TemporalInput } from '@/components/ui/temporal-input'

interface Props {
  workspaceId: string
  disabled: boolean
  classes: string
  mayLeave: () => Promise<boolean>
  onOpened: (id: string, how: 'opened' | 'created' | 'restored') => Promise<void>
  onError: (message: string) => void
}

/**
 * Weekly, monthly, quarterly and yearly notes. Pick a kind and a date: "Open this period" opens
 * the note for the period that holds the date (a new one comes from the template of that kind, a
 * trashed one is restored, and opening twice never makes two). Previous and next step to the
 * neighbouring period. Each kind has its own template, and the week start (Monday, Sunday or
 * Saturday) decides weekly keys for new notes.
 */
export function PeriodicNotes({
  workspaceId,
  disabled,
  classes,
  mayLeave,
  onOpened,
  onError,
}: Props) {
  const { t, locale } = useNotesText()
  const [kind, setKind] = useState<PeriodicKind>('weekly')
  const [date, setDate] = useState('')
  const [pages, setPages] = useState<Page[]>([])
  const [weekStart, setWeekStart] = useState<WeekStart>('monday')
  const [period, setPeriod] = useState<{ key: string; previous: string; next: string } | null>(null)
  const [editing, setEditing] = useState(false)
  const [template, setTemplate] = useState('')
  const [variables, setVariables] = useState<string[]>([])
  const [working, setWorking] = useState(false)
  const fail = useCallback(
    (e: unknown) => onError(e instanceof Error ? e.message : String(e)),
    [onError],
  )

  // Today's date is read in an effect, never during render, so server and client markup agree.
  useEffect(() => setDate(localDateString(new Date())), [])

  const load = useCallback(async () => {
    if (!workspaceId || !date) return
    const r = await periodicNotes.list(workspaceId, kind, date)
    setPages(r.pages)
    setWeekStart(r.weekStart)
    setPeriod(r.period)
  }, [workspaceId, kind, date])
  useEffect(() => {
    let live = true
    load().catch((e) => live && fail(e))
    return () => {
      live = false
    }
  }, [load, fail])

  async function open(input: { key?: string; date?: string }) {
    if (!workspaceId || !(await mayLeave())) return
    setWorking(true)
    try {
      const now = new Date()
      const p = (n: number) => String(n).padStart(2, '0')
      const r = await periodicNotes.open(workspaceId, {
        kind,
        ...input,
        locale: locale || navigator.language,
        localTime: `${p(now.getHours())}:${p(now.getMinutes())}`,
      })
      await onOpened(r.page.id, r.created ? 'created' : r.restored ? 'restored' : 'opened')
      await load()
    } catch (e) {
      fail(e)
    } finally {
      setWorking(false)
    }
  }
  async function toggleTemplate() {
    if (editing) return setEditing(false)
    try {
      const r = await periodicNotes.template(workspaceId, kind)
      setTemplate(r.template?.markdown ?? '')
      setVariables(r.variables)
      setEditing(true)
    } catch (e) {
      fail(e)
    }
  }
  const off = disabled || working || !workspaceId

  return (
    <section
      aria-label={t('notes.periodic.title')}
      className="my-3 border-t pt-3"
      data-testid="periodic-notes"
    >
      <h2 className="text-sm font-medium">{t('notes.periodic.title')}</h2>
      <div
        className="my-2 flex flex-wrap gap-2"
        role="group"
        aria-label={t('notes.periodic.title')}
      >
        {PERIODIC_KINDS.map((k) => (
          <button
            key={k}
            className={`${classes} ${k === kind ? 'font-semibold underline' : ''}`}
            aria-pressed={k === kind}
            onClick={() => {
              setKind(k)
              setEditing(false)
            }}
          >
            {t(`notes.periodic.kind.${k}`)}
          </button>
        ))}
      </div>
      <div className="my-2 flex flex-wrap items-center gap-2">
        <TemporalInput
          type="date"
          aria-label={t('notes.periodic.date')}
          className={classes}
          value={date}
          disabled={off}
          onChange={(e) => setDate(e.target.value)}
        />
        <bdi className="text-sm" data-testid="period-key">
          {period?.key ?? ''}
        </bdi>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          className={classes}
          disabled={off || !period}
          onClick={() => period && void open({ key: period.previous })}
        >
          {t('notes.periodic.previous')}
        </button>
        <button className={classes} disabled={off || !date} onClick={() => void open({ date })}>
          {t('notes.periodic.open')}
        </button>
        <button
          className={classes}
          disabled={off || !period}
          onClick={() => period && void open({ key: period.next })}
        >
          {t('notes.periodic.next')}
        </button>
      </div>
      {kind === 'weekly' && (
        <label className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          {t('notes.periodic.weekStart')}
          <select
            className={`${classes} min-w-28! shrink-0`}
            value={weekStart}
            disabled={off}
            onChange={(e) =>
              void periodicNotes
                .setWeekStart(workspaceId, e.target.value as WeekStart)
                .then((r) => {
                  setWeekStart(r.weekStart)
                  return load()
                })
                .catch(fail)
            }
          >
            {WEEK_STARTS.map((w) => (
              <option key={w} value={w}>
                {t(`notes.periodic.weekStart.${w}`)}
              </option>
            ))}
          </select>
        </label>
      )}
      {pages.length > 0 && (
        <details className="mt-2">
          <summary className="min-h-11 cursor-pointer py-2 text-sm">
            {t('notes.periodic.recent')}
          </summary>
          {pages.slice(0, 12).map((p) => (
            <button
              key={p.id}
              dir="auto"
              className="block min-h-11 w-full text-start text-sm underline"
              onClick={() => void open({ key: p.title })}
            >
              {p.title}
            </button>
          ))}
        </details>
      )}
      <button
        className="min-h-11 text-sm underline"
        disabled={off}
        onClick={() => void toggleTemplate()}
      >
        {editing ? t('notes.periodic.template.hide') : t('notes.periodic.template.edit')}
      </button>
      {editing && (
        <div className="mt-2">
          <textarea
            dir="auto"
            aria-label={t('notes.templates.body')}
            className={`${classes} min-h-32 w-full font-mono`}
            value={template}
            onChange={(e) => setTemplate(e.target.value)}
          />
          <p dir="ltr" className="text-sm opacity-70">
            {t('notes.templates.variables')}: {variables.map((v) => `{{${v}}}`).join('  ')}
          </p>
          <button
            className={classes}
            disabled={off}
            onClick={() =>
              void periodicNotes
                .saveTemplate(workspaceId, kind, template)
                .then(() => setEditing(false))
                .catch(fail)
            }
          >
            {t('notes.periodic.template.save')}
          </button>
        </div>
      )}
    </section>
  )
}
