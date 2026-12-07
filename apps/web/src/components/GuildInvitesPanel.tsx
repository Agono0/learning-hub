'use client'

/**
 * Guild invites (SOC-1601 to 1607). Two small flows in one calm panel: type a code to join, and,
 * for a leader or officer, make and revoke invites. The code is shown once at creation and the
 * list never holds one. Layout uses logical properties so it mirrors in Arabic, and every state
 * (loading, empty, error, done) is a real, announced state.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Button, Panel, TextField } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface InviteRow {
  id: string
  expiresAt: number
  usedCount: number
  maxUses: number
  role: 'member' | 'officer'
  state: 'active' | 'expired' | 'used_up' | 'revoked'
}

export type JoinOutcome =
  | { result: 'joined'; guildId: number }
  | { result: 'pending' | 'already_pending' | 'already_member' }
  | { result: 'waiting'; position: number }

const JOIN_KEY: Record<string, string> = {
  joined: 'l9.invites.join.joined',
  pending: 'l9.invites.join.pending',
  already_pending: 'l9.invites.join.alreadyPending',
  already_member: 'l9.invites.join.alreadyMember',
  waiting: 'l9.invites.join.waiting',
}

/** The line shown after a join attempt. A bad code is one message for every cause. */
export function joinMessage(t: Translator, outcome: JoinOutcome | 'not_found'): string {
  if (outcome === 'not_found') return t.t('l9.invites.join.notFound')
  return t.t(JOIN_KEY[outcome.result] ?? 'l9.invites.join.notFound')
}

/** Upper cases and drops spaces and dashes, so a pasted code with a gap still works. */
export function tidyCode(input: string): string {
  return input.replace(/[\s-]+/g, '').toUpperCase()
}

export const LIFETIMES: { hours: number; key: string }[] = [
  { hours: 1, key: 'l9.invites.hours.one' },
  { hours: 24, key: 'l9.invites.hours.day' },
  { hours: 168, key: 'l9.invites.hours.week' },
]

export function InviteListItem({
  row,
  t,
  onRevoke,
}: {
  row: InviteRow
  t: Translator
  onRevoke?: (id: string) => void
}) {
  const left = Math.max(0, row.maxUses - row.usedCount)
  return (
    <li
      className="flex items-center justify-between gap-3 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 px-4 py-3 backdrop-blur transition-colors duration-200 dark:bg-white/5"
      data-testid="invite-row"
    >
      <div className="min-w-0 space-y-0.5">
        <p className="text-sm font-medium">{t.t(`l9.invites.state.${row.state}`)}</p>
        <p className="text-xs text-faint">
          {t.t('l9.invites.row.usesLeft', { left, max: row.maxUses ?? 0 })}
        </p>
      </div>
      {row.state === 'active' && onRevoke ? (
        <Button type="button" variant="ghost" onClick={() => onRevoke(row.id)}>
          {t.t('l9.invites.manage.revoke')}
        </Button>
      ) : null}
    </li>
  )
}

export function JoinByCodeForm({ alias, t }: { alias: string; t: Translator }) {
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const submit = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault()
      if (busy || tidyCode(code).length === 0) return
      setBusy(true)
      setMessage(null)
      try {
        const res = await apiSend<JoinOutcome & { ok: boolean }>(
          '/api/social/guild-invites',
          'POST',
          {
            action: 'join',
            code: tidyCode(code),
          },
        )
        setMessage(joinMessage(t, res))
        setCode('')
      } catch {
        // The API answers every bad code with the same 404.
        setMessage(joinMessage(t, 'not_found'))
      } finally {
        setBusy(false)
      }
    },
    [alias, busy, code, t],
  )

  return (
    <form onSubmit={submit} className="space-y-3" aria-labelledby="join-code-heading">
      <h3 id="join-code-heading" className="text-sm font-semibold">
        {t.t('l9.invites.join.title')}
      </h3>
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <TextField
            label={t.t('l9.invites.join.label')}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            autoComplete="off"
            spellCheck={false}
            dir="ltr"
            maxLength={16}
          />
        </div>
        <Button type="submit" disabled={busy || tidyCode(code).length === 0}>
          {busy ? t.t('l9.invites.join.joining') : t.t('l9.invites.join.submit')}
        </Button>
      </div>
      <p
        role="status"
        aria-live="polite"
        className="min-h-5 text-sm text-faint transition-opacity duration-300"
      >
        {message}
      </p>
    </form>
  )
}

