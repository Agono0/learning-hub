'use client'

/**
 * Join requests (spec SOC-1605). A leader turns approval on, people ask to join, and a leader or
 * officer approves or declines with an optional reason. The requester sees their own state only.
 * Logical CSS properties mirror it in Arabic, and every state is a real, announced state.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface JoinRequestView {
  id: string
  userId: string
  inviteId: string
  role: 'member' | 'officer'
  state: 'pending' | 'approved' | 'declined' | 'expired'
  requestedAt: number
  decidedAt: number | null
  decidedBy: string | null
  reason: string | null
}

export interface JoinRequestsView {
  pending: JoinRequestView[]
  decided: JoinRequestView[]
  mine: JoinRequestView | null
  approval: boolean
}

/** One plain line for an API refusal. The server names the rule, the panel words it. */
export function requestErrorKey(code: unknown): string {
  if (code === 'already_member') return 'l9.requests.err.alreadyMember'
  if (code === 'already_pending') return 'l9.requests.err.alreadyPending'
  if (code === 'not_allowed') return 'l9.requests.err.notAllowed'
  if (code === 'not_pending') return 'l9.requests.err.notPending'
  if (code === 'not_found') return 'l9.requests.err.notFound'
  return 'l9.requests.err.generic'
}

/** The line the requester reads for their own request. */
export function myRequestLine(request: JoinRequestView, t: Translator): string {
  if (request.state === 'pending') return t.t('l9.requests.mine.pending')
  if (request.state === 'approved') return t.t('l9.requests.mine.approved')
  if (request.state === 'declined') {
    return request.reason
      ? t.t('l9.requests.mine.declinedReason', { reason: request.reason })
      : t.t('l9.requests.mine.declined')
  }
  return t.t('l9.requests.mine.expired')
}

export function JoinRequestRow({
  request,
  canManage,
  reason,
  onReason,
  onDecide,
  t,
}: {
  request: JoinRequestView
  canManage: boolean
  reason: string
  onReason: (value: string) => void
  onDecide: (id: string, decision: 'approved' | 'declined') => void
  t: Translator
}) {
  return (
    <li
      className="space-y-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-3 backdrop-blur transition-colors duration-200"
      data-testid="join-request"
    >
      <p className="truncate text-sm font-medium">{request.userId}</p>
      <p className="text-xs text-faint">{request.inviteId}</p>
      {canManage ? (
        <div className="flex flex-wrap items-end gap-2">
          <label className="field-grow space-y-1 text-xs text-faint">
            {t.t('l9.requests.reasonLabel')}
            <input
              value={reason}
              onChange={(e) => onReason(e.target.value)}
              className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
            />
          </label>
          <Button type="button" onClick={() => onDecide(request.id, 'approved')}>
            {t.t('l9.requests.approve')}
          </Button>
          <Button type="button" variant="ghost" onClick={() => onDecide(request.id, 'declined')}>
            {t.t('l9.requests.decline')}
          </Button>
        </div>
      ) : null}
    </li>
  )
}

export function GuildJoinRequestsPanel({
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
  const [view, setView] = useState<JoinRequestsView | null>(null)
  const [state, setState] = useState<'loading' | 'error' | 'ok'>('loading')
  const [reasons, setReasons] = useState<Record<string, string>>({})
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (guildId === null) return
    try {
      const res = await apiGet<JoinRequestsView>(`/api/social/guild-requests?guildId=${guildId}`)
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
    setNote(t.t(requestErrorKey((e as { detail?: { code?: string } })?.detail?.code)))

  const toggleApproval = async () => {
    if (guildId === null || view === null) return
    setBusy(true)
    try {
      await apiSend('/api/social/guild-requests', 'POST', {
        action: 'approval',
        guildId,
        approval: !view.approval,
      })
      await load()
    } catch (err) {
      fail(err)
    } finally {
      setBusy(false)
    }
  }

  const ask = async () => {
    if (guildId === null) return
    setBusy(true)
    try {
      await apiSend('/api/social/guild-requests', 'POST', { action: 'request', guildId })
      setNote(t.t('l9.requests.asked'))
      await load()
    } catch (err) {
      fail(err)
    } finally {
      setBusy(false)
    }
  }

  const decide = async (id: string, decision: 'approved' | 'declined') => {
    setBusy(true)
    try {
      await apiSend('/api/social/guild-requests', 'POST', {
        action: 'decide',
        requestId: id,
        decision,
        reason: reasons[id]?.trim() || null,
      })
      setNote(null)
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
        <h2 className="text-base font-semibold">{t.t('l9.requests.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.requests.intro')}</p>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      {state === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.requests.loading')}
        </p>
      ) : state === 'error' || view === null ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.requests.error')}
        </p>
      ) : (
        <>
          {canManage ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-3 backdrop-blur">
              <div className="min-w-0 space-y-1">
                <p className="text-sm">{t.t('l9.requests.approval')}</p>
                <p className="text-xs text-faint">{t.t('l9.requests.approvalHint')}</p>
              </div>
              <Button
                type="button"
                variant={view.approval ? 'secondary' : 'primary'}
                disabled={busy}
                aria-pressed={view.approval}
                onClick={() => void toggleApproval()}
              >
                {view.approval ? t.t('l9.requests.approvalOn') : t.t('l9.requests.approvalOff')}
              </Button>
            </div>
          ) : null}
          {view.mine ? (
            <p className="text-sm text-faint">{myRequestLine(view.mine, t)}</p>
          ) : view.approval && !canManage ? (
            <Button type="button" disabled={busy} onClick={() => void ask()}>
              {t.t('l9.requests.ask')}
            </Button>
          ) : null}
          {canManage ? (
            <>
              <h3 className="text-sm font-medium">{t.t('l9.requests.queue')}</h3>
              {view.pending.length === 0 ? (
                <p className="text-sm text-faint">{t.t('l9.requests.queueEmpty')}</p>
              ) : (
                <ul className="space-y-2">
                  {view.pending.map((r) => (
                    <JoinRequestRow
                      key={r.id}
                      request={r}
                      canManage={canManage}
                      reason={reasons[r.id] ?? ''}
                      onReason={(value) => setReasons((prev) => ({ ...prev, [r.id]: value }))}
                      onDecide={(id, decision) => void decide(id, decision)}
                      t={t}
                    />
                  ))}
                </ul>
              )}
              <h3 className="text-sm font-medium">{t.t('l9.requests.decided')}</h3>
              {view.decided.length === 0 ? (
                <p className="text-sm text-faint">{t.t('l9.requests.decidedEmpty')}</p>
              ) : (
                <ul className="space-y-2">
                  {view.decided.map((r) => (
                    <li
                      key={r.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-2 text-sm backdrop-blur"
                      data-testid="join-request-decided"
                    >
                      <span className="truncate">{r.userId}</span>
                      <span className="text-xs text-faint">
                        {myRequestLine(r, t)}
                        {r.decidedBy ? ` · ${t.t('l9.requests.by', { who: r.decidedBy })}` : ''}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </>
          ) : null}
        </>
      )}
    </Panel>
  )
}
