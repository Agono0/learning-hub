'use client'

/**
 * The named state for a refused request: "the limit on AI requests is used up", with the numbers and
 * the date it resets, and a way to the usage section. The AI gate throws `plan.limit.exceeded` with
 * the limit key, the usage, the limit and the reset instant; a screen that catches a failed request
 * hands the error here, and gets null back for any other failure so its own error path still runs.
 */
import Link from 'next/link'
import { planLimitRefusal } from '@learning-hub/core/billing/usage-rows'
import { Callout } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import { useBillingFormat } from './billing-format'
import './billing-lane-catalogs'

export function PlanLimitNotice({ error }: { error: unknown }) {
  const { t } = useAppTranslator()
  const format = useBillingFormat()
  const refusal = planLimitRefusal(error)
  if (refusal === null) return null
  const nameKey = `billing.usage.meter.${refusal.limitKey}`
  const named = t(nameKey)
  const name = named === nameKey ? refusal.limitKey : named
  return (
    <Callout tone="warning" title={t('billing.usage.exceeded.title', { name })}>
      <p>
        {t('billing.usage.exceeded.body', {
          used: format.number(refusal.usage),
          limit: format.number(refusal.limit),
        })}{' '}
        {refusal.resetAt === null
          ? t('billing.usage.exceeded.no-reset')
          : t('billing.usage.exceeded.resets', { date: format.day(refusal.resetAt) })}
      </p>
      <p className="mt-1">
        <Link href="/billing#usage" className="underline">
          {t('billing.usage.exceeded.see-usage')}
        </Link>
      </p>
    </Callout>
  )
}
