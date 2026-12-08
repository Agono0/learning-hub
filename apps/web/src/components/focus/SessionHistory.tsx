'use client'

/**
 * Focus session history (spec 08 file 42, AMB-4001, 4002, 4004, 4005):
 * a plain list, newest first, 30 per page, with the week's focused time
 * and the number of sessions it covers. No streak, badge, score or
 * comparison. Rows can be filtered by scene (the filter lives in
 * component state only, so it is not kept between visits). Sessions
 * can be deleted one at a time or by date range with a confirmation
 * that names the count and says deletion is permanent. Nothing here
 * edits a record. Export is a text table made on this device.
 *
 * The journal study log keeps its own manual-entry and rating edits
 * (AMB-900); this view is the read-only record.
 */

import { useConfirm } from '@/components/ui/use-confirm'
import { useCallback, useEffect, useMemo, useState } from 'react'
import { dayKey } from '@learning-hub/core/streaks'
import { exportHistoryTable, sceneOptions } from '@learning-hub/core/focus/session-history'
import { formatNumber } from '@learning-hub/core/i18n/format-options'
import { type FocusSessionRecord } from '@learning-hub/core/focus/session-record'
import { endedEarly, historyPage, weeklyTotal } from '@learning-hub/core/focus/session-history'
import { apiGet, apiSend } from '@/lib/transport'
import { reportWriteFailure, writeFailureText } from '@/lib/write-failure'
import { useAppTranslator } from '@/lib/use-app-translator'
import './focus-lane-catalogs'
import { currentNumerals } from '@/lib/format'
import { TemporalInput } from '@/components/ui/temporal-input'

type Row = FocusSessionRecord & { deletedAt?: string | null }

/** Minutes for display only: seconds are never rounded up in the data. */
function minutesOf(seconds: number): number {
  return Math.max(0, Math.round(seconds / 60))
}

