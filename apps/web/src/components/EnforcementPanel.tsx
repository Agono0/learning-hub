'use client'

/**
 * Enforcement actions and appeals (spec SOC-505). An account reads its own status here and appeals
 * once, and a leader or officer applies a warn, a mute, a suspension or a removal with the expiry
 * stated before it is applied, then decides appeals taken by someone else. A removal is the only
 * action that cannot be undone and the panel says so first. Logical CSS properties mirror it.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { ENFORCEMENT_KINDS } from '@learning-hub/core/moderation'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface ActionView {
  id: string
  target: string
  kind: 'warn' | 'mute' | 'suspend' | 'remove_content'
  reason: string
  appliedBy: string
  expiresAt: number | null
  appealState: 'none' | 'open' | 'upheld' | 'overturned'
  liftedAt: number | null
  createdAt: number
  state: 'active' | 'expired' | 'lifted'
  appealBody: string | null
}

export interface EnforcementView {
  mine: ActionView[]
  canWrite: boolean
  appeals: ActionView[] | null
}

/** One plain line for an API refusal. The server names the rule, the panel words it. */
export function enforceErrorKey(code: unknown): string {
  if (code === 'self_review') return 'l9.enforce.err.selfReview'
  if (code === 'irreversible') return 'l9.enforce.err.irreversible'
  if (code === 'expiry_required' || code === 'expiry_in_past' || code === 'expiry_too_long') {
    return 'l9.enforce.err.expiry'
  }
  if (code === 'already_appealed') return 'l9.enforce.err.alreadyAppealed'
  if (code === 'appeal_window_closed') return 'l9.enforce.err.window'
  return 'l9.enforce.err.generic'
}

/** What the form says before a removal is applied: it is the one action that cannot be undone. */
export function irreversibleNote(kind: string): string | null {
  return kind === 'remove_content' ? 'l9.enforce.irreversible' : null
}

export function ActionRow({
  action,
  t,
  canAppealHere,
  busy,
  onAppeal,
  onLift,
}: {
  action: ActionView
  t: Translator
  canAppealHere: boolean
  busy: boolean
  onAppeal: (id: string, body: string) => void
  onLift?: (id: string) => void
}) {
  const [body, setBody] = useState('')
  return (
    <li
      className="space-y-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-3 backdrop-blur transition-colors duration-200"
      data-testid="enforcement-row"
    >
      <p className="text-sm font-medium">{t.t(`l9.enforce.kind.${action.kind}`)}</p>
      <p className="text-xs text-faint">
        {action.expiresAt
          ? `${t.t('l9.enforce.endsAt')} ${formatMoment(new Date(action.expiresAt), currentAppLocale(), 'date-time') ?? ''}`
          : t.t('l9.enforce.noEnd')}
      </p>
      <p className="text-sm text-faint">{action.reason}</p>
      {canAppealHere && action.appealState === 'none' && action.kind !== 'warn' ? (
        <div className="flex flex-wrap items-end gap-2">
          <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
            {t.t('l9.enforce.appealBody')}
            <input
              value={body}
              onChange={(e) => setBody(e.target.value)}
              className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
              autoComplete="off"
            />
          </label>
          <Button
            type="button"
            disabled={busy || !body.trim()}
            onClick={() => onAppeal(action.id, body)}
          >
            {t.t('l9.enforce.appeal')}
          </Button>
        </div>
      ) : null}
      {onLift && action.kind !== 'remove_content' && action.liftedAt === null ? (
        <Button type="button" variant="ghost" disabled={busy} onClick={() => onLift(action.id)}>
          {t.t('l9.enforce.lift')}
        </Button>
      ) : null}
    </li>
  )
}

