'use client'

/**
 * A guild's member limit and waiting list (spec SOC-1607). The line is shown in order, a place
 * that frees up is offered to the next person, and a leader sets the limit. Logical CSS properties
 * mirror it in Arabic, and every state is a real, announced state.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface WaitlistRowView {
  alias: string
  joinedAt: number
  offeredAt: number | null
  position: number
}

export interface WaitlistView {
  rows: WaitlistRowView[]
  memberCount: number
  limit: number | null
  mine: { position: number; offered: boolean } | null
}

/** One plain line for an API refusal. The server names the rule, the panel words it. */
export function waitlistErrorKey(code: unknown): string {
  if (code === 'needs_request') return 'l9.waitlist.err.needsRequest'
  if (code === 'full') return 'l9.waitlist.err.full'
  if (code === 'not_offered') return 'l9.waitlist.err.notOffered'
  if (code === 'forbidden') return 'l9.waitlist.err.forbidden'
  if (code === 'bad_limit') return 'l9.waitlist.err.badLimit'
  return 'l9.waitlist.err.generic'
}

export function WaitlistRow({ row, t }: { row: WaitlistRowView; t: Translator }) {
  return (
    <li
      className="flex items-center justify-between gap-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-2 text-sm backdrop-blur transition-colors duration-200"
      data-testid="waitlist-row"
    >
      <span className="truncate">
        {row.position + 1}. {row.alias}
      </span>
      {row.offeredAt !== null ? (
        <span className="text-xs text-faint">{t.t('l9.waitlist.offeredMark')}</span>
      ) : null}
    </li>
  )
}

export function GuildWaitlistPanel({
  guildId,
  alias,
  canManage,
  locale,
}: {
  guildId: number | null
  alias: string
  canManage: boolean
  locale?: string
}) {
  const t = useAppTranslator(locale)
  const [view, setView] = useState<WaitlistView | null>(null)
  const [state, setState] = useState<'loading' | 'error' | 'ok'>('loading')
  const [limit, setLimit] = useState('')
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (guildId === null) return
    try {
      const res = await apiGet<WaitlistView>(`/api/social/guild-waitlist?guildId=${guildId}`)
      setView(res)
      setLimit(res.limit === null ? '' : String(res.limit))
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
    setNote(t.t(waitlistErrorKey((e as { detail?: { code?: string } })?.detail?.code)))

  const saveLimit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (guildId === null) return
    const trimmed = limit.trim()
    const value = trimmed === '' ? null : Number(trimmed)
    setBusy(true)
    try {
      const res = await apiSend<{ admitted: string[] }>('/api/social/guild-waitlist', 'POST', {
        action: 'limit',
        guildId,
        limit: value,
      })
      setNote(
        res.admitted.length > 0
          ? t.t('l9.waitlist.admitted', { count: res.admitted.length })
          : t.t('l9.waitlist.saved'),
      )
      await load()
    } catch (err) {
      fail(err)
    } finally {
      setBusy(false)
    }
  }

  const take = async () => {
    if (guildId === null) return
    setBusy(true)
    try {
      await apiSend('/api/social/guild-waitlist', 'POST', { action: 'accept', guildId })
      setNote(t.t('l9.waitlist.joined'))
      await load()
    } catch (err) {
      fail(err)
    } finally {
      setBusy(false)
    }
  }

  const leave = async () => {
    if (guildId === null) return
    setBusy(true)
    try {
      await apiSend('/api/social/guild-waitlist', 'POST', { action: 'leave', guildId })
      setNote(t.t('l9.waitlist.left'))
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
        <h2 className="text-base font-semibold">{t.t('l9.waitlist.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.waitlist.intro')}</p>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      {state === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.waitlist.loading')}
        </p>
      ) : state === 'error' || view === null ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.waitlist.error')}
        </p>
      ) : (
        <>
          <p className="text-sm">
            {view.limit === null
              ? t.t('l9.waitlist.noLimit', { count: view.memberCount })
              : t.t('l9.waitlist.count', { count: view.memberCount, limit: view.limit })}
          </p>
          {view.mine === null ? null : (
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-sm text-faint">
                {view.mine.offered
                  ? t.t('l9.waitlist.youOffered')
                  : t.t('l9.waitlist.you', { position: view.mine.position + 1 })}
              </p>
              {view.mine.offered ? (
                <Button type="button" disabled={busy} onClick={() => void take()}>
                  {t.t('l9.waitlist.take')}
                </Button>
              ) : null}
              <Button type="button" variant="ghost" disabled={busy} onClick={() => void leave()}>
                {t.t('l9.waitlist.leave')}
              </Button>
            </div>
          )}
          {view.rows.length === 0 ? (
            <p className="text-sm text-faint">{t.t('l9.waitlist.empty')}</p>
          ) : (
            <ul className="space-y-2">
              {view.rows.map((r) => (
                <WaitlistRow key={r.alias} row={r} t={t} />
              ))}
            </ul>
          )}
          {canManage ? (
            <form onSubmit={saveLimit} className="flex flex-wrap items-end gap-2">
              <label className="space-y-1 text-xs text-faint">
                {t.t('l9.waitlist.limit')}
                <input
                  value={limit}
                  onChange={(e) => setLimit(e.target.value)}
                  inputMode="numeric"
                  placeholder={t.t('l9.waitlist.limitHint')}
                  className="w-28 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                />
              </label>
              <Button type="submit" variant="secondary" disabled={busy}>
                {t.t('l9.waitlist.saveLimit')}
              </Button>
            </form>
          ) : null}
        </>
      )}
    </Panel>
  )
}
