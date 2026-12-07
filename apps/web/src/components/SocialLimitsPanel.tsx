'use client'

/**
 * Social posting limits (spec SOC-503). The account sees what it has used this hour, the limit that
 * applies and the time the window resets, and a leader or officer lifts the limits for one account
 * for 24 hours with a reason that is logged. Reading, reviews and study activity never count.
 * Logical CSS properties mirror it in Arabic.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { type Translator } from '@learning-hub/core/i18n/index'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { currentAppLocale, formatMoment } from '@/lib/app-locale'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface Counter {
  action: string
  used: number
  limit: number
  resetsAt: number
  liftedUntil: number | null
}

export interface LimitsView {
  counters: Counter[]
  liftedUntil: number | null
}

/** One plain line for an API refusal. The server names the rule, the panel words it. */
export function limitErrorKey(code: unknown): string {
  if (code === 'lift_reason_required') return 'l9.limits.err.reason'
  return 'l9.limits.err.generic'
}

/** "used of limit", written once so both lists word it the same way. */
export function usedLine(counter: Counter, t: Translator): string {
  return t.t('l9.limits.used', { used: counter.used, limit: counter.limit })
}

export function LimitRow({ counter, t }: { counter: Counter; t: Translator }) {
  return (
    <li
      className="flex flex-wrap items-baseline justify-between gap-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-2 backdrop-blur transition-colors duration-200"
      data-testid="limit-row"
    >
      <span className="text-sm">{t.t(`l9.limits.action.${counter.action}`)}</span>
      <span className="text-xs text-faint">{usedLine(counter, t)}</span>
      <span className="text-xs text-faint">
        {t.t('l9.limits.resets')}{' '}
        {formatMoment(new Date(counter.resetsAt), currentAppLocale(), 'time') ?? ''}
      </span>
    </li>
  )
}

export function SocialLimitsPanel({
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
  const [view, setView] = useState<LimitsView | null>(null)
  const [state, setState] = useState<'loading' | 'error' | 'ok'>('loading')
  const [target, setTarget] = useState('')
  const [reason, setReason] = useState('')
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await apiGet<LimitsView>(`/api/social/limits`)
      setView(res)
      setState('ok')
    } catch {
      setState('error')
    }
  }, [alias])

  useEffect(() => {
    setState('loading')
    void load()
  }, [load])

  const lift = async (e: React.FormEvent) => {
    e.preventDefault()
    if (guildId === null || !target.trim() || !reason.trim()) return
    setBusy(true)
    try {
      await apiSend('/api/social/limits', 'POST', {
        action: 'lift',
        guildId,
        target: target.trim(),
        reason: reason.trim(),
      })
      setNote(t.t('l9.limits.liftedDone'))
      await load()
    } catch (err) {
      setNote(t.t(limitErrorKey((err as { detail?: { code?: string } })?.detail?.code)))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir}>
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.limits.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.limits.intro')}</p>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      {state === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.limits.loading')}
        </p>
      ) : state === 'error' || view === null ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.limits.error')}
        </p>
      ) : (
        <>
          {view.liftedUntil ? (
            <p className="text-xs text-faint">
              {t.t('l9.limits.lifted')}{' '}
              {formatMoment(new Date(view.liftedUntil), currentAppLocale(), 'date-time') ?? ''}
            </p>
          ) : null}
          <ul className="space-y-2">
            {view.counters.map((counter) => (
              <LimitRow key={counter.action} counter={counter} t={t} />
            ))}
          </ul>
          <p className="text-xs text-faint">{t.t('l9.limits.newAccount')}</p>

          {canModerate && guildId !== null ? (
            <>
              <h3 className="text-sm font-medium">{t.t('l9.limits.liftTitle')}</h3>
              <form onSubmit={lift} className="flex flex-wrap items-end gap-2">
                <label className="space-y-1 text-xs text-faint">
                  {t.t('l9.limits.target')}
                  <input
                    value={target}
                    onChange={(e) => setTarget(e.target.value)}
                    className="w-36 rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                    autoComplete="off"
                  />
                </label>
                <label className="field-grow space-y-1 text-xs text-faint">
                  {t.t('l9.limits.reason')}
                  <input
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                    autoComplete="off"
                  />
                </label>
                <Button type="submit" disabled={busy || !target.trim() || !reason.trim()}>
                  {t.t('l9.limits.lift')}
                </Button>
              </form>
            </>
          ) : (
            <p className="text-xs text-faint">{t.t('l9.limits.notModerator')}</p>
          )}
        </>
      )}
    </Panel>
  )
}
