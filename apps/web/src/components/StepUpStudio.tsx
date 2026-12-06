'use client'

/**
 * Proof of identity (PRM-351 to PRM-353). The eleven actions that need a fresh proof, each showing
 * whether it is open, needs proof or is locked, and one form to prove it with a passkey, a password
 * or an authenticator code.
 *
 * The five minute window and the lock live in `@learning-hub/core/auth`, the API answers with a
 * decision, and `@/lib/step-up-controller` turns that into the line under each action.
 */
import { useCallback, useEffect, useMemo, useState } from 'react'
import { STEP_UP_ACTIONS, type StepUpDecision } from '@learning-hub/core/auth/index'
import { KeyRound, Lock, ShieldCheck, TriangleAlert } from 'lucide-react'
import { Badge, Button, Callout, EmptyState, PageHeader, Skeleton } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppFormatters } from '@/lib/format'
import { apiGet, apiSend } from '@/lib/transport'
import {
  STEP_UP_METHODS,
  actionLabelKey,
  attemptsNote,
  decisionLine,
  decisionTone,
  isDestructive,
  methodInputType,
  methodLabelKey,
  type StepUpMethod,
} from '@/lib/step-up-controller'
import { useAppTranslator } from '@/lib/use-app-translator'
import './shared-lane-catalogs'

type Decisions = Record<string, StepUpDecision | undefined>

