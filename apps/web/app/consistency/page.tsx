'use client'

/**
 * /consistency — the streak, day by day (PLN-242).
 *
 * Reachable from the Metrics screen, which is the app's progress hub. The page
 * only fetches: every rule that decides what a day was lives in
 * `packages/core/src/goals/streak-rules.ts`, and the read lives in
 * `GET /api/analytics/consistency`.
 */
import React from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { ArrowLeft, Flame } from 'lucide-react'
import { apiGet } from '@/lib/transport'
import { Button, Callout, PageHeader, Skeleton } from '@/ui'
import { ConsistencyView, type ConsistencyReport } from '@/components/consistency/ConsistencyView'
import { useConsistencyCopy } from '@/components/consistency/copy'
import { MotionSurface } from '@/motion'
import './consistency-lane-catalogs'
import { loadFailureText } from '@/lib/load-failure'

export default function ConsistencyPage() {
  const { t } = useConsistencyCopy()
  const q = useQuery({
    queryKey: ['consistency'],
    queryFn: () =>
      apiGet<ConsistencyReport>(
        `/api/analytics/consistency?tzOffset=${new Date().getTimezoneOffset()}`,
      ),
  })

  if (q.isError) {
    return (
      <div className="space-y-4">
        <PageHeader
          icon={<Flame className="h-6 w-6 text-indigo-400" />}
          title={t('consistency.title')}
          subtitle={t('consistency.subtitle')}
        />
        <Callout tone="danger" title={t('consistency.error')}>
          <div className="mt-1 flex items-center gap-3">
            <span>{loadFailureText(q.error, 'failure.what.consistency')}</span>
            <Button variant="secondary" onClick={() => void q.refetch()}>
              {t('consistency.retry')}
            </Button>
          </div>
        </Callout>
        <Link href="/metrics" className="btn-ghost w-fit">
          <ArrowLeft aria-hidden className="h-4 w-4 rtl:-scale-x-100" />
          Back to Metrics
        </Link>
      </div>
    )
  }

  if (!q.data) {
    return (
      <div className="space-y-4" aria-busy="true" aria-label={t('consistency.loading')}>
        <PageHeader
          icon={<Flame className="h-6 w-6 text-indigo-400" />}
          title={t('consistency.title')}
          subtitle={t('consistency.subtitle')}
        />
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-64 w-full" />
      </div>
    )
  }

  return (
    <MotionSurface id="consistency.page">
      <ConsistencyView report={q.data} />
    </MotionSurface>
  )
}
