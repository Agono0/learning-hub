'use client'

/**
 * Personal API tokens (spec 11.10, PRM-125 and PRM-126). One workspace at a time: the tokens with
 * their state and last use, a creation dialog whose checklist is limited to what this person may
 * hand over, the one-time secret panel, rotation with the overlap notice, and revoking.
 *
 * The rules live in `@learning-hub/core/permissions/tokens`, the API answers with the tokens and the
 * offerable set, and `@/lib/api-tokens-controller` writes the lines.
 */
import { useCallback, useEffect, useState } from 'react'
import { TOKEN_MAX_DAYS, type TokenState } from '@learning-hub/core/permissions/tokens'
import { Copy, KeyRound, RefreshCw, ShieldAlert, Trash2 } from 'lucide-react'
import { Badge, Button, Callout, EmptyState, PageHeader, Skeleton } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppFormatters } from '@/lib/format'
import { apiGet, apiSend } from '@/lib/transport'
import {
  EXPIRY_CHOICES,
  canManage,
  capabilityGroups,
  expiryLine,
  lastUsedLine,
  overlapRunning,
  stateKey,
  stateTone,
} from '@/lib/api-tokens-controller'
import { useAppTranslator } from '@/lib/use-app-translator'

interface WorkspaceRow {
  id: string
  name: string
}

interface MemberRow {
  id: string
  role: string
  displayName?: string | null
  email?: string | null
}

interface TokenRow {
  id: string
  label: string
  capabilities: string[]
  createdAt: string
  expiresAt: string
  revokedAt: string | null
  overlapEndsAt: string | null
  lastUsedAt: string | null
}

