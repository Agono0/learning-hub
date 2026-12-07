'use client'

/**
 * The card's review history, presentational (spec 10.14 STC-003).
 *
 * Kept apart from the fetching wrapper for one practical reason: this half renders in a test and
 * in a static render with no transport, no settings store and no clock, so the markup can be
 * looked at without standing up the app.
 *
 * Times and intervals are wrapped in <bdi>: they are LTR runs inside a paragraph that mirrors on
 * an Arabic page, and without isolation the arrow between two intervals reads as if the card's
 * interval shrank when it grew.
 */
import React from 'react'
import { type createTranslator } from '@learning-hub/core/i18n/index'
import type { HistoryRow } from '@learning-hub/core/stats/history'
import { Button } from '@/ui'
import './cards-lane-catalogs'

type Translator = ReturnType<typeof createTranslator>['t']

export interface HistoryResponse {
  limit: number
  offset: number
  total: number
  hasMore: boolean
  rows: HistoryRow[]
  summary: { reviews: number; undone: number; medianTimeMs: number | null }
}

const when = (iso: string): string => iso.slice(0, 16).replace('T', ' ')

const seconds = (ms: number): string => String(Math.max(0, Math.round(ms / 1000)))

/** One row, presentational so a test can render it with no fetch, store or clock. */
export function CardHistoryRow({ row, t }: { row: HistoryRow; t: Translator }) {
  const grade = row.grade === null ? String(row.rating) : t(`l6.cardHistory.grade.${row.grade}`)
  return (
    <li
      className={`flex flex-wrap items-baseline justify-between gap-2 rounded-lg border border-(--glass-border) px-2 py-1.5 text-xs ${
        row.undone ? 'opacity-60' : ''
      }`}
    >
      <span className="min-w-0 flex-1">
        <span className="font-medium">
          {t('l6.cardHistory.gradeWithRating', { grade, rating: row.rating })}
        </span>
        <bdi className="ms-2 text-tertiary">
          {t('l6.cardHistory.intervals', {
            before: row.intervalBeforeDays,
            after: row.intervalAfterDays,
          })}
        </bdi>
        {row.undone ? <span className="ms-2 text-faint">{t('l6.cardHistory.undone')}</span> : null}
      </span>
      <span className="text-faint">
        <bdi>{when(row.reviewedAt)}</bdi>
        <span className="ms-2">
          <bdi>
            {row.timeMs === null
              ? t('l6.cardHistory.timeUnknown')
              : t('l6.cardHistory.seconds', { seconds: seconds(row.timeMs) })}
          </bdi>
        </span>
      </span>
    </li>
  )
}

/** The list itself: summary line, rows, and the offer to load more. */
export function CardHistoryList({
  data,
  loadingMore,
  onMore,
  t,
}: {
  data: HistoryResponse
  loadingMore?: boolean
  onMore?: () => void
  t: Translator
}) {
  return (
    <div className="space-y-2">
      <p className="text-xs text-tertiary">{t('l6.cardHistory.limit', { limit: data.limit })}</p>
      <p className="text-xs text-tertiary">
        {t('l6.cardHistory.summary', {
          reviews: data.total ?? 0,
          undone: data.summary.undone ?? 0,
        })}
      </p>
      {data.rows.length === 0 ? (
        <p className="text-xs text-tertiary">{t('l6.cardHistory.none')}</p>
      ) : (
        <ul className="space-y-1.5">
          {data.rows.map((row) => (
            <CardHistoryRow key={row.id} row={row} t={t} />
          ))}
        </ul>
      )}
      {data.hasMore ? (
        <Button variant="ghost" loading={loadingMore} onClick={onMore}>
          {t('l6.cardHistory.more')}
        </Button>
      ) : null}
      <p className="text-xs text-tertiary">{t('l6.cardHistory.note')}</p>
    </div>
  )
}