export function SessionHistory({ locale }: { locale: string }) {
  const { t } = useAppTranslator(locale)
  const { ask, confirmDialog } = useConfirm()
  const [rows, setRows] = useState<Row[]>([])
  const [today, setToday] = useState<string | null>(null)
  const [page, setPage] = useState(1)
  const [scene, setScene] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [message, setMessage] = useState<string | null>(null)

  const load = useCallback(async () => {
    const offset = new Date().getTimezoneOffset()
    // Local date is computed after mount so server and client markup match.
    setToday(dayKey(new Date(), offset))
    const res = await apiGet<{ sessions?: Row[] }>(
      `/api/sessions?limit=500&tzOffset=${offset}`,
    ).catch(() => ({ sessions: [] as Row[] }))
    setRows((res.sessions ?? []).filter((r) => !r.deletedAt))
  }, [])

  useEffect(() => {
    void load()
  }, [load])

  const week = useMemo(() => (today ? weeklyTotal(rows, today) : null), [rows, today])
  const view = useMemo(() => historyPage(rows, { page, scene: scene || null }), [rows, page, scene])
  const scenes = useMemo(() => sceneOptions(rows), [rows])
  const n = (v: number) => formatNumber(v, locale, undefined, currentNumerals())

  const removeOne = async (id: string) => {
    // One confirmation, and it says deletion is permanent (AMB-4002 rules 1-2).
    if (
      !(await ask({
        title: t('focus.history.confirmOne'),
        confirmLabel: t('focus.history.delete'),
        cancelLabel: t('focus.confirm.cancel'),
        destructive: true,
      }))
    )
      return
    try {
      await apiSend(`/api/sessions/${id}`, 'DELETE')
    } catch (err) {
      // A delete that did not land leaves the session in the list; say so.
      reportWriteFailure(err, 'failure.what.sessionDelete')
      return
    }
    await load()
  }

  const removeRange = async () => {
    setMessage(null)
    if (!from || !to || from > to) return
    // The count comes from the range endpoint (a dry run), not the visible page.
    let counted: { count?: number } | null = null
    try {
      counted = await apiSend<{ count?: number }>(`/api/sessions?from=${from}&to=${to}`, 'DELETE')
    } catch (err) {
      // A failed delete is not an empty range: saying "nothing there" would be wrong.
      reportWriteFailure(err, 'failure.what.rangeDelete')
      return
    }
    const count = counted?.count ?? 0
    if (count === 0) {
      setMessage(t('focus.history.rangeNone'))
      return
    }
    if (
      !(await ask({
        title: t('focus.history.confirmRange', { count }),
        confirmLabel: t('focus.history.deleteRange'),
        cancelLabel: t('focus.confirm.cancel'),
        destructive: true,
      }))
    )
      return
    try {
      await apiSend(`/api/sessions?from=${from}&to=${to}&count=${count}`, 'DELETE')
    } catch (err) {
      setMessage(writeFailureText(err, 'failure.what.change'))
    }
    await load()
  }

  const exportText = () => {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
    const text = exportHistoryTable(rows, zone)
    const url = URL.createObjectURL(new Blob([text], { type: 'text/plain;charset=utf-8' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'focus-sessions.txt'
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <section className="mt-4 w-full max-w-xl text-sm" aria-label={t('focus.history.title')}>
      <h3 className="font-medium">{t('focus.history.title')}</h3>
      <p className="mt-1 text-xs text-tertiary">{t('focus.history.statement')}</p>
      {week && (
        <p className="mt-2" role="status">
          {week.sessions === 0
            ? t('focus.history.weekEmpty')
            : t('focus.history.week', {
                minutes: minutesOf(week.focusedSeconds),
                count: week.sessions,
              })}
        </p>
      )}
      {scenes.length > 0 && (
        <label className="mt-2 flex items-center gap-2 text-xs">
          {t('focus.history.scene')}
          <select
            value={scene}
            onChange={(e) => {
              setScene(e.target.value)
              setPage(1)
            }}
            className="rounded-lg border border-neutral-300 bg-transparent px-2 py-1 dark:border-neutral-700"
          >
            <option value="">{t('focus.history.allScenes')}</option>
            {scenes.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </select>
        </label>
      )}
      {view.total === 0 ? (
        <p className="mt-2 text-xs text-tertiary">{t('focus.history.empty')}</p>
      ) : (
        <ul className="mt-2 flex flex-col gap-1">
          {view.rows.map((r) => (
            <li
              key={r.id}
              className="flex items-center justify-between gap-2 rounded-lg border border-neutral-200 px-2 py-1.5 dark:border-neutral-800"
            >
              <span>
                {r.localDate} · {t('focus.history.minutes', { n: minutesOf(r.focusedSeconds) })}
                {r.sceneName ? ` · ${r.sceneName}` : ''}
                {endedEarly(r.focusedSeconds, r.plannedMinutes)
                  ? ` · ${t('focus.history.endedEarly')}`
                  : ''}
              </span>
              <button type="button" onClick={() => void removeOne(r.id)} className="text-xs">
                {t('focus.history.delete')}
              </button>
            </li>
          ))}
        </ul>
      )}
      {view.pageCount > 1 && (
        <div className="mt-2 flex items-center justify-between text-xs">
          <button type="button" disabled={view.page <= 1} onClick={() => setPage(view.page - 1)}>
            {t('focus.history.prev')}
          </button>
          <span>{t('focus.history.page', { page: n(view.page), pages: n(view.pageCount) })}</span>
          <button
            type="button"
            disabled={view.page >= view.pageCount}
            onClick={() => setPage(view.page + 1)}
          >
            {t('focus.history.next')}
          </button>
        </div>
      )}
      <div className="mt-3 flex flex-wrap items-end gap-2 text-xs">
        <label className="flex flex-col">
          {t('focus.history.from')}
          <TemporalInput
            type="date"
            value={from}
            onChange={(e) => setFrom(e.target.value)}
            className="rounded-lg border border-neutral-300 bg-transparent px-2 py-1 dark:border-neutral-700"
          />
        </label>
        <label className="flex flex-col">
          {t('focus.history.to')}
          <TemporalInput
            type="date"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="rounded-lg border border-neutral-300 bg-transparent px-2 py-1 dark:border-neutral-700"
          />
        </label>
        <button
          type="button"
          onClick={() => void removeRange()}
          disabled={!from || !to || from > to}
          className="rounded-lg border border-neutral-300 px-3 py-1 disabled:opacity-50 dark:border-neutral-700"
        >
          {t('focus.history.deleteRange')}
        </button>
        <button
          type="button"
          onClick={exportText}
          disabled={rows.length === 0}
          className="rounded-lg border border-neutral-300 px-3 py-1 disabled:opacity-50 dark:border-neutral-700"
        >
          {t('focus.history.export')}
        </button>
      </div>
      {message && (
        <p className="mt-2 text-xs" role="alert">
          {message}
        </p>
      )}
      <p className="mt-2 text-xs text-tertiary">{t('focus.history.retention')}</p>
      {confirmDialog}
    </section>
  )
}