export function DeveloperTokensStudio() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const fmt = useAppFormatters()

  const [workspaces, setWorkspaces] = useState<WorkspaceRow[] | null>(null)
  const [workspaceId, setWorkspaceId] = useState('')
  const [members, setMembers] = useState<MemberRow[]>([])
  const [actorId, setActorId] = useState('')

  const [tokens, setTokens] = useState<TokenRow[] | null>(null)
  const [states, setStates] = useState<Record<string, TokenState>>({})
  const [offerable, setOfferable] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)
  const [busy, setBusy] = useState<string | null>(null)

  const [creating, setCreating] = useState(false)
  const [label, setLabel] = useState('')
  const [picked, setPicked] = useState<string[]>([])
  const [expiryDays, setExpiryDays] = useState<number>(30)
  const [secret, setSecret] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    let alive = true
    apiGet<{ workspaces?: WorkspaceRow[] }>('/api/workspaces')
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
        setActorId((cur) => cur || (rows[0]?.id ?? ''))
      })
      .catch(() => alive && setMembers([]))
    return () => {
      alive = false
    }
  }, [workspaceId])

  const load = useCallback(async () => {
    if (!workspaceId || !actorId) return
    setLoading(true)
    setFailed(false)
    try {
      const body = await apiGet<{
        tokens: TokenRow[]
        states: Record<string, TokenState>
        offerable: string[]
      }>('/api/workspace/tokens', { workspaceId, actorId })
      setTokens(body.tokens)
      setStates(body.states)
      setOfferable(body.offerable)
    } catch {
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }, [actorId, workspaceId])

  useEffect(() => {
    void load()
  }, [load])

  const create = useCallback(async () => {
    setBusy('create')
    setError(null)
    try {
      const body = await apiSend<{ secret: string }>('/api/workspace/tokens', 'POST', {
        workspaceId,
        creatorId: actorId,
        label,
        capabilities: picked,
        expiresAt: new Date(Date.now() + expiryDays * 86_400_000).toISOString(),
      })
      setSecret(body.secret)
      setCreating(false)
      setLabel('')
      setPicked([])
      await load()
    } catch {
      setError('tokens.error.create')
    } finally {
      setBusy(null)
    }
  }, [actorId, expiryDays, label, load, picked, workspaceId])

  const rotate = useCallback(
    async (tokenId: string) => {
      setBusy(tokenId)
      setError(null)
      try {
        const body = await apiSend<{ secret: string }>('/api/workspace/tokens/rotate', 'POST', {
          workspaceId,
          tokenId,
        })
        setSecret(body.secret)
        await load()
      } catch {
        setError('tokens.error.rotate')
      } finally {
        setBusy(null)
      }
    },
    [load, workspaceId],
  )

  const revoke = useCallback(
    async (tokenId: string) => {
      setBusy(tokenId)
      setError(null)
      try {
        await apiSend('/api/workspace/tokens/revoke', 'POST', { workspaceId, tokenId })
        await load()
      } catch {
        setError('tokens.error.revoke')
      } finally {
        setBusy(null)
      }
    },
    [load, workspaceId],
  )

  const now = Date.now()
  const groups = capabilityGroups(offerable)

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 p-4 sm:p-6">
      <PageHeader title={t('tokens.title')} subtitle={t('tokens.subtitle')} />

      <section className="glass rounded-3xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-3 text-sm">
          <label className="flex items-center gap-2">
            <span className="font-medium">{t('tokens.pick.workspace')}</span>
            <select
              className="rounded-xl border border-black/10 bg-white/70 px-2 py-1 [@media(pointer:coarse)]:min-h-11 text-sm dark:border-white/15 dark:bg-white/5"
              value={workspaceId}
              onChange={(e) => setWorkspaceId(e.target.value)}
            >
              {(workspaces ?? []).map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </label>
          <label className="flex items-center gap-2">
            <span className="font-medium">{t('tokens.pick.member')}</span>
            <select
              className="rounded-xl border border-black/10 bg-white/70 px-2 py-1 [@media(pointer:coarse)]:min-h-11 text-sm dark:border-white/15 dark:bg-white/5"
              value={actorId}
              onChange={(e) => setActorId(e.target.value)}
            >
              {members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.displayName ?? m.email ?? m.id}
                </option>
              ))}
            </select>
          </label>
          <span className="text-xs text-black/55 dark:text-white/55">{t('tokens.pick.hint')}</span>
        </div>
      </section>

      {secret ? (
        <Callout tone="warning" title={t('tokens.secret.title')}>
          <div className="flex flex-col gap-2">
            <p className="text-xs">{t('tokens.secret.body')}</p>
            <div className="flex items-center gap-2">
              <code
                className="min-w-0 flex-1 truncate rounded-lg bg-black/5 px-2 py-1 font-mono text-xs dark:bg-white/10"
                dir="ltr"
              >
                {secret}
              </code>
              <Button
                variant="secondary"
                icon={<Copy className="size-4" aria-hidden />}
                onClick={() => {
                  void navigator.clipboard?.writeText(secret).then(() => setCopied(true))
                }}
              >
                {copied ? t('tokens.secret.copied') : t('tokens.secret.copy')}
              </Button>
            </div>
            <Button variant="ghost" onClick={() => setSecret(null)}>
              {t('tokens.secret.done')}
            </Button>
          </div>
        </Callout>
      ) : null}

      <section className="glass rounded-3xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-medium">{t('tokens.list.title')}</p>
          <Button
            onClick={() => setCreating((v) => !v)}
            icon={<KeyRound className="size-4" aria-hidden />}
          >
            {t('tokens.create.action')}
          </Button>
        </div>

        {creating ? (
          <form
            className="mt-3 flex flex-col gap-3 rounded-2xl border border-black/5 bg-white/50 p-3 dark:border-white/10 dark:bg-white/5"
            onSubmit={(e) => {
              e.preventDefault()
              void create()
            }}
          >
            <label className="flex flex-col gap-1 text-xs">
              <span className="font-medium">{t('tokens.field.label')}</span>
              <input
                className="rounded-xl border border-black/10 bg-white/80 px-3 py-2 text-sm dark:border-white/15 dark:bg-white/5"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                maxLength={60}
                placeholder={t('tokens.field.labelPlaceholder')}
              />
            </label>
            <div className="flex flex-col gap-2">
              <span className="text-xs font-medium">{t('tokens.field.scope')}</span>
              <span className="text-xs text-black/55 dark:text-white/55">
                {t('tokens.field.scopeHint')}
              </span>
              {groups.map((group) => (
                <div key={group.area} className="flex flex-wrap items-center gap-2">
                  <span className="text-xs text-black/45 dark:text-white/45">
                    {t(`tokens.area.${group.area}`)}
                  </span>
                  {group.ids.map((id) => (
                    <label key={id} className="flex items-center gap-1 text-xs">
                      <input
                        type="checkbox"
                        checked={picked.includes(id)}
                        onChange={(e) =>
                          setPicked((cur) =>
                            e.target.checked ? [...cur, id] : cur.filter((c) => c !== id),
                          )
                        }
                      />
                      <span>{id}</span>
                    </label>
                  ))}
                </div>
              ))}
              {groups.length === 0 ? (
                <p className="text-xs text-black/55 dark:text-white/55">
                  {t('tokens.field.scopeNone')}
                </p>
              ) : null}
            </div>
            <label className="flex items-center gap-2 text-xs">
              <span className="font-medium">{t('tokens.field.expiry')}</span>
              <select
                className="rounded-xl border border-black/10 bg-white/80 px-2 py-1 [@media(pointer:coarse)]:min-h-11 text-sm dark:border-white/15 dark:bg-white/5"
                value={expiryDays}
                onChange={(e) => setExpiryDays(Number(e.target.value))}
              >
                {EXPIRY_CHOICES.map((days) => (
                  <option key={days} value={days}>
                    {t('tokens.field.expiryOption', { n: days })}
                  </option>
                ))}
              </select>
              <span className="text-black/45 dark:text-white/45">
                {t('tokens.field.expiryMax', { n: TOKEN_MAX_DAYS })}
              </span>
            </label>
            {error ? (
              <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
                {t(error)}
              </p>
            ) : null}
            <div className="flex items-center gap-2">
              <Button
                type="submit"
                disabled={busy === 'create' || picked.length === 0 || !label.trim()}
              >
                {busy === 'create' ? t('tokens.create.busy') : t('tokens.create.submit')}
              </Button>
              <Button variant="ghost" onClick={() => setCreating(false)}>
                {t('tokens.create.cancel')}
              </Button>
            </div>
          </form>
        ) : null}

        {loading && !tokens ? (
          <div className="mt-3 flex flex-col gap-2">
            {[0, 1].map((i) => (
              <Skeleton key={i} className="h-16 w-full rounded-2xl" />
            ))}
          </div>
        ) : failed ? (
          <Callout tone="danger" title={t('tokens.error.title')}>
            <Button variant="secondary" onClick={() => void load()}>
              {t('tokens.error.retry')}
            </Button>
          </Callout>
        ) : tokens && tokens.length === 0 ? (
          <EmptyState title={t('tokens.empty.title')}>
            <p>{t('tokens.empty.body')}</p>
          </EmptyState>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {(tokens ?? []).map((token) => {
              const state = states[token.id] ?? 'active'
              const days = Math.max(0, Math.ceil((Date.parse(token.expiresAt) - now) / 86_400_000))
              const used = lastUsedLine(token.lastUsedAt, now)
              const expiring = expiryLine(days)
              return (
                <li key={token.id} className="glass rounded-2xl p-3 sm:p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-medium">{token.label}</span>
                        <Badge tone={stateTone(state)}>{t(stateKey(state))}</Badge>
                        {overlapRunning(token.overlapEndsAt, now) ? (
                          <Badge tone="warning">
                            {t('tokens.overlap', {
                              time: fmt.date(new Date(token.overlapEndsAt!), {
                                dateStyle: 'medium',
                              }),
                            })}
                          </Badge>
                        ) : null}
                      </div>
                      <p className="mt-1 text-xs text-black/55 dark:text-white/55">
                        {t(expiring.key, { n: expiring.n })} · {t(used.key, { n: used.n ?? 0 })} ·{' '}
                        {t('s39.dev.capCount', { count: token.capabilities.length })}
                      </p>
                    </div>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        disabled={!canManage(state) || busy === token.id}
                        icon={<RefreshCw className="size-4" aria-hidden />}
                        onClick={() => void rotate(token.id)}
                      >
                        {t('tokens.rotate.action')}
                      </Button>
                      <Button
                        variant="ghost"
                        disabled={!canManage(state) || busy === token.id}
                        icon={<Trash2 className="size-4" aria-hidden />}
                        onClick={() => void revoke(token.id)}
                      >
                        {t('tokens.revoke.action')}
                      </Button>
                    </div>
                  </div>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <p className="text-xs text-black/55 dark:text-white/55">
        {t('tokens.keys.note')}{' '}
        <a className="underline decoration-dotted underline-offset-2" href="/automations">
          {t('tokens.keys.link')}
        </a>
      </p>

      <p className="flex items-center gap-1 text-xs text-black/45 dark:text-white/45">
        <ShieldAlert className="size-3.5" aria-hidden />
        {t('tokens.scope.note')}
      </p>
    </div>
  )
}
