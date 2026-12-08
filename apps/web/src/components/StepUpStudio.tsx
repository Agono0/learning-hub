'use client'

/**
 * Proof of identity (PRM-351 to PRM-353, and the password from #8506). Every action in
 * STEP_UP_ACTIONS, each showing whether it is open, needs proof or is locked, and a password field
 * on the rows that need one.
 *
 * The password is set out of band, by `learning-hub auth password`, because setting it is the act
 * that would need a proof. This screen only spends one: the password goes to
 * `POST /api/auth/step-up`, which compares it against the scrypt hash on file and, when it matches,
 * records a five minute proof for that one action. A wrong password costs one of three attempts
 * before the action locks for half an hour, so the sentence the route answers with is shown as it
 * comes rather than rewritten here: the attempts left and the lock time are the server's answer.
 *
 * The five minute window and the lock live in `@learning-hub/core/auth`, the API answers with a
 * decision, and `@/lib/step-up-controller` turns that into the line under each action.
 */
import { useCallback, useEffect, useRef, useState } from 'react'
import { STEP_UP_ACTIONS, type StepUpDecision } from '@learning-hub/core/auth/index'
import { KeyRound, Lock, TriangleAlert } from 'lucide-react'
import { Badge, Button, Callout, EmptyState, PageHeader, Skeleton } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppFormatters } from '@/lib/format'
import { apiGet, apiSend } from '@/lib/transport'
import {
  actionLabelKey,
  attemptsNote,
  decisionLine,
  decisionTone,
  isDestructive,
} from '@/lib/step-up-controller'
import { useAppTranslator } from '@/lib/use-app-translator'
import { GlassPanel } from '@/components/ui/glass-panel'
import '@/ui/lane-catalogs/subsets/src-components--l20-billing'
import '@/ui/lane-catalogs/subsets/src-components--l5-security-vault'

type Decisions = Record<string, StepUpDecision | undefined>

/** Quiet time after the last keystroke before the session id is read (one batch per action). */
export const SESSION_READ_DELAY_MS = 400

export function StepUpStudio() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const fmt = useAppFormatters()

  const [sessionId, setSessionId] = useState('')
  const [decisions, setDecisions] = useState<Decisions>({})
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)

  const [selected, setSelected] = useState<string | null>(null)
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [note, setNote] = useState<string | null>(null)

  // The id the screen is waiting on: a slow answer for an id the reader has since changed is dropped.
  const latest = useRef('')

  const load = useCallback(async (id: string) => {
    latest.current = id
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
      if (latest.current !== id) return
      setDecisions(next)
    } catch {
      if (latest.current === id) setFailed(true)
    } finally {
      if (latest.current === id) setLoading(false)
    }
  }, [])

  useEffect(() => {
    const id = sessionId.trim()
    latest.current = id
    if (!id) {
      setDecisions({})
      setLoading(false)
      return
    }
    // One GET per action goes out for every id that is read, so the id is read once typing stops,
    // not once per keystroke.
    const timer = setTimeout(() => void load(id), SESSION_READ_DELAY_MS)
    return () => clearTimeout(timer)
  }, [sessionId, load])

  // One proof, one action, five minutes. The password is dropped after the attempt whether it worked
  // or not, and the list is re-read either way: the attempts left and the lock time are the server's
  // answer, so a screen that guessed them would be wrong exactly when it mattered.
  const prove = useCallback(
    async (action: string) => {
      const id = sessionId.trim()
      if (!id || password.length === 0) return
      setBusy(action)
      setNote(null)
      try {
        await apiSend('/api/auth/step-up', 'POST', { sessionId: id, action, password })
        setPassword('')
        setSelected(null)
      } catch (err) {
        setNote((err as Error).message)
      } finally {
        setBusy(null)
        void load(id)
      }
    },
    [sessionId, password, load],
  )

  // Each row names its own lock time; a shared label would print the open row's time on every row.
  const lockedUntilLabel = (decision: StepUpDecision | undefined): string => {
    const until = decision?.lockedUntil
    if (!until) return ''
    try {
      return fmt.time(new Date(until))
    } catch {
      return until
    }
  }

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-5 p-4 sm:p-6">
      <PageHeader title={t('stepup.title')} subtitle={t('stepup.subtitle')} />

      <GlassPanel
        as="section"
        radius={24}
        className="p-4 sm:p-5"
        aria-label={t('stepup.pick.session')}
      >
        <label className="flex flex-col gap-2 text-sm">
          <span className="font-medium">{t('stepup.pick.session')}</span>
          <input
            className="w-full rounded-2xl border border-black/10 bg-white/70 px-3 py-2 text-start text-sm outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:border-white/15 dark:bg-white/5"
            value={sessionId}
            onChange={(e) => {
              setSessionId(e.target.value)
              setSelected(null)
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
      </GlassPanel>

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
              ? decisionLine(decision, lockedUntilLabel(decision))
              : { key: 'stepup.state.none' as const }
            const note = decision ? attemptsNote(decision) : null
            const open = selected === action
            return (
              <GlassPanel as="li" key={action} radius={16} className="p-3 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-2">
                    {isDestructive(action) ? (
                      <TriangleAlert
                        className="mt-0.5 size-4 shrink-0 text-status-warning-text"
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
                        <p className="text-xs text-status-warning-text">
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
                      disabled={tone === 'allowed'}
                      onClick={() => {
                        setSelected(open ? null : action)
                      }}
                    >
                      {t('stepup.submit')}
                    </Button>
                  </div>
                </div>

                {open && tone !== 'allowed' && tone !== 'locked' ? (
                  <form
                    className="mt-3 flex flex-col gap-2 rounded-2xl border border-black/10 p-3 dark:border-white/15"
                    onSubmit={(e) => {
                      e.preventDefault()
                      void prove(action)
                    }}
                  >
                    <label className="flex flex-col gap-1 text-xs">
                      <span className="font-medium">{t('stepup.method.password')}</span>
                      <input
                        type="password"
                        autoComplete="current-password"
                        dir="ltr"
                        className="w-full rounded-2xl border border-black/10 bg-white/70 px-3 py-2 text-start text-sm outline-none focus-visible:ring-2 focus-visible:ring-sky-400 dark:border-white/15 dark:bg-white/5"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value)
                          setNote(null)
                        }}
                      />
                    </label>
                    {note ? (
                      <p role="alert" className="text-xs text-danger-text">
                        {note}
                      </p>
                    ) : null}
                    <Button
                      type="submit"
                      variant="primary"
                      loading={busy === action}
                      disabled={password.length === 0}
                    >
                      {t('stepup.submit')}
                    </Button>
                  </form>
                ) : null}

                {open && tone === 'locked' ? (
                  <div className="mt-3 flex items-start gap-2 rounded-2xl bg-rose-500/10 p-3 text-xs text-danger-text">
                    <Lock className="mt-0.5 size-4 shrink-0" aria-hidden />
                    <div>
                      <p className="font-medium">{t('stepup.locked.title')}</p>
                      <p>{t('stepup.locked.body')}</p>
                    </div>
                  </div>
                ) : null}
              </GlassPanel>
            )
          })}
        </ul>
      )}

      <p className="text-xs text-black/45 dark:text-white/45">{t('stepup.scope.note')}</p>
    </div>
  )
}
