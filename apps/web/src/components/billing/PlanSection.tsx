'use client'

/**
 * The plan section (PLC-001..003 spec 15.36, QCT-001 spec 15.109, PSL-001 spec 15.111).
 *
 * Every metered limit with the number it has reached and the one sentence that says what counts toward
 * it. The sentence is `usage/start-line`'s own answer, so the help text and the meter cannot disagree;
 * a limit with no sentence is shown as a gap instead of being quietly left blank. The content-size unit
 * and the sentence a person reads at the cap come from `plans/size-limit`, the module the write path
 * uses, so no screen speaks bytes while another speaks characters.
 *
 * The ask and the decision are not here: `PlanChangeSection` is the one surface for a plan change, and it
 * is the one that puts the price in front of the owner before they act. Two surfaces for one decision
 * would let the same ask be sent twice, so this section keeps the meters and the plan and nothing else.
 */
import { useCallback, useEffect, useState } from 'react'
import { createTranslator } from '@learning-hub/core'
import { Badge, Callout, EmptyState, Skeleton } from '@/ui'
import { useStoredSetting } from '@/lib/settings-store'
import { apiGet } from '@/lib/transport'
import { formatAppDateTime } from '@/lib/format'
import { useBillingWorkspace } from './useBillingWorkspace'

interface MeterRow {
  limitKey: string
  unit: string
  countingRule: string
  windowStart: string
  cap: number | null
  used: number | null
  measured: boolean
  remaining: number | null
  atCap: boolean
  startLine: string | null
  limitNote: string | null
}

interface PlanRequestRow {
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

interface PlansPayload {
  plan: { plan: string; source: string; resolvedAt: string; warnings: string[] }
  meters: MeterRow[]
  metersWithoutStartLine: string[]
  apiCountingLines: string[]
  sizeLimit: {
    unit: string
    imageAllowanceChars: number
    indicatorFrom: number
    capCharacters: number | null
    refusalAtCap: string | null
  }
  canDecide: boolean
  requests: PlanRequestRow[]
  plans: string[]
}

export function PlanSection({ locale: fixedLocale }: { locale?: string }) {
  const stored = useStoredSetting<string>('language.locale')
  const locale = fixedLocale ?? stored
  const { t } = createTranslator(locale)
  const { workspaceId, error: workspaceError } = useBillingWorkspace()

  const [data, setData] = useState<PlansPayload | null>(null)
  const [failed, setFailed] = useState<string | null>(null)

  const load = useCallback(() => {
    if (!workspaceId) return
    apiGet<PlansPayload>('/api/billing/plans', {
      workspaceId,
      locale: locale === 'ar' ? 'ar' : 'en',
    })
      .then((body) => {
        setData(body)
        setFailed(null)
      })
      .catch((err: Error) => setFailed(err.message))
  }, [workspaceId, locale])

  useEffect(() => {
    load()
  }, [load])

  if (workspaceError || failed) {
    return (
      <section className="card p-4" aria-labelledby="billing-c5b-plan-error">
        <h2 id="billing-c5b-plan-error" className="text-lg font-semibold text-strong">
          {t('billing.c5b.plan.heading')}
        </h2>
        <EmptyState title={t('billing.c5b.plan.heading')}>
          {t('billing.c5b.error.load', { message: workspaceError ?? failed ?? '' })}
        </EmptyState>
      </section>
    )
  }

  if (!data) {
    return (
      <section className="card space-y-3 p-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-32 w-full" />
      </section>
    )
  }

  return (
    <section className="card space-y-4 p-4" aria-labelledby="billing-c5b-plan">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 id="billing-c5b-plan" className="text-lg font-semibold text-strong">
          {t('billing.c5b.plan.heading')}
        </h2>
        <Badge tone={data.plan.plan === 'free' ? 'neutral' : 'success'}>{data.plan.plan}</Badge>
      </div>
      <p className="text-sm text-secondary">{t('billing.c5b.plan.body')}</p>
      <p className="text-xs text-tertiary">
        {t('billing.c5b.plan.source', {
          source: data.plan.source,
          at: formatAppDateTime(new Date(data.plan.resolvedAt), { dateStyle: 'medium', timeStyle: 'short' }),
        })}
      </p>

      {/* Four columns of prose do not fit 360: the card scrolls its table rather than squeezing it. */}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[34rem] text-sm">
        <thead>
          <tr className="text-start text-xs text-tertiary">
            <th className="text-start">{t('billing.c5b.plan.limit')}</th>
            <th className="text-start">{t('billing.c5b.plan.used')}</th>
            <th className="text-start">{t('billing.c5b.plan.remaining')}</th>
            <th className="text-start">{t('billing.c5b.plan.startLine')}</th>
          </tr>
        </thead>
        <tbody>
          {data.meters.map((row) => (
            <tr key={row.limitKey} className="border-t border-subtle align-top">
              <td className="py-2 font-medium text-strong">
                {row.limitKey}
                <span className="block text-xs text-tertiary">{row.unit}</span>
              </td>
              <td className="py-2 text-secondary">
                {row.measured && row.used !== null ? row.used : t('billing.c5b.plan.unmeasured')}
                {row.cap !== null ? ` / ${row.cap}` : ''}
              </td>
              <td className="py-2 text-secondary">
                {row.remaining === null ? '—' : row.remaining}
                {row.atCap ? (
                  <Badge tone="warning" className="ms-2">
                    {t('billing.plan.atCap')}
                  </Badge>
                ) : null}
              </td>
              <td className="py-2 text-xs text-secondary">
                {row.startLine ?? (
                  <span className="text-tertiary">{t('billing.plan.noCountingLine')}</span>
                )}
              </td>
            </tr>
          ))}
          </tbody>
        </table>
      </div>

      {data.metersWithoutStartLine.length > 0 ? (
        <Callout tone="warning">
          {t('billing.c5b.plan.noStartLine', { keys: data.metersWithoutStartLine.join(', ') })}
        </Callout>
      ) : null}

      <div className="space-y-1">
        <h3 className="text-sm font-semibold text-strong">{t('billing.c5b.plan.size.heading')}</h3>
        <p className="text-xs text-secondary">
          {t('billing.c5b.plan.size.body', {
            unit: data.sizeLimit.unit,
            imageChars: data.sizeLimit.imageAllowanceChars.toLocaleString(locale),
          })}
        </p>
        <p className="text-xs text-secondary">
          {data.sizeLimit.refusalAtCap
            ? t('billing.c5b.plan.size.refusal', { message: data.sizeLimit.refusalAtCap })
            : t('billing.c5b.plan.size.noCap')}
        </p>
      </div>

    </section>
  )
}
