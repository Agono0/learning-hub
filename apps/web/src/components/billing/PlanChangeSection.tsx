'use client'

/**
 * The plan-change section of /settings/billing (unit C5, spec 15.36 PLC-001 to PLC-003).
 *
 * The plan section above lists the meters and lets a member ask. This section is the ask with the money
 * facts the owner needs before deciding: the limit that fired, the plan that lifts it, the price
 * difference read from this workspace's own billing profile, and the sentence that says the price is the
 * current one and can change before they act (rule 5). It also states where an ask goes: the owners, and
 * the billing contact when there is one, as a task in their list (rule 3).
 *
 * The rules themselves are `billing/plan-change-request`'s, reached through `/api/billing/plan-change`.
 * The limit list comes from the plan section's own route so the two cannot name different limits.
 */
import { useCallback, useEffect, useState } from 'react'
import { createTranslator } from '@learning-hub/core'
import { Badge, Button, EmptyState, SelectField, Skeleton, TextField } from '@/ui'
import { formatAppDate, formatAppMoney } from '@/lib/format'
import { useStoredSetting } from '@/lib/settings-store'
import { apiGet, apiSend } from '@/lib/transport'
import { useBillingWorkspace } from './useBillingWorkspace'

interface AskRequest {
  id: string
  memberId: string
  limitKey: string
  reason: string
  planTo: string
  state: string
  createdAt: string
  expiresAt: string
  decisionNote: string | null
}

interface PriceFacts {
  currency: string | null
  priceDifferenceMinor: number | null
  prorationMinor: number | null
  nextInvoiceDate: string | null
}

interface AskRow {
  request: AskRequest
  facts: PriceFacts
  priceNotice: { key: string; text: string }
}

interface PlanChangePayload {
  roles: { canAsk: readonly string[]; canApprove: readonly string[] }
  canDecide: boolean
  copy: { toMember: string; toOwner: string }
  asks: AskRow[]
}

interface PlansPayload {
  meters: { limitKey: string }[]
  plans: string[]
}

function priceAmount(facts: PriceFacts): string | null {
  if (facts.priceDifferenceMinor === null) return null
  return formatAppMoney(facts.priceDifferenceMinor, facts.currency ?? '', facts.currencyExponent)
}