export function EnforcementPanel({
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
  const [view, setView] = useState<EnforcementView | null>(null)
  const [state, setState] = useState<'loading' | 'error' | 'ok'>('loading')
  const [target, setTarget] = useState('')
  const [kind, setKind] = useState<string>('warn')
  const [reason, setReason] = useState('')
  const [hours, setHours] = useState('24')
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    if (guildId === null) return
    try {
      const res = await apiGet<EnforcementView>(`/api/social/enforcement?guildId=${guildId}`)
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
    setNote(t.t(enforceErrorKey((e as { detail?: { code?: string } })?.detail?.code)))

  const post = async (body: Record<string, unknown>, done: string) => {
    setBusy(true)
    try {
      await apiSend('/api/social/enforcement', 'POST', { ...body, guildId })
      setNote(t.t(done))
      await load()
    } catch (err) {
      fail(err)
    } finally {
      setBusy(false)
    }
  }

  const apply = async (e: React.FormEvent) => {
    e.preventDefault()
    if (guildId === null || !target.trim() || !reason.trim()) return
    const timed = kind === 'mute' || kind === 'suspend'
    await post(
      {
        action: 'apply',
        target: target.trim(),
        kind,
        reason: reason.trim(),
        expiresAt: timed ? Date.now() + Number(hours) * 3_600_000 : null,
      },
      'l9.enforce.applied',
    )
  }

  if (guildId === null) return null
  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir}>
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.enforce.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.enforce.intro')}</p>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      {state === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.enforce.loading')}
        </p>
      ) : state === 'error' || view === null ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.enforce.error')}
        </p>
      ) : (
        <>
          <h3 className="text-sm font-medium">{t.t('l9.enforce.status')}</h3>
          <p className="text-sm text-faint">
            {view.canWrite ? t.t('l9.enforce.canWrite') : t.t('l9.enforce.blocked')}
          </p>
          {view.mine.length === 0 ? (
            <p className="text-sm text-faint">{t.t('l9.enforce.none')}</p>
          ) : (
            <ul className="space-y-2">
              {view.mine.map((action) => (
                <ActionRow
                  key={action.id}
                  action={action}
                  t={t}
                  canAppealHere
                  busy={busy}
                  onAppeal={(id, body) =>
                    void post({ action: 'appeal', actionId: id, body }, 'l9.enforce.appealSent')
                  }
                />
              ))}
            </ul>
          )}

          {canModerate ? (
            <>
              <h3 className="text-sm font-medium">{t.t('l9.enforce.appeals')}</h3>
              {view.appeals === null || view.appeals.length === 0 ? (
                <p className="text-sm text-faint">{t.t('l9.enforce.appealsEmpty')}</p>
              ) : (
                <ul className="space-y-2">
                  {view.appeals.map((action) => (
                    <li
                      key={action.id}
                      className="space-y-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-3 backdrop-blur"
                    >
                      <p className="text-sm font-medium">
                        {t.t(`l9.enforce.kind.${action.kind}`)} · {action.target}
                      </p>
                      <p className="text-sm text-faint">{action.appealBody}</p>
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            void post(
                              { action: 'decide', actionId: action.id, decision: 'uphold' },
                              'l9.enforce.uphold',
                            )
                          }
                        >
                          {t.t('l9.enforce.uphold')}
                        </Button>
                        <Button
                          type="button"
                          variant="secondary"
                          disabled={busy}
                          onClick={() =>
                            void post(
                              { action: 'decide', actionId: action.id, decision: 'overturned' },
                              'l9.enforce.overturn',
                            )
                          }
                        >
                          {t.t('l9.enforce.overturn')}
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              <form onSubmit={apply} className="flex flex-wrap items-end gap-2">
                <label className="space-y-1 text-xs text-faint">
                  {t.t('l9.enforce.target')}
                  <input
                    value={target}
                    onChange={(e) => setTarget(e.target.value)}
                    className="w-36 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                    autoComplete="off"
                  />
                </label>
                <label className="space-y-1 text-xs text-faint">
                  {t.t('l9.enforce.kind')}
                  <select
                    value={kind}
                    onChange={(e) => setKind(e.target.value)}
                    className="rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                  >
                    {ENFORCEMENT_KINDS.map((k) => (
                      <option key={k} value={k}>
                        {t.t(`l9.enforce.kind.${k}`)}
                      </option>
                    ))}
                  </select>
                </label>
                {(kind === 'mute' || kind === 'suspend') && (
                  <label className="space-y-1 text-xs text-faint">
                    {t.t('l9.enforce.hours')}
                    <input
                      type="number"
                      min="1"
                      value={hours}
                      onChange={(e) => setHours(e.target.value)}
                      className="w-24 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                    />
                  </label>
                )}
                <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
                  {t.t('l9.enforce.reason')}
                  <input
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                    autoComplete="off"
                  />
                </label>
                <Button type="submit" disabled={busy || !target.trim() || !reason.trim()}>
                  {t.t('l9.enforce.apply')}
                </Button>
              </form>
              {irreversibleNote(kind) ? (
                <p className="text-xs text-faint">{t.t(irreversibleNote(kind)!)}</p>
              ) : null}
            </>
          ) : (
            <p className="text-xs text-faint">{t.t('l9.enforce.notModerator')}</p>
          )}
        </>
      )}
    </Panel>
  )
}
