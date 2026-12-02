'use client'

/**
 * Spec registry — the product-spec tree read as a registry (spec 22.22 neighbour).
 *
 * The numbers come from a measurement the check writes when it is asked to, so this page shows what
 * that check saw: when it measured and at which commit. The rows name the file and line they are
 * about, because a count a maintainer cannot click through is a number they have to go and find by
 * hand.
 *
 * The markup lives in `SpecRegistryView`, which takes translated labels and a direction and needs no
 * query cache, so the Arabic RTL render is the same component as the English one.
 */
import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core'
import { ListChecks } from 'lucide-react'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Callout, PageHeader, Skeleton } from '@/ui'
import {
  SpecRegistryView,
  type SpecRegistryData,
  type SpecRegistryLabels,
} from '@/components/diagnostics/spec-registry-view'
import type { RegistryProblem } from '@learning-hub/core/observability/spec-registry'

/** LRI…PDI around a Latin run inside a sentence in a right-to-left locale. */
function isolate(value: string): string {
  return value ? `\u2066${value}\u2069` : value
}

interface SpecRegistryResponse extends Omit<SpecRegistryData, 'problems'> {
  problems: SpecRegistryData['problems']
}

export default function SpecRegistryPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = createTranslator(locale)
  const { data, isLoading, isError } = useQuery({
    queryKey: ['diagnostics', 'spec-registry'],
    queryFn: () => apiGet<SpecRegistryResponse>('/api/diagnostics/spec-registry'),
  })

  const labels: SpecRegistryLabels = {
    counts: t('diagnostics.registry.counts', {
      entries: data?.counts.entries ?? 0,
      files: data?.counts.specFiles ?? 0,
      adrs: data?.counts.adrs ?? 0,
    }),
    // The timestamp and the sha are Latin inside an Arabic sentence, so they are isolated: without
    // this the bidi algorithm moves the leading digit of the sha to the other end of the line.
    measured: t('diagnostics.common.measured', { at: isolate(data?.measuredAt ?? '') }),
    at: t('diagnostics.common.at', { commit: isolate(data?.commit ?? '') }),
    shapes: t('diagnostics.registry.shapes'),
    shapeTemplate: t('diagnostics.registry.shape.template'),
    shapeBullet: t('diagnostics.registry.shape.bullet'),
    shapeUnknown: t('diagnostics.registry.shape.unknown'),
    statuses: t('diagnostics.registry.statuses'),
    statusTicked: t('diagnostics.registry.status.ticked'),
    statusPartial: t('diagnostics.registry.status.partial'),
    statusOpen: t('diagnostics.registry.status.open'),
    rules: t('diagnostics.registry.rules'),
    severityBlock: t('diagnostics.registry.severity.block'),
    severityWarn: t('diagnostics.registry.severity.warn'),
    problems: t('diagnostics.registry.problems.title'),
    problemsHint: t('diagnostics.registry.problems.hint'),
    listsFromCheck: t('diagnostics.registry.listsFromCheck'),
    emptyTitle: t('diagnostics.registry.emptyTitle'),
    emptyBody: t('diagnostics.registry.emptyBody'),
    openOnly: t('diagnostics.common.showingFirst'),
    detailFor: (problem: RegistryProblem) => {
      const key =
        problem.kind === 'adr-status-invalid' && !problem.params.status
          ? 'diagnostics.registry.detail.adr-status-missing'
          : `diagnostics.registry.detail.${problem.kind}`
      return t(key, { ...problem.params })
    },
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-6 sm:px-6">
      <PageHeader
        icon={<ListChecks className="h-6 w-6 text-ac-text" aria-hidden />}
        title={t('diagnostics.registry.title')}
        subtitle={t('diagnostics.registry.subtitle')}
      />

      {isLoading && <Skeleton className="h-40 w-full" />}

      {isError && <Callout tone="warning">{t('diagnostics.registry.unmeasured')}</Callout>}

      {data ? (
        <SpecRegistryView
          data={data}
          labels={labels}
          dir={dir === 'rtl' ? 'rtl' : 'ltr'}
        />
      ) : null}

      {data && !data.listsAvailable ? (
        <Callout tone="info">{t('diagnostics.registry.listsFromCheck')}</Callout>
      ) : null}
    </div>
  )
}
