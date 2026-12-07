'use client'

/**
 * The moderation log (spec SOC-506). A leader or officer reads every action taken in the group, and
 * anyone reads the rows about their own account with the moderator reduced to a role and a short
 * id. Nothing here edits or removes a row. Logical CSS properties mirror it in Arabic.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface LogRow {
  id: string
  actorId: string
  actorRole: string
  targetKind: string
  targetId: string
  kind: string
  reason: string
  at: number
}

export interface OwnRow {
  id: string
  kind: string
  reason: string
  actorRole: string
  actorRef: string
  at: number
}

export interface LogView {
  canRead: boolean
  log: LogRow[] | null
  mine: OwnRow[]
}

/** One plain line for an API refusal. The server names the rule, the panel words it. */
export function logErrorKey(code: unknown): string {
  if (code === 'not_moderator') return 'l9.modlog.err.notModerator'
  return 'l9.modlog.err.generic'
}

export function LogEntryRow({ row, t }: { row: LogRow; t: Translator }) {
  return (
    <li
      className="flex flex-wrap items-baseline justify-between gap-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-2 backdrop-blur transition-colors duration-200"
      data-testid="log-row"
    >
      <span className="text-sm">{t.t(`l9.modlog.kind.${row.kind}`)}</span>
      <span className="text-xs text-faint">
        {row.actorId} · {row.targetId} ·{' '}
        {formatMoment(new Date(row.at), currentAppLocale(), 'date-time') ?? ''}
      </span>
      <span className="w-full text-xs text-faint">{row.reason}</span>
    </li>
  )
}

export function ModerationLogPanel({
  guildId,
  alias,
  locale,
}: {
  guildId: number | null
  alias: string
  locale?: string
}) {
  const t = useAppTranslator(locale)
  /**
   * The log needs a verified reader. This build has no account flow, so the server refuses both
   * directions (see the route) and the panel offers nothing rather than an alias field.
   */
  const canRead = false
  const [view, setView] = useState<LogView | null>(null)
  const [state, setState] = useState<'loading' | 'error' | 'ok'>('loading')
  const [targetId, setTargetId] = useState('')
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (guildId === null) return
    try {
      const res = await apiGet<LogView>(`/api/social/moderation-log?guildId=${guildId}`)
      setView(res)
      setState('ok')
    } catch {
      setState('error')
    }
  }, [guildId, alias])

  useEffect(() => {
    if (!canRead) return
    setState('loading')
    void load()
  }, [load])

  const readSnapshot = async (e: React.FormEvent) => {
    e.preventDefault()
    if (guildId === null || !targetId.trim()) return
    setBusy(true)
    try {
      await apiSend('/api/social/moderation-log', 'POST', {
        action: 'read_snapshot',
        guildId,
        targetKind: 'message',
        targetId: targetId.trim(),
      })
      setNote(t.t('l9.modlog.snapshotRead'))
      await load()
    } catch (err) {
      setNote(t.t(logErrorKey((err as { detail?: { code?: string } })?.detail?.code)))
    } finally {
      setBusy(false)
    }
  }

  if (guildId === null) return null

  // Other people's moderation records stay hidden until the server can verify who is reading.
  if (!canRead) {
    return (
      <Panel className="space-y-2 rounded-3xl" dir={t.dir}>
        <h2 className="text-base font-semibold">{t.t('l9.modlog.title')}</h2>
        <p role="status" className="text-xs text-faint">
          {t.t('l9.modlog.noAuthority')}
        </p>
      </Panel>
    )
  }

  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir}>
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.modlog.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.modlog.intro')}</p>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      {state === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.modlog.loading')}
        </p>
      ) : state === 'error' || view === null ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.modlog.error')}
        </p>
      ) : (
        <>
          {view.canRead ? (
            <>
              <h3 className="text-sm font-medium">{t.t('l9.modlog.log')}</h3>
              {view.log === null || view.log.length === 0 ? (
                <p className="text-sm text-faint">{t.t('l9.modlog.logEmpty')}</p>
              ) : (
                <ul className="space-y-2">
                  {view.log.map((row) => (
                    <LogEntryRow key={row.id} row={row} t={t} />
                  ))}
                </ul>
              )}
              <form onSubmit={readSnapshot} className="flex flex-wrap items-end gap-2">
                <label className="field-grow space-y-1 text-xs text-faint">
                  {t.t('l9.modlog.snapshotRead')}
                  <input
                    value={targetId}
                    onChange={(e) => setTargetId(e.target.value)}
                    className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                    autoComplete="off"
                  />
                </label>
                <Button type="submit" disabled={busy || !targetId.trim()}>
                  {t.t('l9.modlog.snapshotRead')}
                </Button>
              </form>
            </>
          ) : (
            <p className="text-xs text-faint">{t.t('l9.modlog.notModerator')}</p>
          )}

          <h3 className="text-sm font-medium">{t.t('l9.modlog.mine')}</h3>
          {view.mine.length === 0 ? (
            <p className="text-sm text-faint">{t.t('l9.modlog.mineEmpty')}</p>
          ) : (
            <ul className="space-y-2">
              {view.mine.map((row) => (
                <li
                  key={row.id}
                  className="flex flex-wrap items-baseline justify-between gap-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-2 backdrop-blur"
                >
                  <span className="text-sm">{t.t(`l9.modlog.kind.${row.kind}`)}</span>
                  <span className="text-xs text-faint">
                    {row.actorRole} · {row.actorRef} ·{' '}
                    {formatMoment(new Date(row.at), currentAppLocale(), 'date-time') ?? ''}
                  </span>
                  <span className="w-full text-xs text-faint">{row.reason}</span>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Panel>
  )
}
