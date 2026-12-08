'use client'

/**
 * /exam-sim/statistics: what a learner's own sittings say about them
 * (spec 24/11 ARE-142 to ARE-146).
 *
 * The page shows three things and no more: the accuracy per topic, the paper's
 * trend across sittings, and the questions missed in more than one sitting.
 * Every number is printed beside the bar that draws it, so a chart never stands
 * alone and nothing depends on colour (ARE-142 rule 2, ACC-003).
 *
 * Three states are stated rather than rendered as zeros (ARE-142 rule 3): no
 * closed sitting at all, one closed sitting (a trend needs two), and a topic
 * with too few questions to trust (ARE-143 rule 2).
 */
import { formatAppPercent } from '@/lib/format'
import React, { useMemo, useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import type {
  ExamConfusionPairs,
  ExamStatistics,
  TopicAccuracy,
} from '@learning-hub/core/exam-profiles'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import { Button } from '@/ui/Button'
import { Callout, EmptyState, Skeleton } from '@/ui/Feedback'
import { PageHeader } from '@/ui/PageHeader'
import { Panel } from '@/ui/Panel'
import { ProgressBar } from '@/ui/Progress'
import './exam-profiles-lane-catalogs'

export interface StatisticsResponse {
  profile: { id: number; nameEn: string; nameAr: string; language: string }
  statistics: ExamStatistics
  /** ARE-144: the pairs this exam's own reviews produced, when the route answers with them. */
  confusion?: ExamConfusionPairs
}

type T = (key: string, vars?: Record<string, string | number>) => string

/** A fraction as a whole percent, or a dash when there is no number to show (FMT-001). */
const pct = (fraction: number | null): string =>
  fraction === null || !Number.isFinite(fraction) ? '—' : `${formatAppPercent(fraction)}`

/** A signed change, so "no change" and "went down" never look the same. */
function signed(fraction: number): string {
  const points = Math.round(fraction * 100)
  if (points === 0) return '0%'
  return points > 0 ? `+${points}%` : `${points}%`
}

/** The name a reader sees for a topic: the Arabic one when the interface is Arabic. */
const topicName = (topic: TopicAccuracy, arabic: boolean): string =>
  (arabic ? topic.nameAr : topic.nameEn) || topic.nameEn || topic.nameAr || topic.id

/** One topic's row: the bar and its numbers, or the honest line about a small sample. */
function TopicRow({
  topic,
  t,
  arabic,
  min,
}: {
  topic: TopicAccuracy
  t: T
  arabic: boolean
  /** The sample size a topic needs before its accuracy is shown as a number. */
  min: number
}) {
  return (
    <tr data-testid={`exam-statistics-topic-${topic.id}`}>
      <th scope="row" className="py-2 pe-3 text-start font-medium">
        {topicName(topic, arabic)}
      </th>
      <td className="py-2 pe-3 text-end tabular-nums">{topic.questions}</td>
      <td className="py-2 pe-3 text-end tabular-nums">{topic.correct}</td>
      <td className="py-2 pe-3">
        {topic.lowConfidence ? (
          <span className="text-xs text-tertiary">
            {t('exam.statistics.topics.lowConfidence', { asked: topic.questions, min })}
          </span>
        ) : (
          <span className="flex items-center gap-2">
            <ProgressBar
              value={topic.accuracy ?? 0}
              className="w-16"
              label={topicName(topic, arabic)}
            />
            <span className="tabular-nums">{pct(topic.accuracy)}</span>
          </span>
        )}
      </td>
      <td className="py-2 text-end tabular-nums">{pct(topic.latestFraction)}</td>
    </tr>
  )
}

/** The pairs this exam produced: both cards on one line, and the count past the cap (ARE-144). */
export function ConfusionPanel({
  confusion,
  t,
}: {
  confusion: ExamConfusionPairs
  t: T
}) {
  return (
    <Panel className="space-y-3 p-5">
      <div>
        <h2 className="text-sm font-semibold">{t('exam.statistics.confusion.title')}</h2>
        <p className="text-xs text-tertiary">{t('exam.statistics.confusion.hint')}</p>
      </div>
      <ul className="space-y-2 text-sm" data-testid="exam-statistics-confusion">
        {confusion.pairs.map((pair) => (
          <li
            key={`${pair.cardIdA}:${pair.cardIdB}`}
            className="flex flex-wrap items-start justify-between gap-2 border-t border-subtle pt-2"
          >
            <span className="min-w-0">
              <bdi className="block truncate" dir="auto">
                {pair.previewA}
              </bdi>
              <bdi className="block truncate" dir="auto">
                {pair.previewB}
              </bdi>
            </span>
            <span className="shrink-0 text-xs tabular-nums text-secondary">
              {t('exam.statistics.confusion.missed', { count: pair.failCoOccurrenceCount })}
            </span>
          </li>
        ))}
      </ul>
      {confusion.hidden > 0 && (
        <p className="text-xs text-tertiary">
          {t('exam.statistics.confusion.capped', {
            shown: confusion.pairs.length,
            more: confusion.hidden,
          })}
        </p>
      )}
    </Panel>
  )
}

/** The loaded statistics. Pure: every number arrives in `data`, nothing is fetched here. */
export function ExamStatisticsView({
  data,
  t,
  arabic = false,
  confusion,
}: {
  data: ExamStatistics
  t: T
  /** True when the interface is Arabic, so topic names come from `nameAr`. */
  arabic?: boolean
  /** The pairs the exam produced, left out by a caller that did not read them. */
  confusion?: ExamConfusionPairs
}) {
  if (data.state === 'no_sittings') {
    return (
      <EmptyState
        title={t('exam.statistics.empty.title')}
        description={t('exam.statistics.empty.body')}
      >
        <Link href="/exam-sim/profiles" className="text-sm font-medium text-ac-text underline">
          {t('exam.statistics.empty.action')}
        </Link>
      </EmptyState>
    )
  }
  const { trend } = data
  const weakest = data.topics.find((topic) => topic.id === data.weakestTopicId)
  return (
    <div className="space-y-5" data-testid="exam-statistics">
      {data.runningSittings > 0 && (
        <Callout tone="accent">
          <p>{t('exam.statistics.running', { count: data.runningSittings })}</p>
        </Callout>
      )}
      {weakest && (
        <Callout tone="accent">
          <p>{t('exam.statistics.weakest', { topic: topicName(weakest, arabic) })}</p>
        </Callout>
      )}

      <Panel className="space-y-3 p-5">
        <div>
          <h2 className="text-sm font-semibold">{t('exam.statistics.topics.title')}</h2>
          <p className="text-xs text-tertiary">{t('exam.statistics.topics.hint')}</p>
        </div>
        {data.topics.length === 0 ? (
          <p className="text-sm text-tertiary">{t('exam.statistics.topics.none')}</p>
        ) : (
          <div className="scroll-x overflow-x-auto">
            <table className="w-full min-w-[34rem] text-sm" data-testid="exam-statistics-topics">
              <thead>
                <tr className="text-xs text-tertiary">
                  <th scope="col" className="py-1 pe-3 text-start font-medium">
                    {t('exam.statistics.topics.name')}
                  </th>
                  <th scope="col" className="py-1 pe-3 text-end font-medium">
                    {t('exam.statistics.topics.asked')}
                  </th>
                  <th scope="col" className="py-1 pe-3 text-end font-medium">
                    {t('exam.statistics.topics.correct')}
                  </th>
                  <th scope="col" className="py-1 pe-3 text-start font-medium">
                    {t('exam.statistics.topics.accuracy')}
                  </th>
                  <th scope="col" className="py-1 text-end font-medium">
                    {t('exam.statistics.topics.latest')}
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.topics.map((topic) => (
                  <TopicRow
                    key={topic.id}
                    topic={topic}
                    t={t}
                    arabic={arabic}
                    min={data.confidenceMin}
                  />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel className="space-y-3 p-5">
        <div>
          <h2 className="text-sm font-semibold">{t('exam.statistics.trend.title')}</h2>
          <p className="text-xs text-tertiary">{t('exam.statistics.trend.hint')}</p>
        </div>
        {trend.points.length === 0 ? (
          <p className="text-sm text-tertiary">{t('exam.statistics.trend.none')}</p>
        ) : (
          <>
            {!trend.comparable && (
              <p className="text-sm text-secondary" data-testid="exam-statistics-trend-single">
                {t('exam.statistics.trend.single')}
              </p>
            )}
            <div className="scroll-x overflow-x-auto">
              <table className="w-full min-w-[28rem] text-sm" data-testid="exam-statistics-trend">
                <thead>
                  <tr className="text-xs text-tertiary">
                    <th scope="col" className="py-1 pe-3 text-start font-medium">
                      {t('exam.statistics.trend.sitting')}
                    </th>
                    <th scope="col" className="py-1 pe-3 text-start font-medium">
                      {t('exam.statistics.trend.score')}
                    </th>
                    <th scope="col" className="py-1 text-end font-medium">
                      {t('exam.statistics.trend.change')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {trend.points.map((point, index) => {
                    const previous = index > 0 ? trend.points[index - 1]!.fraction : null
                    const delta =
                      point.fraction !== null && previous !== null
                        ? point.fraction - previous
                        : null
                    return (
                      <tr key={point.attemptId}>
                        <th scope="row" className="py-2 pe-3 text-start font-medium">
                          <Link
                            href={`/exam-sim/sitting?attempt=${point.attemptId}`}
                            className="text-ac-text underline"
                          >
                            {t('exam.statistics.trend.attempt', { id: point.attemptId })}
                          </Link>
                          <span className="block text-xs font-normal text-tertiary">
                            {point.startedAt.slice(0, 10)}
                          </span>
                        </th>
                        <td className="py-2 pe-3">
                          <span className="flex items-center gap-2">
                            <ProgressBar
                              value={point.fraction ?? 0}
                              className="w-16"
                              label={t('exam.statistics.trend.score')}
                            />
                            <span className="tabular-nums">{pct(point.fraction)}</span>
                          </span>
                        </td>
                        <td className="py-2 text-end tabular-nums">
                          {delta === null ? '—' : <bdi dir="ltr">{signed(delta)}</bdi>}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            {trend.drillsExcluded > 0 && (
              <p className="text-xs text-tertiary">
                {t('exam.statistics.trend.drills', { count: trend.drillsExcluded })}
              </p>
            )}
          </>
        )}
      </Panel>

      <Panel className="space-y-3 p-5">
        <div>
          <h2 className="text-sm font-semibold">{t('exam.statistics.repeated.title')}</h2>
          <p className="text-xs text-tertiary">{t('exam.statistics.repeated.hint')}</p>
        </div>
        {data.repeated.items.length === 0 ? (
          <p className="text-sm text-tertiary">{t('exam.statistics.repeated.none')}</p>
        ) : (
          <>
            <div className="scroll-x overflow-x-auto">
              <table
                className="w-full min-w-[30rem] text-sm"
                data-testid="exam-statistics-repeated"
              >
                <thead>
                  <tr className="text-xs text-tertiary">
                    <th scope="col" className="py-1 pe-3 text-start font-medium">
                      {t('exam.statistics.repeated.question')}
                    </th>
                    <th scope="col" className="py-1 pe-3 text-end font-medium">
                      {t('exam.statistics.repeated.missed')}
                    </th>
                    <th scope="col" className="py-1 text-end font-medium">
                      {t('exam.statistics.repeated.asked')}
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.repeated.items.map((item) => (
                    <tr key={item.cardId} data-testid={`exam-statistics-miss-${item.cardId}`}>
                      <th scope="row" className="py-2 pe-3 text-start font-normal">
                        <Link
                          prefetch={false}
                          href={`/exam-sim/sitting?attempt=${item.missedIn[item.missedIn.length - 1]}`}
                          className="text-ac-text underline"
                        >
                          {item.prompt || t('exam.statistics.repeated.untitled')}
                        </Link>
                      </th>
                      <td className="py-2 pe-3 text-end tabular-nums">{item.missedIn.length}</td>
                      <td className="py-2 text-end tabular-nums">{item.askedIn}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data.repeated.capped && (
              <p className="text-xs text-tertiary">
                {t('exam.statistics.repeated.capped', {
                  shown: data.repeated.items.length,
                  more: data.repeated.total - data.repeated.items.length,
                })}
              </p>
            )}
          </>
        )}
      </Panel>

      {confusion && confusion.total > 0 && <ConfusionPanel confusion={confusion} t={t} />}

      <p className="text-xs text-tertiary" data-testid="exam-statistics-sources">
        {t('exam.statistics.sources.line', { count: data.closedSittings })}
      </p>
    </div>
  )
}

interface ProfileOption {
  id: number
  nameEn: string
  nameAr: string
}

export function ExamStatisticsStudio({
  initialProfileId = null,
}: {
  /** The paper a link asked for (`?profileId=`), so the page opens on it rather than on the first. */
  initialProfileId?: number | null
} = {}) {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  const arabic = locale.startsWith('ar')
  const [profileId, setProfileId] = useState<number | null>(initialProfileId)
  const profilesQ = useQuery({
    queryKey: ['exam-profiles-options'],
    queryFn: () => apiGet<{ profiles: ProfileOption[] }>('/api/exam-profiles'),
    refetchOnWindowFocus: false,
  })
  const profiles = useMemo(() => profilesQ.data?.profiles ?? [], [profilesQ.data])
  const chosen = profileId ?? profiles[0]?.id ?? null
  const q = useQuery({
    queryKey: ['exam-statistics', chosen],
    queryFn: () => apiGet<StatisticsResponse>(`/api/exam-attempts/statistics?profileId=${chosen}`),
    enabled: chosen !== null,
    refetchOnWindowFocus: false,
  })
  const header = (
    <PageHeader title={t('exam.statistics.title')} subtitle={t('exam.statistics.subtitle')} />
  )
  const frame = (child: React.ReactNode) => (
    <div className="container max-w-3xl space-y-4 py-6">
      {header}
      {child}
    </div>
  )
  if (profilesQ.isLoading) return frame(<Skeleton className="h-40" />)
  if (profilesQ.isError || !profilesQ.data) {
    return frame(
      <Callout tone="warning">
        <p>{t('exam.statistics.failed')}</p>
        <Button variant="secondary" onClick={() => void profilesQ.refetch()}>
          {t('exam.statistics.retry')}
        </Button>
      </Callout>,
    )
  }
  if (profiles.length === 0) {
    return frame(
      <EmptyState
        title={t('exam.statistics.noProfile.title')}
        description={t('exam.statistics.noProfile.body')}
      >
        <Link href="/exam-sim/profiles" className="text-sm font-medium text-ac-text underline">
          {t('exam.statistics.empty.action')}
        </Link>
      </EmptyState>,
    )
  }
  return (
    <div className="container max-w-3xl space-y-5 py-6">
      {header}
      {profiles.length > 1 && (
        <label className="flex items-center gap-2 text-sm">
          <span className="text-secondary">{t('exam.statistics.profile')}</span>
          <select
            className="rounded-md border border-subtle bg-transparent px-2 py-1"
            value={chosen ?? ''}
            onChange={(e) => setProfileId(Number(e.target.value))}
          >
            {profiles.map((p) => (
              <option key={p.id} value={p.id}>
                {(arabic ? p.nameAr : p.nameEn) || p.nameEn || p.nameAr}
              </option>
            ))}
          </select>
        </label>
      )}
      {q.isLoading && <Skeleton className="h-40" />}
      {q.isError && (
        <Callout tone="warning">
          <p>{t('exam.statistics.failed')}</p>
          <Button variant="secondary" onClick={() => void q.refetch()}>
            {t('exam.statistics.retry')}
          </Button>
        </Callout>
      )}
      {q.data && (
        <ExamStatisticsView
          data={q.data.statistics}
          t={t}
          arabic={arabic}
          confusion={q.data.confusion}
        />
      )}
    </div>
  )
}