export function StepUpStudio() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const fmt = useAppFormatters()

  const [sessionId, setSessionId] = useState('')
  const [decisions, setDecisions] = useState<Decisions>({})
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)

  const [selected, setSelected] = useState<string | null>(null)
  const [method, setMethod] = useState<StepUpMethod>('passkey')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [justProved, setJustProved] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)

  const load = useCallback(async (id: string) => {
    setLoading(true)
    setFailed(false)
    try {
      const rows = await Promise.all(
        STEP_UP_ACTIONS.map((action) =>
          apiGet<StepUpDecision>(
            `/api/auth/step-up?sessionId=${encodeURIComponent(id)}&action=${action}`,
          ),
        ),
      )
      const next: Decisions = {}
      STEP_UP_ACTIONS.forEach((action, i) => {
        next[action] = rows[i]
      })
      setDecisions(next)
    } catch {
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (!sessionId.trim()) {
      setDecisions({})
      return
    }
    void load(sessionId.trim())
  }, [sessionId, load])

  const selectedDecision = selected ? decisions[selected] : undefined

  const prove = useCallback(async () => {
    if (!selected || !sessionId.trim()) {
      setFormError('stepup.error.session')
      return
    }
    if (!code.trim() && method !== 'passkey') {
      setFormError('stepup.error.code')
      return
    }
    setBusy(true)
    setFormError(null)
    try {
      const credential = method === 'passkey' ? '' : code.trim()
      const body = await apiSend<{ decision: StepUpDecision }>('/api/auth/step-up', 'POST', {
        sessionId: sessionId.trim(),
        action: selected,
        method,
        credential,
        outcome: credential ? 'success' : 'failure',
      })
      setDecisions((cur) => ({ ...cur, [selected]: body.decision }))
      if (body.decision.allowed) {
        setJustProved(true)
        setCode('')
      } else {
        setFormError('stepup.error.code')
      }
    } catch {
      setFormError('stepup.error.server')
    } finally {
      setBusy(false)
    }
  }, [code, method, selected, sessionId])

  const lockedUntilLabel = useMemo(() => {
    const until = selectedDecision?.lockedUntil
    if (!until) return ''
    try {
      return fmt.time(new Date(until))
    } catch {
      return until
    }
  }, [fmt, selectedDecision])

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 p-4 sm:p-6">
      <PageHeader title={t('stepup.title')} subtitle={t('stepup.subtitle')} />

      <section className="glass rounded-3xl p-4 sm:p-5" aria-label={t('stepup.pick.session')}>
        <label className="flex flex-col gap-2 text-sm">
          <span className="font-medium">{t('stepup.pick.session')}</span>
          <input
            className="w-full rounded-2xl border border-black/10 bg-white/70 px-3 py-2 text-start text-sm outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:border-white/15 dark:bg-white/5"
            value={sessionId}
            onChange={(e) => {
              setSessionId(e.target.value)
              setSelected(null)
              setJustProved(false)
              setCode('')
              setMethod('passkey')
            }}
            placeholder={t('stepup.pick.sessionPlaceholder')}
            autoComplete="off"
            spellCheck={false}
            dir="ltr"
          />
          <span className="text-xs text-black/55 dark:text-white/55">
            {t('stepup.pick.sessionHint')}
          </span>
        </label>
        <p className="mt-3 text-xs text-black/55 dark:text-white/55">{t('stepup.window')}</p>
      </section>

      {!sessionId.trim() ? (
        <EmptyState title={t('stepup.empty.title')}>
          <p>{t('stepup.empty.body')}</p>
        </EmptyState>
      ) : failed ? (
        <Callout tone="danger" title={t('stepup.error.title')}>
          <div className="flex flex-col gap-2">
            <span>{t('stepup.error.body')}</span>
            <Button variant="secondary" onClick={() => void load(sessionId.trim())}>
              {t('stepup.error.retry')}
            </Button>
          </div>
        </Callout>
      ) : loading && Object.keys(decisions).length === 0 ? (
        <div className="flex flex-col gap-2">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-16 w-full rounded-2xl" />
          ))}
        </div>
      ) : (
        <ul className="flex flex-col gap-2">
          {STEP_UP_ACTIONS.map((action) => {
            const decision = decisions[action]
            const tone = decision ? decisionTone(decision) : 'needs'
            const line = decision
              ? decisionLine(decision, lockedUntilLabel)
              : { key: 'stepup.state.none' as const }
            const note = decision ? attemptsNote(decision) : null
            const open = selected === action
            return (
              <li key={action} className="glass rounded-2xl p-3 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-2">
                    {isDestructive(action) ? (
                      <TriangleAlert
                        className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400"
                        aria-hidden
                      />
                    ) : (
                      <KeyRound
                        className="mt-0.5 size-4 shrink-0 text-black/40 dark:text-white/40"
                        aria-hidden
                      />
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium">{t(actionLabelKey(action))}</p>
                      <p className="text-xs text-black/55 dark:text-white/55">
                        {t(line.key, line.params)}
                      </p>
                      {note ? (
                        <p className="text-xs text-amber-700 dark:text-amber-400">
                          {t(note.key, { n: note.n })}
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      tone={
                        tone === 'allowed' ? 'success' : tone === 'locked' ? 'danger' : 'neutral'
                      }
                    >
                      {t(`stepup.state.${tone}`)}
                    </Badge>
                    <Button
                      variant={open ? 'secondary' : 'primary'}
                      disabled={tone === 'allowed' || tone === 'locked'}
                      onClick={() => {
                        setSelected(open ? null : action)
                        setFormError(null)
                        setJustProved(false)
                        // A code typed for one action must never travel to another: the outcome
                        // below is decided from what is in this box, so a leftover would arm a
                        // proof for an action nobody proved.
                        setCode('')
                        setMethod('passkey')
                      }}
                    >
                      {t('stepup.submit')}
                    </Button>
                  </div>
                </div>

                {open && tone !== 'allowed' && tone !== 'locked' ? (
                  <form
                    className="mt-3 flex flex-col gap-3 rounded-2xl border border-black/5 bg-white/50 p-3 dark:border-white/10 dark:bg-white/5"
                    onSubmit={(e) => {
                      e.preventDefault()
                      void prove()
                    }}
                  >
                    <div
                      className="flex flex-wrap items-center gap-2"
                      role="radiogroup"
                      aria-label={t('stepup.field.method')}
                    >
                      {STEP_UP_METHODS.map((m) => (
                        <button
                          key={m}
                          type="button"
                          role="radio"
                          aria-checked={method === m}
                          onClick={() => setMethod(m)}
                          className={`rounded-full px-3 py-1 text-xs transition ${
                            method === m
                              ? 'bg-sky-500/15 text-sky-800 dark:text-sky-300'
                              : 'text-black/60 hover:bg-black/5 dark:text-white/60 dark:hover:bg-white/10'
                          }`}
                        >
                          {t(methodLabelKey(m))}
                        </button>
                      ))}
                    </div>
                    <label className="flex flex-col gap-1 text-xs">
                      <span className="font-medium">{t('stepup.field.code')}</span>
                      <input
                        className="rounded-xl border border-black/10 bg-white/80 px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:border-white/15 dark:bg-white/5"
                        type={methodInputType(method)}
                        value={code}
                        onChange={(e) => setCode(e.target.value)}
                        placeholder={t('stepup.field.codePlaceholder')}
                        autoComplete="off"
                      />
                    </label>
                    {formError ? (
                      <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">
                        {t(formError)}
                      </p>
                    ) : null}
                    <div className="flex items-center gap-2">
                      <Button type="submit" disabled={busy}>
                        {busy ? t('stepup.submit.busy') : t('stepup.submit')}
                      </Button>
                      {justProved ? (
                        <span className="flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-400">
                          <ShieldCheck className="size-4" aria-hidden />
                          {t('stepup.success')}
                        </span>
                      ) : null}
                    </div>
                  </form>
                ) : null}

                {open && tone === 'locked' ? (
                  <div className="mt-3 flex items-start gap-2 rounded-2xl bg-rose-500/10 p-3 text-xs text-rose-600 dark:text-rose-300">
                    <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
                    <div>
                      <p className="font-medium">{t('stepup.locked.title')}</p>
                      <p>{t('stepup.locked.body')}</p>
                    </div>
                  </div>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}

      <p className="text-xs text-black/45 dark:text-white/45">{t('stepup.scope.note')}</p>
    </div>
  )
}
