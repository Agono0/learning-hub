'use client'

/**
 * Safeguarding in tutoring (spec SOC-1501 to 1506). Your checks, a report filed from a session,
 * and a guardian link that shows dates and outcomes only. Age is not verified here and the panel
 * says so. Logical CSS properties mirror it in Arabic, and every state is a real, announced state.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { TUTOR_CHECKS } from '@learning-hub/core/safeguarding'
import { Button, Panel } from '@/ui'
import { apiGet, apiSend } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l9-courses-social'

export interface CheckView {
  completedAt: number
  expiresAt: number | null
}

export interface SafetyView {
  checks: Partial<Record<string, CheckView>>
  canMatchMinors: boolean
  links: { id: string; createdAt: number }[]
  filed: { sessionId: string; filedAt: number; resolution: string | null }[]
}

/** A check reads as done, expired or not done, and never as anything else. */
export function checkState(
  check: CheckView | undefined,
  now: number,
): 'done' | 'expired' | 'missing' {
  if (!check) return 'missing'
  if (check.expiresAt !== null && check.expiresAt <= now) return 'expired'
  return 'done'
}

export function checkStateKey(state: 'done' | 'expired' | 'missing'): string {
  if (state === 'done') return 'l9.safety.checkDone'
  if (state === 'expired') return 'l9.safety.checkExpired'
  return 'l9.safety.checkMissing'
}

