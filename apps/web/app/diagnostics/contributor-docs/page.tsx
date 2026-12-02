'use client'

/**
 * Contributor docs — the guide against the owner gate, and the docs index against its own tree.
 *
 * The two failures this screen exists for are the ones nobody notices: a guide that teaches a command
 * the owner rule forbids, and a document that no link reaches. Both are measured by the check, not
 * typed here.
 */
import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { createTranslator } from '@learning-hub/core'
import { BookOpen } from 'lucide-react'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Callout, PageHeader, Skeleton } from '@/ui'
import {
  ContributorDocsView,
  type ContributorDocsData,
  type ContributorDocsLabels,
} from '@/components/diagnostics/contributor-docs-view'

/** LRI…PDI around a Latin run inside a sentence in a right-to-left locale. */
function isolate(value: string): string {
  return value ? `\u2066${value}\u2069` : value
}

export default function ContributorDocsPage() {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = createTranslator(locale)
  const { data, isLoading, isError } = useQuery({
    queryKey: ['diagnostics', 'contributor-docs'],
    queryFn: () => apiGet<ContributorDocsData>('/api/diagnostics/contributor-docs'),
  })

  const labels: ContributorDocsLabels = {
    counts: t('diagnostics.contrib.counts', {
      docs: data?.counts.topLevelDocs ?? 0,
      forbidden: data?.counts.forbiddenTaught ?? 0,
      unreachable: data?.counts.unreachableDocs ?? 0,
    }),
    measured: t('diagnostics.common.measured', { at: isolate(data?.measuredAt ?? '') }),
    commit: t('diagnostics.contrib.commit', { commit: isolate(data?.commit ?? '') }),
    gate: t('diagnostics.contrib.gate'),
    gateAllowed: t('diagnostics.contrib.gate.allowed'),
    gateForbidden: t('diagnostics.contrib.gate.forbidden'),
    gateUnstated: t('diagnostics.contrib.gate.unstated'),
    problems: t('diagnostics.contrib.problems'),
    listsFromCheck: t('diagnostics.contrib.listsFromCheck'),
    emptyTitle: t('diagnostics.contrib.emptyTitle'),
    emptyBody: t('diagnostics.contrib.emptyBody'),
    detailFor: (problem) => t(`diagnostics.contrib.detail.${problem.kind}`, { ...problem.params }),
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-5 px-4 py-6 sm:px-6">
      <PageHeader
        icon={<BookOpen className="h-6 w-6 text-ac-text" aria-hidden />}
        title={t('diagnostics.contrib.title')}
        subtitle={t('diagnostics.contrib.subtitle')}
      />

      {isLoading && <Skeleton className="h-40 w-full" />}

      {isError && <Callout tone="warning">{t('diagnostics.contrib.unmeasured')}</Callout>}

      {data ? <ContributorDocsView data={data} labels={labels} dir={dir === 'rtl' ? 'rtl' : 'ltr'} /> : null}
    </div>
  )
}
