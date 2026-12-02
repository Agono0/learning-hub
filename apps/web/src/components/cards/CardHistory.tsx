'use client'

/**
 * What happened to this card (spec 10.14 STC-003): the last reviews, newest first, each with the
 * grade in words, the interval it ended and the one it scheduled, the time spent, and whether it
 * was undone.
 *
 * The list is a record, not a control. An undo is a session action, so nothing here offers one;
 * the note under the list says so, because a history that looks editable invites the reader to
 * expect an undo button that is not coming.
 *
 * Times and intervals are wrapped in <bdi>: they are LTR runs inside a paragraph that mirrors on
 * an Arabic page, and without isolation the arrow between two intervals reads as if the card's
 * interval shrank when it grew.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Clock } from 'lucide-react'
import { createTranslator } from '@learning-hub/core/i18n/index'
import type { HistoryRow } from '@learning-hub/core/stats/history'
import { MotionSurface } from '@/motion/MotionSurface'
import { Button } from '@/ui'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'

type Translator = ReturnType<typeof createTranslator>['t']

interface HistoryResponse {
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
        {t('l6.cardHistory.summary', { reviews: data.total, undone: data.summary.undone })}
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

export function CardHistory({ cardId }: { cardId: number }) {
  const locale = useStoredSetting<string>('language.locale')
  const t = useMemo(() => createTranslator(locale), [locale])
  const [open, setOpen] = useState(false)
  const [data, setData] = useState<HistoryResponse | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const load = useCallback(
    async (offset: number) => {
      setBusy(true)
      setError(null)
      try {
        const res = await apiGet<HistoryResponse>(`/api/cards/${cardId}/history?offset=${offset}`)
        setData((previous) =>
          previous && offset > 0 ? { ...res, rows: [...previous.rows, ...res.rows] } : res,
        )
      } catch {
        setError(t.t('l6.cardHistory.err'))
      } finally {
        setBusy(false)
      }
    },
    [cardId, t],
  )

  useEffect(() => {
    if (open && data === null) void load(0)
  }, [open, data, load])

  return (
    <MotionSurface id="cards.history" className="space-y-2">
      <Button
        variant="ghost"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        icon={<Clock className="h-4 w-4" aria-hidden />}
      >
        {t.t('l6.cardHistory.toggle')}
      </Button>
      {open ? (
        <>
          {data === null ? null : (
            <CardHistoryList
              data={data}
              loadingMore={busy}
              onMore={() => void load(data.rows.length)}
              t={t.t}
            />
          )}
          {error ? (
            <p role="alert" className="text-xs text-secondary">
              {error}
            </p>
          ) : null}
        </>
      ) : null}
    </MotionSurface>
  )
}