export function SafeguardingPanel({ locale: requestedLocale }: { locale?: string }) {
  const t = useAppTranslator(requestedLocale)
  const locale = t.locale
  const [view, setView] = useState<SafetyView | null>(null)
  const [state, setState] = useState<'loading' | 'error' | 'ok'>('loading')
  const [note, setNote] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [sessionId, setSessionId] = useState('')
  const [other, setOther] = useState('')
  const [includeText, setIncludeText] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await apiGet<SafetyView>(`/api/social/safeguarding`)
      // The two lists below are read with `.length` and `.map`, so an answer that arrives without
      // them is a failed read here rather than a throw inside the panel.
      if (!Array.isArray(res?.filed) || !Array.isArray(res?.links)) {
        setState('error')
        return
      }
      setView(res)
      setState('ok')
    } catch {
      setState('error')
    }
  }, [])

  useEffect(() => {
    setState('loading')
    void load()
  }, [load])

  const send = async (body: Record<string, unknown>, message?: string) => {
    setBusy(true)
    try {
      await apiSend('/api/social/safeguarding', 'POST', { ...body })
      if (message) setNote(t.t(message))
      await load()
    } catch {
      setNote(t.t('l9.safety.err.generic'))
    } finally {
      setBusy(false)
    }
  }

  const now = Date.now()
  return (
    <Panel className="space-y-4 rounded-3xl" dir={t.dir}>
      <div className="space-y-1">
        <h2 className="text-base font-semibold">{t.t('l9.safety.title')}</h2>
        <p className="text-xs text-faint">{t.t('l9.safety.intro')}</p>
        <p className="text-xs text-faint">{t.t('l9.safety.age')}</p>
      </div>
      <p role="status" aria-live="polite" className="min-h-5 text-sm text-faint">
        {note}
      </p>
      {state === 'loading' ? (
        <p role="status" className="text-sm text-faint">
          {t.t('l9.safety.loading')}
        </p>
      ) : state === 'error' || view === null ? (
        <p role="alert" className="text-sm text-faint">
          {t.t('l9.safety.error')}
        </p>
      ) : (
        <>
          <div className="space-y-2">
            <h3 className="text-sm font-medium">{t.t('l9.safety.checks')}</h3>
            <ul className="space-y-2">
              {TUTOR_CHECKS.map((check) => {
                const st = checkState(view.checks[check], now)
                return (
                  <li
                    key={check}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-2 text-sm backdrop-blur transition-colors duration-200"
                    data-testid="safety-check"
                  >
                    <span>{t.t(`l9.safety.check.${check}`)}</span>
                    <span className="text-xs text-faint">{t.t(checkStateKey(st))}</span>
                    {st === 'done' ? null : (
                      <Button
                        type="button"
                        variant="ghost"
                        disabled={busy}
                        onClick={() => void send({ action: 'check', check }, 'l9.safety.checkDone')}
                      >
                        {t.t('l9.safety.markDone')}
                      </Button>
                    )}
                  </li>
                )
              })}
            </ul>
            <p className="text-xs text-faint">
              {view.canMatchMinors ? t.t('l9.safety.canMatch') : t.t('l9.safety.cannotMatch')}
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-medium">{t.t('l9.safety.report')}</h3>
            <form
              className="flex flex-wrap items-end gap-2"
              onSubmit={(e) => {
                e.preventDefault()
                if (!sessionId.trim() || !other.trim()) return
                void send(
                  {
                    action: 'report',
                    sessionId: sessionId.trim(),
                    other: other.trim(),
                    includeText,
                  },
                  'l9.safety.reported',
                )
              }}
            >
              <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
                {t.t('l9.safety.reportSession')}
                <input
                  value={sessionId}
                  onChange={(e) => setSessionId(e.target.value)}
                  className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                  autoComplete="off"
                />
              </label>
              <label className="min-w-0 flex-1 space-y-1 text-xs text-faint">
                {t.t('l9.safety.reportOther')}
                <input
                  value={other}
                  onChange={(e) => setOther(e.target.value)}
                  className="w-full rounded-xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-3 py-2 text-sm text-current backdrop-blur"
                  autoComplete="off"
                />
              </label>
              <label className="flex items-center gap-2 text-xs text-faint py-0.5 [@media(pointer:coarse)]:min-h-11">
                <input
                  type="checkbox"
                  checked={includeText}
                  onChange={(e) => setIncludeText(e.target.checked)}
                />
                {t.t('l9.safety.reportIncludeText')}
              </label>
              <Button type="submit" disabled={busy || !sessionId.trim() || !other.trim()}>
                {t.t('l9.safety.reportSend')}
              </Button>
            </form>
            <h4 className="text-xs font-semibold text-faint">{t.t('l9.safety.filed')}</h4>
            {view.filed.length === 0 ? (
              <p className="text-sm text-faint">{t.t('l9.safety.filedEmpty')}</p>
            ) : (
              <ul className="space-y-1">
                {view.filed.map((r) => (
                  <li key={`${r.sessionId}-${r.filedAt}`} className="text-sm text-faint">
                    {r.sessionId}
                    {r.resolution ? ` · ${r.resolution}` : ''}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-medium">{t.t('l9.safety.link')}</h3>
            <p className="text-xs text-faint">{t.t('l9.safety.linkIntro')}</p>
            {view.links.length === 0 ? (
              <p className="text-sm text-faint">{t.t('l9.safety.linkEmpty')}</p>
            ) : (
              <ul className="space-y-2">
                {view.links.map((l) => (
                  <li
                    key={l.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-neutral-200 dark:border-white/10 bg-neutral-100 dark:bg-white/5 px-4 py-2 text-sm backdrop-blur"
                    data-testid="guardian-link"
                  >
                    <span className="truncate">{l.id}</span>
                    <Button
                      type="button"
                      variant="ghost"
                      disabled={busy}
                      onClick={() =>
                        void send({ action: 'revoke', linkId: l.id }, 'l9.safety.linkRevoked')
                      }
                    >
                      {t.t('l9.safety.linkRevoke')}
                    </Button>
                  </li>
                ))}
              </ul>
            )}
            <Button
              type="button"
              variant="secondary"
              disabled={busy}
              onClick={() => void send({ action: 'link' }, 'l9.safety.linkMade')}
            >
              {t.t('l9.safety.linkCreate')}
            </Button>
          </div>
        </>
      )}
    </Panel>
  )
}
