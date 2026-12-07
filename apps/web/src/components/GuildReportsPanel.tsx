'use client'

/**
 * Reports of group content (spec SOC-501 to 503). Anyone in a group can report a message, and a
 * leader or officer works the queue: severe reasons first, actioned needs a short reason, and
 * nobody is told who reported. Logical CSS properties mirror it in Arabic.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { REPORT_REASONS } from '@learning-hub/core/groups'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface QueueReportView {
  id: string
  itemKey: string
  reason: string
  snapshot: string
  createdAt: number
}

export interface ReportsView {
  queue: QueueReportView[] | null
  mine: { id: string; resolution: string | null } | null
}

/** One plain line for an API refusal. The server names the rule, the panel words it. */
export function reportErrorKey(code: unknown): string {
  if (code === 'already_reported') return 'l9.reports.already'
  if (code === 'reason_required') return 'l9.reports.reasonRequired'
  if (code === 'forbidden') return 'l9.reports.notStaff'
  return 'l9.reports.err.generic'
}

export function QueueRow({
  report,
  t,
  note,
  busy,
  onNote,
  onResolve,
}: {
  report: QueueReportView
  t: Translator
  note: string
  busy: boolean
  onNote: (value: string) => void
  onResolve: (id: string, resolution: 'actioned' | 'no_action' | 'duplicate') => void
}) {
  return (
    <li
      className="space-y-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-3 backdrop-blur transition-colors duration-200"
      data-testid="report-row"
    >
      <p className="text-sm font-medium">{t.t(`l9.reports.reason.${report.reason}`)}</p>
      <p className="truncate text-xs text-faint">{report.itemKey}</p>
      <p className="text-sm text-faint">{report.snapshot}</p>
      <label className="block space-y-1 text-xs text-faint">
        {t.t('l9.reports.note')}
        <input
          value={note}
          onChange={(e) => onNote(e.target.value)}
          className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
        />
      </label>
      <div className="flex flex-wrap gap-2">
        <Button type="button" disabled={busy} onClick={() => onResolve(report.id, 'actioned')}>
          {t.t('l9.reports.actioned')}
        </Button>
        <Button
          type="button"
          variant="secondary"
          disabled={busy}
          onClick={() => onResolve(report.id, 'no_action')}
        >
          {t.t('l9.reports.noAction')}
        </Button>
        <Button
          type="button"
          variant="ghost"
          disabled={busy}
          onClick={() => onResolve(report.id, 'duplicate')}
        >
          {t.t('l9.reports.duplicate')}
        </Button>
      </div>
    </li>
  )
}

export function GuildReportsPanel({
  guildId,
  alias,
  canModerate,
  locale,
}: {
  guildId: number | null
  alias: string
  canModerate: boolean
  locale?: string
}) {
  const t = useAppTranslator(locale)
  const [view, setView] = useState<ReportsView | null>(null)
  const [state, setState] = useState<'loading' | 'error' | 'ok'>('loading')
  const [itemKey, setItemKey] = useState('')
  const [reason, setReason] = useState<string>('spam')
  const [text, setText] = useState('')
  const [notes, setNotes] = useState<Record<string, string>>({})
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (guildId === null) return
    try {
      const res = await apiGet<ReportsView>(`/api/social/guild-reports?guildId=${guildId}`)
      setView(res)
      setState('ok')
    } catch {
      setState('error')
    }
  }, [guildId, alias])

  useEffect(() => {
    setState('loading')
    void load()
  }, [load])

  const fail = (e: unknown) =>
    setNote(t.t(reportErrorKey((e as { detail?: { code?: string } })?.detail?.code)))

  const file = async (e: React.FormEvent) => {
    e.preventDefault()
    if (guildId === null || !itemKey.trim()) return
    setBusy(true)
    try {
      await apiSend('/api/social/guild-reports', 'POST', {
        action: 'file',
        guildId,
        itemKey: itemKey.trim(),
        reason,
        currentText: text,
      })
      setNote(t.t('l9.reports.sent'))
      await load()
    } catch (err) {
      fail(err)
    } finally {
      setBusy(false)
    }
  }

  const resolve = async (id: string, resolution: 'actioned' | 'no_action' | 'duplicate') => {
    setBusy(true)
    try {
      await apiSend('/api/social/guild-reports', 'POST', {
        action: 'resolve',
        reportId: id,
        resolution,
        note: notes[id] ?? '',
      })
      setNote(t.t('l9.reports.done'))
      await load()
    } catch (err) {
      fail(err)
    } finally {
      setBusy(false)
    }
  }

  if (guildId === null) return null
  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir}>
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.reports.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.reports.intro')}</p>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      {state === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.reports.loading')}
        </p>
      ) : state === 'error' || view === null ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.reports.error')}
        </p>
      ) : (
        <>
          <form onSubmit={file} className="flex flex-wrap items-end gap-2">
            <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
              {t.t('l9.reports.itemKey')}
              <input
                value={itemKey}
                onChange={(e) => setItemKey(e.target.value)}
                className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                autoComplete="off"
              />
            </label>
            <label className="space-y-1 text-xs text-faint">
              {t.t('l9.reports.reason')}
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
              >
                {REPORT_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {t.t(`l9.reports.reason.${r}`)}
                  </option>
                ))}
              </select>
            </label>
            <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
              {t.t('l9.reports.text')}
              <input
                value={text}
                onChange={(e) => setText(e.target.value)}
                className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                autoComplete="off"
              />
            </label>
            <Button type="submit" disabled={busy || !itemKey.trim()}>
              {t.t('l9.reports.send')}
            </Button>
          </form>
          {view.mine ? (
            <p className="text-xs text-faint">
              {view.mine.resolution ? t.t('l9.reports.done') : t.t('l9.reports.sent')}
            </p>
          ) : null}
          {canModerate ? (
            <>
              <h3 className="text-sm font-medium">{t.t('l9.reports.queue')}</h3>
              {view.queue === null || view.queue.length === 0 ? (
                <p className="text-sm text-faint">{t.t('l9.reports.queueEmpty')}</p>
              ) : (
                <ul className="space-y-2">
                  {view.queue.map((r) => (
                    <QueueRow
                      key={r.id}
                      report={r}
                      t={t}
                      note={notes[r.id] ?? ''}
                      busy={busy}
                      onNote={(value) => setNotes((prev) => ({ ...prev, [r.id]: value }))}
                      onResolve={(id, resolution) => void resolve(id, resolution)}
                    />
                  ))}
                </ul>
              )}
            </>
          ) : (
            <p className="text-xs text-faint">{t.t('l9.reports.notStaff')}</p>
          )}
        </>
      )}
    </Panel>
  )
}
