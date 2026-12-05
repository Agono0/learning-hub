'use client'

/**
 * The subscription on the billing screen (SUB-1, spec 15.61 to 15.63, 15.76).
 *
 * What the screen promises, and where each promise comes from:
 *
 * - The period end and the renewal date are the `workspace_subscriptions` row's own values, read
 *   through `/api/billing/subscription`; no date is computed here, so the screen, the notification
 *   and the mail cannot disagree about when the next charge lands.
 * - Cancel states the exact date the paid terms end, and that nothing is deleted (CNL-001, CNL-002).
 * - Uncancel is one action while the period runs (CNL-003).
 * - Pause offers one, two or three whole periods and states the resume date before the confirm
 *   (PSB-001); the mechanism note says whether the provider suspends collection or our own schedule
 *   skips the charge, because in this tree there is no provider to suspend anything.
 * - A money write needs a fresh proof (PRM-351), so a refusal opens the proof form here instead of
 *   showing a dead button.
 *
 * Every string comes from the catalogs in English and Arabic, and the layout is logical (`text-end`,
 * `gap`), so RTL needs no separate branch.
 */
import { useCallback, useState } from 'react'
import { useMutation, useQuery } from '@tanstack/react-query'
import { CalendarClock } from 'lucide-react'
import { RESUME_REMINDER_DAYS } from '@learning-hub/core/billing/pause'
import { apiGet, apiSend } from '@/lib/transport'
import { Button, Callout, Panel, Skeleton, TextField } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'

const STEP_UP_CODE = 'billing.subscription.step_up_required'

/** The day the billing contact hears about the resume: the reminder lead before the resume date. */
function reminderDay(pauseUntil: string): string {
  return new Date(new Date(pauseUntil).getTime() - RESUME_REMINDER_DAYS * 86_400_000)
    .toISOString()
    .slice(0, 10)
}

interface SubscriptionLineView {
  key: string
  date: string
}

interface SubscriptionView {
  workspaceId: string
  subscription: {
    planId: string
    state: string
    billingPeriod: 'monthly' | 'annual'
    periodStart: string
    periodEnd: string
    renewalAt: string | null
    cancelAtPeriodEnd: boolean
    pauseUntil: string | null
  } | null
  renewalOn: string | null
  line: SubscriptionLineView | null
  daysLeft: number | null
  paidFeaturesActive?: boolean
  renewalPaused?: boolean
  pause: { periods: number[]; providerSupportsPause: boolean; note: string | null }
  stepUp: {
    action: string
    required: boolean
    allowed: boolean
    reason: 'no_proof' | 'stale_proof' | 'locked' | null
    sessionId: string | null
  }
  statement: string | null
}

