'use client'

/**
 * The weekly review card (AMB-904): the three numbers of the week that just ended, at most two
 * suggestions as plain lines, one optional question, and a skip that keeps the week quiet.
 *
 * The sessions come from `GET /api/sessions` for the week's local dates and go through the core
 * `buildWeeklyReview`, whose total is summed from stored seconds and rounded once, the same way
 * `/api/metrics/focus` rounds, so the minutes here are the minutes on /metrics for the same range.
 *
 * A skip and a saved review are kept on this device, like the daily goal (see `focus-goal-store`):
 * the review rules decide when to ask, and this is the only place that remembers the answer.
 * The saved review is the core `reviewPage` object, keyed by its week.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { useQuery } from '@tanstack/react-query'
import { formatNumber } from '@learning-hub/core/i18n/format-options'
import { numberingSystemFor } from '@learning-hub/core/i18n/widget-format'
import { apiGet } from '@/lib/transport'
import { writeDeviceStorage } from '@/lib/device-storage'
import { Button, Callout, Panel, Skeleton } from '@/ui'
import { LoadFailure } from '@/ui/LoadFailure'
import { useStoredSetting } from '@/lib/settings-store'
import { useAppTranslator } from '@/lib/use-app-translator'
import {
  QUESTION_MAX_LENGTH,
  buildWeeklyReview,
  clampQuestion,
  defaultReviewSchedule,
  dueReviewWeek,
  nextReviewAt,
  reviewPage,
  suggestionKey,
  suggestionParams,
  sessionsFromRecords,
  shouldPrompt,
  type ReviewPage,
  type ReviewRecordLike,
  type SkipRecord,
} from '@learning-hub/core/focus/weekly-review'
import './focus-lane-catalogs'

/** Monday, as 0 is Sunday here; `/api/metrics/focus` defaults to the same first day. */
export const REVIEW_FIRST_DAY_OF_WEEK = 1

export const WEEKLY_REVIEW_STORAGE_KEY = 'focus.review.state'

export interface WeeklyReviewState {
  skips: SkipRecord[]
  pages: ReviewPage[]
}

export function readWeeklyReviewState(): WeeklyReviewState {
  const empty: WeeklyReviewState = { skips: [], pages: [] }
  if (typeof window === 'undefined') return empty
  try {
    const raw = window.localStorage.getItem(WEEKLY_REVIEW_STORAGE_KEY)
    if (raw === null) return empty
    const parsed = JSON.parse(raw) as Partial<WeeklyReviewState>
    return {
      skips: Array.isArray(parsed.skips)
        ? parsed.skips.filter((skip) => typeof skip?.week === 'string')
        : [],
      pages: Array.isArray(parsed.pages)
        ? parsed.pages.filter((page) => typeof page?.week === 'string')
        : [],
    }
  } catch {
    return empty
  }
}

function writeWeeklyReviewState(state: WeeklyReviewState): void {
  writeDeviceStorage(WEEKLY_REVIEW_STORAGE_KEY, JSON.stringify(state))
}

/** Rule 3: a skip is its own record, one per week. */
export function withSkip(state: WeeklyReviewState, week: string): WeeklyReviewState {
  if (state.skips.some((skip) => skip.week === week)) return state
  return { ...state, skips: [...state.skips, { week, skipped: true }] }
}

/** Rule 6: the review is kept as a page carrying its week; a week has one. */
export function withPage(state: WeeklyReviewState, page: ReviewPage): WeeklyReviewState {
  return { ...state, pages: [...state.pages.filter((p) => p.week !== page.week), page] }
}