export function PlanChangeSection({ locale: fixedLocale }: { locale?: string }) {
  const stored = useStoredSetting<string>('language.locale')
  const locale = fixedLocale ?? stored
  const { t } = createTranslator(locale)
  const { workspaceId, error: workspaceError } = useBillingWorkspace()

  const [data, setData] = useState<PlanChangePayload | null>(null)
  const [limits, setLimits] = useState<string[]>([])
  const [plans, setPlans] = useState<string[]>([])
  const [failed, setFailed] = useState<string | null>(null)
  const [busy, setBusy] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const [limitKey, setLimitKey] = useState('')
  const [planTo, setPlanTo] = useState('paid')
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')

  const load = useCallback(() => {
    if (!workspaceId) return
    Promise.all([
      apiGet<PlanChangePayload>('/api/billing/plan-change', { workspaceId }),
      apiGet<PlansPayload>('/api/billing/plans', {
        workspaceId,
        locale: locale === 'ar' ? 'ar' : 'en',
      }),
    ])
      .then(([change, plan]) => {
        setData(change)
        setLimits(plan.meters.map((m) => m.limitKey))
        setPlans(plan.plans)
        setLimitKey((current) => current || (plan.meters[0]?.limitKey ?? ''))
        setPlanTo((current) => (plan.plans.includes(current) ? current : (plan.plans[0] ?? 'paid')))
        setFailed(null)
      })
      .catch((err: Error) => setFailed(err.message))
  }, [workspaceId, locale])

  useEffect(() => {
    load()
  }, [load, reloadKey])

  const act = useCallback(async (key: string, body: unknown, done: string) => {
    setBusy(key)
    setNotice(null)
    try {
      await apiSend('/api/billing/plan-change', 'POST', body)
      setNotice(done)
      setReloadKey((k) => k + 1)
    } catch (err) {
      setNotice((err as Error).message)
    } finally {
      setBusy(null)
    }
  }, [])

  if (workspaceError || failed) {
    return (
      <section className="card p-4" aria-labelledby="billing-c5bpc-error">
        <h2 id="billing-c5bpc-error" className="text-lg font-semibold text-strong">
          {t('billing.c5bpc.heading')}
        </h2>
        <EmptyState title={t('billing.c5bpc.heading')}>
          {t('billing.c5bpc.error.load', { message: workspaceError ?? failed ?? '' })}
        </EmptyState>
      </section>
    )
  }

  if (!data) {
    return (
      <section className="card space-y-2 p-4" aria-busy="true">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-4 w-full" />
        <Skeleton className="h-4 w-2/3" />
      </section>
    )
  }

  return (
    <section className="card space-y-4 p-4" aria-labelledby="billing-c5bpc-heading">
      <div>
        <h2 id="billing-c5bpc-heading" className="text-lg font-semibold text-strong">
          {t('billing.c5bpc.heading')}
        </h2>
        <p className="mt-1 text-xs text-secondary">{t('billing.c5bpc.body')}</p>
      </div>

      <div className="space-y-2">
        <h3 className="text-sm font-semibold text-strong">{t('billing.c5bpc.asks.heading')}</h3>
        {data.asks.length === 0 ? (
          <p className="text-xs text-tertiary">{t('billing.c5bpc.asks.empty')}</p>
        ) : (
          <ul className="space-y-2">
            {data.asks.map(({ request, facts, priceNotice }) => {
              const amount = priceAmount(facts)
              return (
                <li key={request.id} className="rounded border border-subtle p-3 text-sm">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={request.state === 'open' ? 'accent' : 'neutral'}>
                      {request.state}
                    </Badge>
                    <span className="text-xs text-tertiary">
                      {t('billing.c5bpc.asks.limit')}: {request.limitKey}
                    </span>
                    <span className="text-xs text-tertiary">
                      {t('billing.c5bpc.asks.to')}: {request.planTo}
                    </span>
                    <span className="text-xs text-tertiary">
                      {t('billing.c5bpc.asks.expires', {
                        date: formatAppDate(new Date(request.expiresAt), {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        }),
                      })}
                    </span>
                  </div>
                  <p className="mt-1 text-secondary">{request.reason}</p>
                  <p className="mt-1 text-xs text-secondary">
                    {amount === null || facts.currency === null
                      ? t('billing.c5bpc.price.unknown')
                      : t('billing.c5bpc.price.difference', {
                          amount,
                          currency: facts.currency,
                        })}
                  </p>
                  <p className="text-xs text-tertiary">{priceNotice.text}</p>
                  {request.decisionNote ? (
                    <p className="text-xs text-tertiary">{request.decisionNote}</p>
                  ) : null}
                  {data.canDecide && request.state === 'open' ? (
                    <div className="mt-2 space-y-2">
                      <TextField
                        label={t('billing.c5bpc.decide.note')}
                        value={note}
                        onChange={(e) => setNote(e.target.value)}
                      />
                      <div className="flex gap-2">
                        <Button
                          disabled={busy !== null}
                          onClick={() =>
                            act(
                              `approve-${request.id}`,
                              {
                                action: 'decide',
                                workspaceId,
                                requestId: request.id,
                                approve: true,
                                ...(note.trim() === '' ? {} : { note }),
                              },
                              t('billing.c5bpc.decide.done'),
                            )
                          }
                        >
                          {t('billing.c5bpc.decide.approve')}
                        </Button>
                        <Button
                          variant="secondary"
                          disabled={busy !== null || note.trim() === ''}
                          onClick={() =>
                            act(
                              `decline-${request.id}`,
                              {
                                action: 'decide',
                                workspaceId,
                                requestId: request.id,
                                approve: false,
                                note,
                              },
                              t('billing.c5bpc.decide.done'),
                            )
                          }
                        >
                          {t('billing.c5bpc.decide.decline')}
                        </Button>
                      </div>
                    </div>
                  ) : null}
                </li>
              )
            })}
          </ul>
        )}
        {notice ? <p className="text-xs text-secondary">{notice}</p> : null}
      </div>

      {!data.canDecide ? (
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-strong">{t('billing.c5bpc.ask.heading')}</h3>
          <p className="text-xs text-secondary">{t('billing.c5bpc.ask.body')}</p>
          <SelectField
            label={t('billing.c5bpc.ask.limit')}
            value={limitKey}
            onChange={(e) => setLimitKey(e.target.value)}
          >
            {limits.map((key) => (
              <option key={key} value={key}>
                {key}
              </option>
            ))}
          </SelectField>
          <SelectField
            label={t('billing.c5bpc.ask.plan')}
            value={planTo}
            onChange={(e) => setPlanTo(e.target.value)}
          >
            {plans.map((plan) => (
              <option key={plan} value={plan}>
                {plan}
              </option>
            ))}
          </SelectField>
          <TextField
            label={t('billing.c5bpc.ask.reason')}
            value={reason}
            onChange={(e) => setReason(e.target.value)}
          />
          <Button
            disabled={busy !== null || limitKey === '' || reason.trim() === ''}
            onClick={() =>
              act(
                'ask',
                { action: 'ask', workspaceId, limitKey, planTo, reason },
                t('billing.c5bpc.ask.sent'),
              )
            }
          >
            {t('billing.c5bpc.ask.send')}
          </Button>
          <p className="text-xs text-tertiary">{t('billing.c5bpc.delivery')}</p>
        </div>
      ) : null}
    </section>
  )
}
