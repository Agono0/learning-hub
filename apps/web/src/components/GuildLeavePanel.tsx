'use client'

/**
 * A leader handing the group over or closing it (spec SOC-1805). The panel shows who the group can
 * go to, states the confirmation before anything closes, and shows the closure notice once it
 * happened. Closing is never a quiet action: the confirmation names the members and the 30 day
 * window. Logical CSS properties mirror the panel in Arabic.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface LeavingState {
  closed: boolean
  candidates: string[]
  confirmation: string
  canPost: boolean
  historyReadable: boolean
}

export interface ClosureView {
  closedAt: number
  noticeSentAt: number | null
  memberCount: number
}

/** One plain line for a refusal. The server names the rule, the panel words it. */
export function leavingErrorKey(code: unknown): string {
  if (code === 'leaderless') return 'l9.leaving.err.leaderless'
  if (code === 'no_successor') return 'l9.leaving.err.successor'
  if (code === 'confirm_required') return 'l9.leaving.err.confirm'
  if (code === 'not_leader') return 'l9.leaving.err.notLeader'
  if (code === 'already_closed') return 'l9.leaving.err.closed'
  return 'l9.leaving.err.generic'
}

export function ClosureNotice({ closure, t }: { closure: ClosureView; t: Translator }) {
  return (
    <p className="text-sm" role="status" data-testid="closure-notice">
      {t.t('l9.leaving.closedNotice', { n: closure.memberCount })}
    </p>
  )
}

export function GuildLeavePanel({
  guildId,
  canModerate,
  locale,
}: {
  guildId: number | null
  /** Not sent: the server derives the handle from the session. Kept so callers need no change. */
  alias?: string
  canModerate: boolean
  locale?: string
}) {
  const t = useAppTranslator(locale)
  const [state, setState] = useState<LeavingState | null>(null)
  const [closure, setClosure] = useState<ClosureView | null>(null)
  const [successor, setSuccessor] = useState('')
  const [confirmed, setConfirmed] = useState(false)
  const [load, setLoad] = useState<'loading' | 'error' | 'ok'>('loading')
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const refresh = useCallback(async () => {
    if (guildId === null) return
    try {
      const res = await apiGet<{ state: LeavingState | null; closure: ClosureView | null }>(
        `/api/social/guild-leaving?guildId=${guildId}`,
      )
      setState(res.state)
      setClosure(res.closure)
      setSuccessor(res.state?.candidates[0] ?? '')
      setLoad('ok')
    } catch {
      setLoad('error')
    }
  }, [guildId])

  useEffect(() => {
    setLoad('loading')
    void refresh()
  }, [refresh])

  const post = async (payload: Record<string, unknown>, done: string) => {
    setBusy(true)
    try {
      const res = await apiSend<{ notice: string | null }>('/api/social/guild-leaving', 'POST', {
        ...payload,
        guildId,
      })
      setNote(res.notice ?? t.t(done))
      await refresh()
    } catch (err) {
      setNote(t.t(leavingErrorKey((err as { detail?: { code?: string } })?.detail?.code)))
    } finally {
      setBusy(false)
    }
  }

  if (guildId === null || !canModerate) return null
  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir}>
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.leaving.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.leaving.intro')}</p>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      {load === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.leaving.loading')}
        </p>
      ) : load === 'error' || state === null ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.leaving.error')}
        </p>
      ) : state.closed && closure ? (
        <ClosureNotice closure={closure} t={t} />
      ) : (
        <>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              void post({ action: 'leave', successor }, 'l9.leaving.handed')
            }}
            className="flex flex-wrap items-end gap-2"
          >
            <label className="field-grow space-y-1 text-xs text-faint">
              {t.t('l9.leaving.successor')}
              <select
                value={successor}
                onChange={(e) => setSuccessor(e.target.value)}
                className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
              >
                {state.candidates.length === 0 ? (
                  <option value="">{t.t('l9.leaving.nobody')}</option>
                ) : (
                  state.candidates.map((candidate) => (
                    <option key={candidate} value={candidate}>
                      {candidate}
                    </option>
                  ))
                )}
              </select>
            </label>
            <Button type="submit" disabled={busy || !successor}>
              {t.t('l9.leaving.handOver')}
            </Button>
          </form>

          <div className="space-y-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-3 backdrop-blur">
            <p className="text-sm font-medium">{t.t('l9.leaving.closeTitle')}</p>
            <p className="text-xs text-faint">{state.confirmation}</p>
            <label className="flex items-center gap-2 text-sm py-0.5 [@media(pointer:coarse)]:min-h-11">
              <input
                type="checkbox"
                checked={confirmed}
                onChange={(e) => setConfirmed(e.target.checked)}
              />
              {t.t('l9.leaving.confirm')}
            </label>
            <Button
              type="button"
              variant="secondary"
              disabled={busy || !confirmed}
              onClick={() => void post({ action: 'close', confirmed }, 'l9.leaving.closed')}
            >
              {t.t('l9.leaving.close')}
            </Button>
          </div>
        </>
      )}
    </Panel>
  )
}