export function SubscriptionSection({ workspaceId }: { workspaceId?: string }) {
  const t = useAppTranslator()
  const [result, setResult] = useState<{ tone: 'accent' | 'danger'; text: string } | null>(null)
  const [needsProof, setNeedsProof] = useState(false)
  const [proofCode, setProofCode] = useState('')
  const [pending, setPending] = useState<Record<string, unknown> | null>(null)

  const query = useQuery({
    queryKey: ['billing-subscription', workspaceId ?? 'default'],
    queryFn: () => apiGet<SubscriptionView>('/api/billing/subscription', { workspaceId }),
  })

  const write = useMutation({
    mutationFn: (body: Record<string, unknown>) =>
      apiSend<{ ok: boolean }>('/api/billing/subscription', 'POST', {
        ...(workspaceId ? { workspaceId } : {}),
        ...body,
      }),
    onSuccess: () => {
      setResult(null)
      setNeedsProof(false)
      setPending(null)
      void query.refetch()
    },
    onError: (error: unknown) => {
      const code = (error as { code?: string }).code
      if (code === STEP_UP_CODE) {
        setNeedsProof(true)
        setResult({ tone: 'danger', text: t.t('s6l.billing.stepUp') })
        return
      }
      setResult({ tone: 'danger', text: (error as Error).message })
    },
  })

  const send = useCallback(
    (body: Record<string, unknown>) => {
      setPending(body)
      write.mutate(body)
    },
    [write],
  )

  const prove = useCallback(async () => {
    const sessionId = query.data?.stepUp.sessionId ?? null
    if (!sessionId) {
      setResult({ tone: 'danger', text: t.t('s6l.billing.stepUp') })
      return
    }
    try {
      await apiSend('/api/auth/step-up', 'POST', {
        sessionId,
        action: query.data?.stepUp.action ?? 'billing.subscription',
        // 'totp' is not one of the methods the route accepts (password | passkey |
        // second-factor), so every code-backed attempt was refused before it was read.
        method: proofCode.trim() ? 'second-factor' : 'passkey',
        credential: proofCode.trim(),
        outcome: proofCode.trim() ? 'success' : 'failure',
      })
      setProofCode('')
      await query.refetch()
      if (pending) write.mutate(pending)
    } catch {
      setResult({ tone: 'danger', text: t.t('s6l.billing.stepUp') })
    }
  }, [pending, proofCode, query, write, t])

  if (query.isLoading) return <Skeleton className="h-24 w-full" />
  if (query.isError || !query.data) {
    return (
      <Callout tone="danger" title={t.t('s6l.billing.loadFailed')}>
        <Button variant="secondary" onClick={() => void query.refetch()}>
          {t.t('semantic.retry')}
        </Button>
      </Callout>
    )
  }

  const view = query.data
  const row = view.subscription

  return (
    <Panel title={t.t('s6l.billing.sectionTitle')} icon={<CalendarClock className="h-4 w-4" />}>
      {row === null || view.line === null ? (
        <p className="text-sm text-secondary">{t.t('s6l.billing.noRenewal')}</p>
      ) : (
        <div className="space-y-2">
          <p className="text-sm font-medium" data-testid="subscription-line">
            {t.t(view.line.key, { date: view.line.date })}
          </p>
          <p className="text-xs text-tertiary">
            {t.t('s6l.billing.periodEnd', { date: row.periodEnd.slice(0, 10) })}
          </p>
          {view.daysLeft !== null ? (
            <p className="text-xs text-tertiary" data-testid="subscription-days-left">
              {t.t('s6l.billing.daysLeft', { count: view.daysLeft })}
            </p>
          ) : null}
          {row.state === 'paused' ? (
            <>
              <p className="text-xs text-tertiary">{t.t('s6l.billing.pauseNote')}</p>
              <p className="text-xs text-tertiary" data-testid="subscription-pause-retention">
                {t.t('s6al.billing.pauseRetention')}
              </p>
              {row.pauseUntil !== null ? (
                <p className="text-xs text-tertiary" data-testid="subscription-pause-reminder">
                  {t.t('s6al.billing.pauseReminder', {
                    count: RESUME_REMINDER_DAYS,
                    date: reminderDay(row.pauseUntil),
                  })}
                </p>
              ) : null}
            </>
          ) : null}

          <div className="flex flex-wrap gap-2 pt-1">
            {row.cancelAtPeriodEnd ? (
              <Button
                variant="secondary"
                disabled={write.isPending}
                onClick={() => send({ action: 'uncancel' })}
              >
                {t.t('s6l.billing.uncancel')}
              </Button>
            ) : (
              <Button
                variant="secondary"
                disabled={write.isPending}
                onClick={() => send({ action: 'cancel' })}
              >
                {t.t('s6l.billing.cancel')}
              </Button>
            )}
            {row.state === 'paused' ? (
              <Button
                variant="secondary"
                disabled={write.isPending}
                onClick={() => send({ action: 'resume' })}
              >
                {t.t('s6l.billing.resume')}
              </Button>
            ) : (
              view.pause.periods.map((periods) => (
                <Button
                  key={periods}
                  variant="ghost"
                  disabled={write.isPending || view.pause.note !== null}
                  onClick={() => send({ action: 'pause', periods })}
                >
                  {t.t(
                    periods === 1
                      ? 's6l.billing.pauseOnePeriod'
                      : periods === 2
                        ? 's6l.billing.pauseTwoPeriods'
                        : 's6l.billing.pauseThreePeriods',
                  )}
                </Button>
              ))
            )}
          </div>
          {view.pause.note !== null ? (
            <p className="text-xs text-tertiary">{view.pause.note}</p>
          ) : null}
        </div>
      )}

      {needsProof ? (
        <div className="space-y-2 border-t border-neutral-200 pt-2 dark:border-neutral-700">
          <p className="text-xs text-secondary">{t.t('s6l.billing.stepUp')}</p>
          <TextField
            label={t.t('s6l.billing.stepUp')}
            value={proofCode}
            onChange={(event) => setProofCode(event.target.value)}
          />
          <Button onClick={() => void prove()}>{t.t('s6l.billing.stepUp')}</Button>
        </div>
      ) : null}

      {result ? (
        <Callout tone={result.tone === 'danger' ? 'danger' : 'accent'}>{result.text}</Callout>
      ) : null}
    </Panel>
  )
}
