'use client'

/**
 * Guild roles (SOC-1801 to 1804). Shows your own role and any mute without asking, lists the
 * roster with the actions your role allows, and shows the moderation log to staff. The server
 * checks every action, so a hidden button is never the only guard. A refusal never says what role
 * the target holds. Layout uses logical properties and mirrors in Arabic.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export type Role = 'leader' | 'officer' | 'member'

export interface RolesPayload {
  me: { role: Role; mutedUntil: number | null }
  allowed: string[]
  members: { alias: string; role: Role }[]
  log:
    | { actor: string; action: string; target: string | null; period: string | null; at: number }[]
    | null
}

/** One plain line for an API refusal code. */
export function roleErrorKey(code: unknown): string {
  if (code === 'last_leader') return 'l9.roles.err.last_leader'
  if (code === 'forbidden') return 'l9.roles.err.forbidden'
  return 'l9.roles.err.generic'
}

/** Which row actions to show, from the allowed set and the target's role. */
export function rowActions(
  allowed: readonly string[],
  me: string,
  row: { alias: string; role: Role },
): ('promote' | 'demote' | 'mute')[] {
  const out: ('promote' | 'demote' | 'mute')[] = []
  if (row.alias !== me && row.role === 'member' && allowed.includes('promote')) out.push('promote')
  if (row.role !== 'member' && allowed.includes('demote')) out.push('demote')
  if (row.alias !== me && row.role === 'member' && allowed.includes('mute_member')) out.push('mute')
  return out
}

export function formatMuteEnd(ms: number): string {
  return new Date(ms).toISOString().slice(0, 16).replace('T', ' ') + ' UTC'
}

export function RoleRow({
  row,
  actions,
  t,
  onAct,
}: {
  row: { alias: string; role: Role }
  actions: ('promote' | 'demote' | 'mute')[]
  t: Translator
  onAct: (kind: 'promote' | 'demote' | 'mute', alias: string, period?: string) => void
}) {
  return (
    <li
      className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-3 backdrop-blur transition-colors duration-200"
      data-testid="role-row"
    >
      <div className="min-w-0">
        <p className="truncate text-sm font-medium">{row.alias}</p>
        <p className="text-xs text-faint">{t.t(`l9.roles.role.${row.role}`)}</p>
      </div>
      <div className="flex flex-wrap gap-2">
        {actions.includes('promote') ? (
          <Button type="button" variant="secondary" onClick={() => onAct('promote', row.alias)}>
            {t.t('l9.roles.promote')}
          </Button>
        ) : null}
        {actions.includes('demote') ? (
          <Button type="button" variant="ghost" onClick={() => onAct('demote', row.alias)}>
            {t.t('l9.roles.demote')}
          </Button>
        ) : null}
        {actions.includes('mute')
          ? (['1h', '1d', '7d'] as const).map((p) => (
              <Button
                key={p}
                type="button"
                variant="ghost"
                onClick={() => onAct('mute', row.alias, p)}
              >
                {t.t(`l9.roles.mute${p}`)}
              </Button>
            ))
          : null}
      </div>
    </li>
  )
}

export function GuildRolesPanel({
  guildId,
  alias,
  locale,
}: {
  guildId: number | null
  alias: string
  locale?: string
}) {
  const t = useAppTranslator(locale)
  const [data, setData] = useState<RolesPayload | null>(null)
  const [state, setState] = useState<'loading' | 'error' | 'not_member' | 'ok'>('loading')
  const [note, setNote] = useState<string | null>(null)

  const load = useCallback(async () => {
    if (guildId === null) return
    try {
      const res = await apiGet<RolesPayload>(`/api/social/guild-roles?guildId=${guildId}`)
      setData(res)
      setState('ok')
    } catch (e) {
      setState((e as { status?: number })?.status === 404 ? 'not_member' : 'error')
    }
  }, [guildId, alias])

  useEffect(() => {
    setState('loading')
    void load()
  }, [load])

  const act = async (kind: 'promote' | 'demote' | 'mute', target: string, period?: string) => {
    try {
      await apiSend('/api/social/guild-roles', 'POST', {
        action: kind,
        guildId,
        target,
        ...(kind === 'promote' ? { to: 'officer' } : {}),
        ...(kind === 'mute' ? { period } : {}),
      })
      setNote(t.t('l9.roles.done'))
      await load()
    } catch (e) {
      setNote(t.t(roleErrorKey((e as { detail?: { code?: string } })?.detail?.code)))
    }
  }

  if (guildId === null) return null
  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir}>
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.roles.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.roles.legend')}</p>
      </div>
      {state === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.roles.loading')}
        </p>
      ) : state === 'error' ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.roles.error')}
        </p>
      ) : state === 'not_member' || !data ? (
        <p className="text-sm text-faint">{t.t('l9.roles.notMember')}</p>
      ) : (
        <>
          <p className="text-sm">
            {t.t('l9.roles.me')}:{' '}
            <span className="font-medium">{t.t(`l9.roles.role.${data.me.role}`)}</span>
          </p>
          {data.me.mutedUntil ? (
            <p
              role="status"
              className="rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/10 px-4 py-2 text-sm backdrop-blur"
            >
              {t.t('l9.roles.mutedUntil', { time: formatMuteEnd(data.me.mutedUntil) })}
            </p>
          ) : null}
          <ul className="space-y-2">
            {data.members.map((m) => (
              <RoleRow
                key={m.alias}
                row={m}
                actions={rowActions(data.allowed, alias, m)}
                t={t}
                onAct={act}
              />
            ))}
          </ul>
          <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
            {note}
          </p>
          {data.log ? (
            <section className="space-y-2" aria-label={t.t('l9.roles.log.title')}>
              <h3 className="text-xs font-semibold text-faint">{t.t('l9.roles.log.title')}</h3>
              {data.log.length === 0 ? (
                <p className="text-sm text-faint">{t.t('l9.roles.log.empty')}</p>
              ) : (
                <ul className="space-y-1 text-xs text-faint">
                  {data.log.map((r, i) => (
                    <li key={i}>
                      {formatMuteEnd(r.at)} · {r.actor} · {r.action}
                      {r.target ? ` · ${r.target}` : ''}
                      {r.period ? ` · ${r.period}` : ''}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ) : null}
        </>
      )}
    </Panel>
  )
}
