'use client'

/**
 * The drill entry on the exam hub (spec 24/23 ARE-229, 24/31 ARE-316): the weakest section of the
 * last closed sitting, one tap away. It asks the server which section that is and renders the same
 * drill panel the review uses, with that one section, so the deck question and the failure states
 * are the same in both places. Renders nothing when there is no sitting to drill from.
 */
import React from 'react'
import { useQuery } from '@tanstack/react-query'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import { LocalizedLoadFailure } from '@/components/LocalizedLoadFailure'
import { DrillPanel } from './ExamAttemptInsights'
import './exam-profiles-lane-catalogs'

export interface DrillSource {
  attemptId: number
  profileId: number
  sectionId: string
  sectionNameEn: string
  sectionNameAr: string
  fraction: number | null
  questions: number
}

type T = (key: string, vars?: Record<string, string | number>) => string

/** The view, separate from the query so a test can render each state. */
export function ExamDrillEntryView({
  source,
  t,
  arabic,
}: {
  source: DrillSource | null
  t: T
  arabic: boolean
}) {
  if (!source) return null
  const name = arabic ? source.sectionNameAr || source.sectionNameEn : source.sectionNameEn
  return (
    <div className="space-y-2" data-testid="exam-drill-entry">
      <p className="text-sm text-secondary" dir="auto">
        {t('exam.content.drill.weakestNamed', { name })}
      </p>
      <DrillPanel
        attemptId={source.attemptId}
        sections={[{ id: source.sectionId, name, questions: source.questions }]}
        t={t}
      />
    </div>
  )
}

export function ExamDrillEntry() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const q = useQuery({
    queryKey: ['exam-drill-source'],
    queryFn: () => apiGet<{ source: DrillSource | null }>('/api/exam-attempts/drill'),
    refetchOnWindowFocus: false,
  })
  if (q.isError) {
    return (
      <LocalizedLoadFailure
        error={q.error}
        what={t('failure.what.drillSource')}
        onRetry={() => void q.refetch()}
      />
    )
  }
  if (!q.data) return null
  return <ExamDrillEntryView source={q.data.source} t={t} arabic={locale.startsWith('ar')} />
}
