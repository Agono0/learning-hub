'use client'

/**
 * The model comparison line inside the fsrs section.
 *
 * The section around it draws its heading, its intro and its personalization badge from the
 * settings read, so a failed `/api/fsrs/optimize` used to leave a section that looked complete and
 * silently dropped the comparison it exists to show. The failure is drawn here instead, next to
 * the weights field it belongs to.
 */
import React from 'react'
import type { UseQueryResult } from '@tanstack/react-query'
import { useAppTranslator } from '@/lib/use-app-translator'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { KeyMetricRow } from '@/components/ui/key-metric-row'
import { formatAppPercent } from '@/lib/format'

export interface FsrsStatus {
  active?: { sampleCount: number; logLoss: number | null; rmse: number | null } | null
  baseline?: { logLoss: number | null } | null
}

export function FsrsComparison({ query }: { query: UseQueryResult<FsrsStatus> }) {
  const { t } = useAppTranslator()
  if (query.isError) {
    return (
      <LocalizedLoadFailure
        error={query.error}
        what={t('failure.what.fsrsComparison')}
        onRetry={() => void query.refetch()}
      />
    )
  }
  const active = query.data?.active
  const baseline = query.data?.baseline
  if (!active || !baseline) return null
  return (
    <KeyMetricRow
      columns={4}
      metrics={[
        {
          label: t('settings.fsrs.metric.spacedTransitions'),
          value: String(active.sampleCount),
        },
        {
          label: t('settings.fsrs.metric.defaultLogLoss'),
          value: baseline.logLoss !== null ? baseline.logLoss.toFixed(4) : '—',
        },
        {
          label: t('settings.fsrs.metric.activeLogLoss'),
          value: active.logLoss !== null ? active.logLoss.toFixed(4) : '—',
        },
        {
          label: t('settings.fsrs.metric.calibrationRmse'),
          value: active.rmse !== null ? formatAppPercent(active.rmse, { fractionDigits: 2 }) : '—',
        },
      ]}
    />
  )
}
