'use client'

/**
 * Signed-in sessions screen (PRM-353, PRM-354, PRM-356). One person's sessions, newest use first,
 * the current one marked by id, each row able to be ended or marked to stay signed in, and one
 * action to end all the others with the count shown before confirming, and a single row's revoke
 * confirmed the same way. The page states that who may end a session is a server decision.
 *
 * The app has no sign-in yet, so the screen asks which member to read as and which of their
 * sessions is this device; the API takes those ids directly. The lifetime rules live in
 * `@learning-hub/core/auth`, the view rules in `@/lib/sessions-controller`.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { SessionList, AuthSessionRow } from '@learning-hub/core/auth/index'
import { LogOut, MonitorSmartphone, ShieldAlert } from 'lucide-react'
import { Badge, Button, Callout, EmptyState, PageHeader, Skeleton, Toggle } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppFormatters } from '@/lib/format'
import { apiGet, apiSend } from '@/lib/transport'
import {
  SESSION_RULE_KEYS,
  canEnd,
  capNoteKey,
  endAllCount,
  kindKey,
  revokedLine,
  rowBadge,
  unusableReason,
  warningKey,
} from '@/lib/sessions-controller'
import { useAppTranslator } from '@/lib/use-app-translator'
import { GlassPanel } from '@/components/ui/glass-panel'
import '@/ui/lane-catalogs/subsets/src-components--l5-security-vault'

interface WorkspaceRow {
  id: string
  name: string
  slug: string
}

interface MemberRow {
  id: string
  role: string
  displayName?: string | null
  email?: string | null
}

export function SessionsStudio() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const fmt = useAppFormatters()

  const [workspaces, setWorkspaces] = useState<WorkspaceRow[] | null>(null)
  const [workspaceId, setWorkspaceId] = useState('')
  const [members, setMembers] = useState<MemberRow[]>([])
  const [actorId, setActorId] = useState('')
  const [currentId, setCurrentId] = useState('')

  const [list, setList] = useState<SessionList | null>(null)
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)
  const [confirmEndAll, setConfirmEndAll] = useState(false)
  // One row's revoke waits for a second press, the same way the bulk action does (#2550).
  const [confirmRevokeId, setConfirmRevokeId] = useState<string | null>(null)
  const [endedAll, setEndedAll] = useState<number | null>(null)

  useEffect(() => {
    let alive = true
    apiGet<{ workspaces?: WorkspaceRow[] }>('/api/admin/workspaces')
      .then((body) => {
        if (!alive) return
        const rows = body.workspaces ?? []
        setWorkspaces(rows)
        setWorkspaceId((cur) => cur || (rows[0]?.id ?? ''))
      })
      .catch(() => alive && setFailed(true))
    return () => {
      alive = false
    }
  }, [])

  useEffect(() => {
    if (!workspaceId) return
    let alive = true
    apiGet<{ members?: MemberRow[] }>('/api/admin/members', { workspaceId })
      .then((body) => {
        if (!alive) return
        const rows = body.members ?? []
        setMembers(rows)
        setActorId((cur) =>
          rows.some((m) => m.id === cur) ? cur : (rows.find((m) => m.role === 'owner')?.id ?? ''),
        )
      })
      .catch(() => alive && setMembers([]))
    return () => {
      alive = false
    }
  }, [workspaceId])

  const load = useCallback(async () => {
    if (!actorId) return
    setLoading(true)
    setFailed(false)
    try {
      const body = await apiGet<SessionList>('/api/auth/sessions', {
        actorId,
        currentSessionId: currentId || undefined,
      })
      setList(body)
    } catch {
      setFailed(true)
      setList(null)
    } finally {
      setLoading(false)
    }
  }, [actorId, currentId])

  useEffect(() => {
    void load()
  }, [load])

  const rows = useMemo(() => list?.rows ?? [], [list])
  const others = endAllCount(rows, list?.currentId ?? null)

  const endOne = async (row: AuthSessionRow) => {
    setBusy(row.id)
    try {
      await apiSend('/api/auth/sessions/revoke', 'POST', { actorId, sessionId: row.id })
      await load()
    } catch {
      setFailed(true)
    } finally {
      setBusy(null)
    }
  }

  const endOthers = async () => {
    if (!list?.currentId) return
    setBusy('all')
    try {
      const out = await apiSend<{ revoked: string[] }>('/api/auth/sessions/revoke-others', 'POST', {
        actorId,
        keepSessionId: list.currentId,
      })
      setEndedAll(out.revoked.length)
      setConfirmEndAll(false)
      await load()
    } catch {
      setFailed(true)
    } finally {
      setBusy(null)
    }
  }

  const setPersistent = async (row: AuthSessionRow, persistent: boolean) => {
    setBusy(row.id)
    try {
      await apiSend('/api/auth/sessions/persistent', 'POST', {
        actorId,
        sessionId: row.id,
        persistent,
      })
      await load()
    } catch {
      setFailed(true)
    } finally {
      setBusy(null)
    }
  }

  if (workspaces === null) {
    return (
      <div className="space-y-6">
        <PageHeader title={t('sessions.title')} subtitle={t('sessions.subtitle')} />
        {failed ? (
          <Callout tone="danger">{t('sessions.error.load')}</Callout>
        ) : (
          <Skeleton className="h-40 w-full" />
        )}
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title={t('sessions.title')}
        subtitle={t('sessions.subtitle')}
        actions={
          <Button
            variant="ghost"
            className="gap-2"
            disabled={others === 0 || busy !== null || !list?.currentId}
            onClick={() => setConfirmEndAll(true)}
          >
            <LogOut aria-hidden className="size-4" />
            {t('sessions.endAll.action', { n: others })}
          </Button>
        }
      />

      <GlassPanel
        as="section"
        radius={24}
        className="p-4 sm:p-5"
        aria-label={t('sessions.pick.member')}
      >
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="space-y-1">
            <span className="label block">{t('sessions.pick.workspace')}</span>
            <select
              className="input w-full"
              value={workspaceId}
              onChange={(e) => setWorkspaceId(e.target.value)}
            >
              {workspaces.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="label block">{t('sessions.pick.member')}</span>
            <select
              className="input w-full"
              value={actorId}
              onChange={(e) => setActorId(e.target.value)}
              aria-describedby="sessions-member-hint"
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.displayName || m.email || m.id}
                </option>
              ))}
            </select>
            <span id="sessions-member-hint" className="block text-xs text-faint">
              {t('sessions.pick.memberHint')}
            </span>
          </label>
          <label className="space-y-1">
            <span className="label block">{t('sessions.pick.current')}</span>
            <select
              className="input w-full"
              value={currentId}
              onChange={(e) => setCurrentId(e.target.value)}
            >
              <option value="">{t('sessions.pick.currentNone')}</option>
              {rows.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.deviceLabel}
                </option>
              ))}
            </select>
          </label>
        </div>
      </GlassPanel>

      {endedAll !== null && (
        <Callout tone="success">
          <p>{t('sessions.endAll.done', { n: endedAll })}</p>
          {/* What the action actually did, in the core module's words (DVC-002 rule 3): this flow
              keeps the current device signed in, and signing out never changes a password. */}
          <p className="mt-1">{t(SESSION_RULE_KEYS.confirm.keptCurrent)}</p>
          <p className="mt-1 text-xs">{t(SESSION_RULE_KEYS.passwordNote)}</p>
        </Callout>
      )}

      {confirmEndAll && (
        <Callout tone="warning" title={t('sessions.endAll.confirmTitle')}>
          <p>{t('sessions.endAll.confirm', { n: others })}</p>
          {/* The two choices and their consequences come from the core session rules (DVC-002
              rule 2), so the screen cannot drift from what ending all actually does. */}
          <ul className="mt-2 space-y-1 text-xs">
            {SESSION_RULE_KEYS.endAll.map((entry) => (
              <li key={entry.choice}>
                <span className="font-medium">{t(entry.choice)}</span> — {t(entry.consequence)}
              </li>
            ))}
          </ul>
          <div className="mt-2 flex gap-2">
            <Button onClick={() => void endOthers()} disabled={busy !== null}>
              {t('sessions.endAll.confirmAction')}
            </Button>
            <Button variant="ghost" onClick={() => setConfirmEndAll(false)}>
              {t('sessions.endAll.cancel')}
            </Button>
          </div>
        </Callout>
      )}

      {/* Who may end a session is a server decision; the screen says so instead of implying it
          is open to whoever is looking at it (#2550). */}
      <p className="text-xs text-faint">{t('sessions.authority.note')}</p>

      <section aria-busy={loading} className="space-y-3">
        {loading && rows.length === 0 ? (
          <Skeleton className="h-24 w-full" />
        ) : failed ? (
          <Callout tone="danger" title={t('sessions.error.title')}>
            <p>{t('sessions.error.body')}</p>
            <Button variant="ghost" className="mt-2" onClick={() => void load()}>
              {t('sessions.error.retry')}
            </Button>
          </Callout>
        ) : rows.length === 0 ? (
          <EmptyState
            icon={<MonitorSmartphone aria-hidden className="size-6" />}
            title={t('sessions.empty.title')}
          >
            {t('sessions.empty.body')}
          </EmptyState>
        ) : (
          <>
            {capNoteKey(list?.capped ?? false) && (
              <p className="text-xs text-faint">{t('sessions.capped', { n: list?.total ?? 0 })}</p>
            )}
            <p className="text-xs text-faint">{t(SESSION_RULE_KEYS.place)}</p>
            <ul className="space-y-2">
              {rows.map((row) => {
                const badge = rowBadge(row)
                const warn = warningKey(row)
                const ended = revokedLine(row)
                return (
                  <GlassPanel as="li" key={row.id} radius={16} className="p-3 sm:p-4">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      <span className="text-sm font-medium">{row.deviceLabel}</span>
                      {badge && (
                        <Badge
                          tone={badge === 'revoked' || badge === 'expired' ? 'warning' : undefined}
                        >
                          {t(`sessions.badge.${badge}`)}
                        </Badge>
                      )}
                      <span className="text-xs text-faint">{t(kindKey(row.kind))}</span>
                      {row.region && <span className="text-xs text-faint">{row.region}</span>}
                    </div>
                    <dl className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-xs text-faint">
                      <div className="flex gap-1">
                        <dt>{t('sessions.field.created')}</dt>
                        <dd>{fmt.date(new Date(row.createdAt), { dateStyle: 'medium' })}</dd>
                      </div>
                      <div className="flex gap-1">
                        <dt>{t('sessions.field.lastSeen')}</dt>
                        <dd>
                          {fmt.date(new Date(row.lastSeenAt), {
                            dateStyle: 'medium',
                            timeStyle: 'short',
                          })}
                        </dd>
                      </div>
                      {row.persistent && (
                        <div className="flex gap-1">
                          <dt>{t('sessions.field.persistent')}</dt>
                          <dd>{t('sessions.field.persistentYes')}</dd>
                        </div>
                      )}
                    </dl>
                    {ended && (
                      <p className="mt-2 text-xs text-faint">{t(ended.key, ended.params)}</p>
                    )}
                    {unusableReason(row) && (
                      <p className="mt-2 text-xs text-faint">{t(SESSION_RULE_KEYS.ended)}</p>
                    )}
                    {warn && (
                      <p className="mt-2 flex items-center gap-1 text-xs text-warning">
                        <ShieldAlert aria-hidden className="size-3.5" />
                        {t(warn.key, { n: warn.n })}
                      </p>
                    )}
                    <div className="mt-3 flex flex-wrap items-center gap-3">
                      <Toggle
                        checked={row.persistent}
                        onChange={(v) => void setPersistent(row, v)}
                        label={t('sessions.field.staySignedIn')}
                        disabled={busy !== null || row.state !== 'active'}
                      />
                      <Button
                        variant="ghost"
                        disabled={!canEnd(row) || busy !== null}
                        onClick={() => setConfirmRevokeId(row.id)}
                        aria-expanded={confirmRevokeId === row.id}
                      >
                        {t('sessions.end.action')}
                      </Button>
                    </div>
                    {confirmRevokeId === row.id && (
                      <Callout
                        tone="warning"
                        title={t('sessions.end.confirmTitle')}
                        className="mt-3"
                      >
                        <p>{t('sessions.end.confirm', { device: row.deviceLabel })}</p>
                        <div className="mt-2 flex gap-2">
                          <Button
                            onClick={() => {
                              setConfirmRevokeId(null)
                              void endOne(row)
                            }}
                            disabled={busy !== null}
                          >
                            {t('sessions.end.confirmAction')}
                          </Button>
                          <Button variant="ghost" onClick={() => setConfirmRevokeId(null)}>
                            {t('sessions.end.cancel')}
                          </Button>
                        </div>
                      </Callout>
                    )}
                  </GlassPanel>
                )
              })}
            </ul>
          </>
        )}
      </section>

      <p className="text-xs text-faint">{t('sessions.scope.note')}</p>
    </div>
  )
}