export function WeeklyReviewCard() {
  const locale = useStoredSetting<string>('language.locale')
  const { t } = useAppTranslator(locale)
  // Digits are chosen by the app, not the runtime, as in the daily goal card.
  const nf = useMemo(() => {
    const numerals = numberingSystemFor(locale)
    return { format: (value: number) => formatNumber(value, locale, undefined, numerals) }
  }, [locale])
  // Hydration-safe: the clock and the device-local state are client-only values.
  const [now, setNow] = useState<Date | null>(null)
  const [state, setState] = useState<WeeklyReviewState>({ skips: [], pages: [] })
  const [question, setQuestion] = useState('')
  useEffect(() => {
    setNow(new Date())
    setState(readWeeklyReviewState())
  }, [])

  const week = useMemo(
    () =>
      now === null ? null : dueReviewWeek(now, defaultReviewSchedule(REVIEW_FIRST_DAY_OF_WEEK)),
    [now],
  )

  const sessions = useQuery<{ sessions: ReviewRecordLike[] }>({
    queryKey: ['focus-review', week?.week, week?.to],
    queryFn: () =>
      apiGet<{ sessions: ReviewRecordLike[] }>('/api/sessions', {
        from: week?.week,
        to: week?.to,
        limit: 500,
      }),
    enabled: week !== null,
  })

  // A 200 is not a payload: the week's rows come from `sessions.sessions`, and a body without that
  // list (a proxy, a partial deploy, a handler answering `{}`) is a failed read, not a week with
  // nothing in it. Reading `.sessions` off `{}` threw before the failure branch below could run.
  const sessionsShapeFailed =
    sessions.data !== undefined && !Array.isArray((sessions.data as { sessions?: unknown }).sessions)

  const weekSessions = useMemo(
    () =>
      week === null || sessionsShapeFailed || !sessions.data
        ? []
        : sessionsFromRecords(sessions.data.sessions, week),
    [week, sessions.data, sessionsShapeFailed],
  )
  const review = useMemo(
    () => (week === null || !sessions.data ? null : buildWeeklyReview(week.week, weekSessions)),
    [week, sessions.data, weekSessions],
  )

  const completedWeeks = state.pages.map((page) => page.week)
  const open = week !== null && shouldPrompt(week.week, state.skips, completedWeeks)
  // When the review is not open, the page said nothing at all about why: a reader could not tell
  // whether it was skipped, not due yet, or broken (#2713).
  const nextAt = useMemo(
    () =>
      now === null ? null : nextReviewAt(now, defaultReviewSchedule(REVIEW_FIRST_DAY_OF_WEEK)),
    [now],
  )
  const tooLong = question.trim().length > QUESTION_MAX_LENGTH
  const skipped = week !== null && state.skips.some((skip) => skip.week === week.week)
  const savedPage = week === null ? undefined : state.pages.find((page) => page.week === week.week)

  const save = useCallback(() => {
    if (!review || tooLong) return
    const next = withPage(
      readWeeklyReviewState(),
      reviewPage({ ...review, question: clampQuestion(question) }),
    )
    writeWeeklyReviewState(next)
    setState(next)
  }, [review, question, tooLong])

  const skip = useCallback(() => {
    if (!week) return
    const next = withSkip(readWeeklyReviewState(), week.week)
    writeWeeklyReviewState(next)
    setState(next)
  }, [week])

  if (week === null || sessions.isLoading) {
    return (
      <Panel className="space-y-3" aria-label={t('focWeek.title')}>
        <Skeleton className="h-6 w-1/2" />
        <Skeleton className="h-20 w-full" />
        <span role="status" className="sr-only">
          {t('focWeek.loading')}
        </span>
      </Panel>
    )
  }

  if (sessions.isError || sessionsShapeFailed) {
    return (
      <LoadFailure
        error={sessions.error}
        what={t('focWeek.loadFailed')}
        onRetry={() => void sessions.refetch()}
      />
    )
  }

  const numbers = review?.numbers

  return (
    <Panel className="space-y-4" aria-label={t('focWeek.title')}>
      <p className="text-xs text-tertiary">
        {t('focWeek.weekOf', { from: week.week, to: week.to })}
      </p>

      <p className="text-xs text-tertiary" role="status">
        {open
          ? t('focWeek.due')
          : t('focWeek.nextReview', {
              date:
                nextAt === null ? '' : nextAt.toLocaleDateString(locale, { dateStyle: 'medium' }),
            })}
      </p>

      <p className="text-xs text-tertiary">
        <Link href="/weekly" className="underline">
          {t('focWeek.weeklyLink')}
        </Link>
      </p>

      <dl className="grid grid-cols-3 gap-2">
        {(
          [
            ['focWeek.numbers.sessions', numbers?.sessions ?? 0],
            ['focWeek.numbers.minutes', numbers?.minutes ?? 0],
            ['focWeek.numbers.days', numbers?.activeDays ?? 0],
          ] as const
        ).map(([key, value]) => (
          <div
            key={key}
            className="rounded-xl border border-neutral-200 p-3 dark:border-(--hub-border)"
          >
            <dt className="text-xs text-tertiary">{t(key)}</dt>
            <dd className="mt-0.5 text-lg font-semibold text-strong">{nf.format(value)}</dd>
          </div>
        ))}
      </dl>

      {numbers?.bestDay ? (
        <p className="text-sm text-secondary">
          {t('focWeek.bestDay', { day: numbers.bestDay })}{' '}
          {t('focWeek.quietDay', { day: numbers.worstDay ?? numbers.bestDay })}
        </p>
      ) : null}

      {review?.short ? (
        <p className="text-sm text-secondary">{t('focWeek.short')}</p>
      ) : review && review.suggestions.length > 0 ? (
        <div>
          <h2 className="text-sm font-semibold text-strong">{t('focWeek.suggestions.title')}</h2>
          <ul className="mt-1 space-y-1 text-sm text-secondary">
            {review.suggestions.map((suggestion) => (
              <li key={suggestion.id}>
                {t(suggestionKey(suggestion.id), suggestionParams(suggestion.id, weekSessions))}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {open ? (
        <div className="space-y-3">
          <label className="block text-sm text-strong" htmlFor="focus-review-question">
            {t('focWeek.question.label')}
          </label>
          <textarea
            id="focus-review-question"
            className="input min-h-24 w-full"
            value={question}
            aria-invalid={tooLong}
            aria-describedby="focus-review-question-hint"
            onChange={(event) => setQuestion(event.target.value)}
          />
          <p
            id="focus-review-question-hint"
            className={tooLong ? 'text-xs text-danger' : 'text-xs text-tertiary'}
          >
            {tooLong
              ? t('focWeek.question.tooLong', { max: QUESTION_MAX_LENGTH })
              : t('focWeek.question.hint', { max: QUESTION_MAX_LENGTH })}
          </p>
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={save} disabled={tooLong || review === null}>
              {t('focWeek.save')}
            </Button>
            <Button type="button" variant="ghost" onClick={skip}>
              {t('focWeek.skip')}
            </Button>
          </div>
        </div>
      ) : skipped ? (
        <Callout tone="neutral">{t('focWeek.skipped')}</Callout>
      ) : savedPage ? (
        <Callout tone="neutral">{t('focWeek.saved')}</Callout>
      ) : null}
    </Panel>
  )
}