export function ManageInvites({
  guildId,
  alias,
  t,
}: {
  guildId: number
  alias: string
  t: Translator
}) {
  const [rows, setRows] = useState<InviteRow[] | null>(null)
  const [error, setError] = useState<'load' | 'denied' | null>(null)
  const [hours, setHours] = useState(24)
  const [busy, setBusy] = useState(false)
  const [freshCode, setFreshCode] = useState<string | null>(null)

  const load = useCallback(async () => {
    try {
      const res = await apiGet<{ ok: boolean; invites: InviteRow[] }>(
        `/api/social/guild-invites?guildId=${guildId}`,
      )
      setRows(res.invites)
      setError(null)
    } catch (e) {
      setError(/not allowed|403/i.test(String(e)) ? 'denied' : 'load')
    }
  }, [guildId, alias])

  useEffect(() => {
    void load()
  }, [load])

  const create = async () => {
    setBusy(true)
    try {
      const res = await apiSend<{ code: string }>('/api/social/guild-invites', 'POST', {
        action: 'create',
        guildId,
        lifetimeHours: hours,
      })
      setFreshCode(res.code)
      await load()
    } catch {
      setError('load')
    } finally {
      setBusy(false)
    }
  }

  const revoke = async (inviteId: string) => {
    await apiSend('/api/social/guild-invites', 'POST', { action: 'revoke', inviteId })
    await load()
  }

  return (
    <section className="space-y-3" aria-labelledby="manage-invites-heading">
      <h3 id="manage-invites-heading" className="text-sm font-semibold">
        {t.t('l9.invites.manage.title')}
      </h3>
      <div className="flex flex-wrap items-center gap-2">
        <label className="text-xs text-faint" htmlFor="invite-lifetime">
          {t.t('l9.invites.manage.lifetime')}
        </label>
        <select
          id="invite-lifetime"
          value={hours}
          onChange={(e) => setHours(Number(e.target.value))}
          className="rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-1.5 text-sm backdrop-blur"
        >
          {LIFETIMES.map((l) => (
            <option key={l.hours} value={l.hours}>
              {t.t(l.key)}
            </option>
          ))}
        </select>
        <Button type="button" onClick={create} disabled={busy}>
          {busy ? t.t('l9.invites.manage.creating') : t.t('l9.invites.manage.create')}
        </Button>
      </div>
      {freshCode ? (
        <div
          role="status"
          className="rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/10 px-4 py-3 backdrop-blur"
        >
          <p className="text-xs text-faint">{t.t('l9.invites.manage.codeOnce')}</p>
          <p
            className="mt-1 select-all font-mono text-lg tracking-widest"
            dir="ltr"
            data-testid="fresh-code"
          >
            {freshCode}
          </p>
        </div>
      ) : null}
      {error === 'denied' ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.invites.manage.notAllowed')}
        </p>
      ) : error === 'load' ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.invites.manage.error')}
        </p>
      ) : rows === null ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.invites.manage.loading')}
        </p>
      ) : rows.length === 0 ? (
        <p className="text-sm text-faint">{t.t('l9.invites.manage.empty')}</p>
      ) : (
        <ul className="space-y-2">
          {rows.map((r) => (
            <InviteListItem key={r.id} row={r} t={t} onRevoke={revoke} />
          ))}
        </ul>
      )}
    </section>
  )
}

export function GuildInvitesPanel({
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
  return (
    <Panel className="space-y-6 rounded-3xl" dir={t.dir}>
      <h2 className="text-base font-semibold">{t.t('l9.invites.title')}</h2>
      <JoinByCodeForm alias={alias} t={t} />
      {canManage && guildId !== null ? (
        <ManageInvites guildId={guildId} alias={alias} t={t} />
      ) : null}
    </Panel>
  )
}
