'use client'

/**
 * CopiedPlansList / CopiedPlansPanel: the plans this account has copied from a share (PLN-232).
 *
 * Shown under the shared plan right after a copy, so the reader sees that the copy exists, what
 * it holds and that it is theirs. The list is pure (rows in, markup out) so the render test can
 * put both locales through `react-dom/server`.
 */
import React from 'react'
import { useQuery } from '@tanstack/react-query'
import type { CopiedPlan } from '@learning-hub/core/share/plan-view'
import { Badge, Panel } from '@/ui'
import { apiGet } from '@/lib/transport'
import { useAppTranslator } from '@/lib/use-app-translator'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'

export function CopiedPlansList({
  plans,
  locale,
}: {
  plans: CopiedPlan[]
  locale?: string | null
}) {
  const { t, dir } = useAppTranslator(locale ?? undefined)
  return (
    <div dir={dir} className="mx-auto max-w-xl p-4 pt-0" data-testid="copied-plans">
      <Panel title={t('planShare.copy.listTitle')}>
        {plans.length === 0 ? (
          <p className="text-sm text-tertiary">{t('planShare.copy.listEmpty')}</p>
        ) : (
          <ul className="space-y-2">
            {plans.map((plan) => (
              <li key={plan.id} className="space-y-0.5 text-sm">
                <p dir="auto" className="font-medium">
                  {plan.title || t('planShare.copy.untitled')}
                </p>
                {plan.courseName ? (
                  <p dir="auto" className="text-secondary">
                    {plan.courseName}
                  </p>
                ) : null}
                <p className="flex flex-wrap gap-1">
                  <Badge tone="neutral">
                    {t('planShare.copy.blockCount', { count: plan.blocks.length })}
                  </Badge>
                  {plan.examDate ? <Badge tone="neutral">{plan.examDate}</Badge> : null}
                </p>
              </li>
            ))}
          </ul>
        )}
      </Panel>
    </div>
  )
}

export function CopiedPlansPanel() {
  const { t } = useAppTranslator()
  const { data, isError, error, refetch } = useQuery<{ plans: CopiedPlan[] }>({
    queryKey: ['plan-copies'],
    queryFn: () => apiGet<{ plans: CopiedPlan[] }>('/api/share/plan/copy'),
  })
  if (isError) {
    return (
      <LocalizedLoadFailure
        error={error}
        what={t('failure.what.copiedPlans')}
        onRetry={() => void refetch()}
      />
    )
  }
  return data ? <CopiedPlansList plans={data.plans} /> : null
}
