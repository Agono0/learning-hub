'use client'

/**
 * Finish-day flow (S3-29) — the evening close-out at /tasks/finish-day.
 *
 * One calm pass, driven by `POST /api/tasks-finish-day` (batch D):
 * - **Summary**: tasks completed that day + tracked time (SP's day close);
 * - **Auto-archive**: the S3-11 pass result (young/old tiers) as a quiet
 *   line — the numbers, no drama;
 * - **Plan tomorrow**: still-open tasks due today each get a "→ tomorrow"
 *   reschedule, and W2's `PlanTomorrow` panel (S3-49) captures NEW tasks
 *   due tomorrow via the short syntax;
 * - **Celebration**: one felt line when the day closes — the sanctioned
 *   session-complete energy, at day scale.
 *
 * SSR-safe: the clock is an effect read; queries pending → skeleton.
 */
import React, { useEffect, useMemo, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { ArrowRight, CalendarCheck, PartyPopper } from 'lucide-react'
import { formatTracked } from '@learning-hub/core/tasks/time-tracking'
import { formatTrackedDuration } from '@learning-hub/core'
import { apiGet, apiSend } from '@/lib/transport'
import { Button, ButtonLink, EmptyState, PageHeader, Skeleton } from '@/ui'
import { LoadFailure } from '@/ui/LoadFailure'
import { PlanTomorrow } from '@/components/tasks/PlanTomorrow'
import { SectionHeader } from '@/components/ui/section-header'
import { writeFailureText } from '@/lib/write-failure'
import { dayKeyInZone } from '@learning-hub/core'
import { useCalendarPrefs } from '@/lib/use-calendar-prefs'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import './finish-day-lane-catalogs'
export interface FinishDayResponse {
  day: string
  completedThatDay: Array<{ id: number; title: string }>
  trackedMs: number
  stillOpenForDay: Array<{ id: number; title: string; due: string | null }>
  archive: { archived: number[]; promoted: number[]; restored: number[] }
}
interface TasksResponse {
  tasks: import('@learning-hub/core').TaskItem[]
}
interface TagsResponse {
  tags: Array<{ id: number; name: string }>
}

/** The next calendar day for a `YYYY-MM-DD` key. */
export function tomorrowOf(day: string): string {
  return new Date(Date.parse(day) + 86_400_000).toISOString().slice(0, 10)
}

export default function FinishDayPage() {
  const qc = useQueryClient()
  const locale = useStoredSetting<string>('language.locale')
  const numerals = useStoredSetting<string>('language.numerals')
  const { t, dir } = useAppTranslator(locale)
  const [today, setToday] = useState('')
  const [result, setResult] = useState<FinishDayResponse | null>(null)
  const [pageError, setPageError] = useState<string | null>(null)

  // The reader's day, in the zone the calendar settings name, not the UTC slice of the clock
  // (#3143): in Cairo at 01:30 the UTC date is still yesterday, so the close-out would open on the
  // day before the one the reader is living in.
  const prefs = useCalendarPrefs()
  useEffect(() => {
    setToday(dayKeyInZone(new Date(), prefs.zone))
  }, [prefs.zone])

  const tasksQ = useQuery({
    queryKey: ['tasks', 'finish-day'],
    queryFn: () => apiGet<TasksResponse>('/api/tasks?parentId=any&includeDone=1'),
  })
  const tagsQ = useQuery({
    queryKey: ['tasks-tags'],
    queryFn: () => apiGet<TagsResponse>('/api/tasks-tags'),
  })

  function invalidate(): void {
    void qc.invalidateQueries({ queryKey: ['tasks'] })
    void qc.invalidateQueries({ queryKey: ['tasks-planner'] })
    void qc.invalidateQueries({ queryKey: ['tasks-schedule'] })
  }

  const finishM = useMutation({
    mutationFn: (day: string) =>
      apiSend<FinishDayResponse>('/api/tasks-finish-day', 'POST', { day, zone: prefs.zone }),
    onSuccess: (res) => {
      setResult(res)
      invalidate()
    },
    onError: (e) => setPageError(writeFailureText(e, 'failure.what.change')),
  })

  const rescheduleM = useMutation({
    mutationFn: (args: { id: number; due: string }) =>
      apiSend(`/api/tasks/${args.id}`, 'PATCH', { due: args.due, dueWithTime: false }),
    onSuccess: invalidate,
    onError: (e) => setPageError(writeFailureText(e, 'failure.what.change')),
  })

  const tomorrow = useMemo(() => (today === '' ? '' : tomorrowOf(today)), [today])
  const tagNames = useMemo(() => {
    const map = new Map<number, string>()
    for (const t of tagsQ.data?.tags ?? []) map.set(t.id, t.name)
    return map
  }, [tagsQ.data])
  const loading = tasksQ.isLoading

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pb-24 pt-4">
      <PageHeader title={t('dayclose.title')} subtitle={t('dayclose.subtitle')} />

      {pageError !== null && (
        <p dir="auto" role="alert" className="mb-4 text-sm text-danger-text">
          {pageError}
        </p>
      )}

      {result !== null && (
        <div className="panel mb-4 rounded-xl px-4 py-3">
          <p className="flex items-center gap-2 text-sm font-semibold text-strong">
            <PartyPopper className="size-5 text-status-success-text" aria-hidden />
            {t('dayclose.closed', {
              count: result.completedThatDay.length,
              tracked: formatTrackedDuration(result.trackedMs, locale ?? 'en', numerals),
            })}
          </p>
          <p className="mt-1 text-xs text-tertiary">
            {t('dayclose.archive', {
              count: result.archive.archived.length,
              promoted: result.archive.promoted.length,
            })}
          </p>
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <Button
          className="min-h-[44px]"
          onClick={() => today !== '' && finishM.mutate(today)}
          loading={finishM.isPending}
          disabled={today === ''}
        >
          <CalendarCheck className="size-4" aria-hidden />
          {today === '' ? t('dayclose.closeTheDay') : t('dayclose.closeDate', { date: today })}
        </Button>
        <ButtonLink href="/tasks" variant="ghost">
          {t('dayclose.back')}
        </ButtonLink>
      </div>

      {loading ? (
        <div className="flex flex-col gap-3" aria-busy="true">
          <Skeleton className="h-24 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
        </div>
      ) : tasksQ.isError ? (
        // "The day is still open" over a failed load would invite someone to close a day
        // they already closed, or one whose tasks we never read.
        <LoadFailure
          error={tasksQ.error}
          what={t('dayclose.loadWhat')}
          onRetry={() => void tasksQ.refetch()}
        />
      ) : result === null ? (
        <EmptyState
          icon={<CalendarCheck className="size-8" aria-hidden />}
          title={t('dayclose.stillOpenTitle')}
          action={
            <Button
              variant="secondary"
              className="min-h-[44px]"
              onClick={() => today !== '' && finishM.mutate(today)}
              loading={finishM.isPending}
              disabled={today === ''}
            >
              <CalendarCheck className="size-4" aria-hidden />
              {today === '' ? t('dayclose.closeTheDay') : t('dayclose.closeDate', { date: today })}
            </Button>
          }
        >
          {t('dayclose.stillOpenBody')}
        </EmptyState>
      ) : (
        <div className="flex flex-col gap-5">
          <div>
            <SectionHeader
              title={t('dayclose.completedToday')}
              count={result.completedThatDay.length}
            />
            {result.completedThatDay.length === 0 ? (
              <p className="text-sm text-tertiary">{t('dayclose.completedNone')}</p>
            ) : (
              <ul className="flex flex-col gap-1">
                {result.completedThatDay.map((task) => (
                  <li key={task.id} className="text-sm text-body">
                    ✓ {task.title}
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div>
            <SectionHeader
              title={t('dayclose.stillOpenSection')}
              count={result.stillOpenForDay.length}
            />
            {result.stillOpenForDay.length === 0 ? (
              <p className="text-sm text-tertiary">{t('dayclose.clear')}</p>
            ) : (
              <ul className="flex flex-col gap-1">
                {result.stillOpenForDay.map((task) => (
                  <li key={task.id} className="flex items-center gap-2 text-sm">
                    <span dir="auto" className="min-w-0 flex-1 truncate text-body">
                      {task.title}
                    </span>
                    {tomorrow !== '' && (
                      <Button
                        variant="ghost"
                        className="min-h-[44px] px-2 py-1 text-xs"
                        onClick={() => rescheduleM.mutate({ id: task.id, due: tomorrow })}
                      >
                        {t('dayclose.tomorrow')}
                      </Button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>

          {tomorrow !== '' && (
            <div>
              <SectionHeader title={t('dayclose.planTomorrow')} icon={ArrowRight} />
              <PlanTomorrow
                today={today}
                tasks={tasksQ.data?.tasks ?? []}
                tagNames={tagNames}
                onAdded={invalidate}
              />
            </div>
          )}
        </div>
      )}
    </div>
  )
}
