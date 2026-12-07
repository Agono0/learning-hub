'use client'

/**
 * StartSearchSessionSheet: turn a saved search into a review session (spec 10.57, RQS-001 and RQS-002).
 *
 * The sheet is where the two study decisions are made before anything starts, because a grade's meaning
 * has to be known before it is given (RQS-001 rule 1): the mode (count the grades, or practise with no
 * trace) and the order. The size is stated and may be lowered for this one session, never raised past
 * the stated cap (RQS-002 rule 2) — the server refuses a raise with a reason and the sheet shows that
 * reason instead of silently clamping.
 *
 * Nothing here writes. The preview request is the same POST the start uses (`/api/review/search-session`
 * resolves the query and returns the queue and its href), so the count the learner reads is the count
 * they get, and pressing Start only navigates: a counting session goes to the ordinary review path
 * (RQS-001 rule 2), a practice session to `/practice` (rule 3).
 *
 * Empty answers are honest (RQS-001 rule 5): an empty result offers to widen the search, and a set whose
 * cards are all suspended or buried offers practice instead of pretending a session exists.
 */
import { MotionSurface } from '@/motion'
import React, { useCallback, useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import {
  SEARCH_SESSION_CAP,
  type SearchSessionOrder,
} from '@learning-hub/core/review/search-session'
import { useStoredSetting } from '@/lib/settings-store'
import { apiSend } from '@/lib/transport'
import { Button, EmptyState, Skeleton } from '@/ui'
import { Sheet } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l6-learning-capture'

type Mode = 'count' | 'practice'

interface PlanResponse {
  ok: true
  session: {
    name: string
    query: string
    mode: Mode
    order: SearchSessionOrder
    cap: number
    queue: number[]
    excluded: { total: number; suspended: number; buried: number; retired: number }
  }
  href: string
}

interface ErrorResponse {
  ok: false
  code: string
}

const ORDERS: SearchSessionOrder[] = ['stale', 'newest', 'shuffled']

export function StartSearchSessionSheet({
  open,
  onClose,
  search,
  onWiden,
}: {
  open: boolean
  onClose: () => void
  /** The saved search being started, or `null` while nothing is selected. */
  search: { name: string; query: string } | null
  /** Offer to widen the search from the empty state (RQS-001 rule 5). */
  onWiden: (query: string) => void
}) {
  const router = useRouter()
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  const [mode, setMode] = useState<Mode>('count')
  const [order, setOrder] = useState<SearchSessionOrder>('stale')
  const [cap, setCap] = useState<number>(SEARCH_SESSION_CAP)
  const [plan, setPlan] = useState<PlanResponse | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const load = useCallback(
    async (next: { mode: Mode; order: SearchSessionOrder; cap: number }) => {
      if (!search) return
      setBusy(true)
      setError(null)
      try {
        const result = await apiSend<PlanResponse | ErrorResponse>(
          '/api/review/search-session',
          'POST',
          {
            name: search.name,
            mode: next.mode,
            order: next.order,
            cap: next.cap,
          },
        )
        if (result.ok) setPlan(result)
        else {
          setPlan(null)
          setError(result.code)
        }
      } catch {
        setPlan(null)
        setError('request-failed')
      } finally {
        setBusy(false)
      }
    },
    [search],
  )

  // Every change re-runs the query, which is the point: the queue is the query's current answer.
  useEffect(() => {
    if (!open || !search) return
    setPlan(null)
    void load({ mode, order, cap })
  }, [open, search, mode, order, cap, load])

  const start = useCallback(() => {
    if (!plan) return
    onClose()
    router.push(plan.href)
  }, [plan, onClose, router])

  const capTooHigh = error === 'cap-too-high'

  return (
    <Sheet open={open} onClose={onClose} title={t('l6.searchSession.title')} dir={dir}>
      <MotionSurface id="search.sessionSheet" className="contents">
        {search && (
          <p className="text-sm text-tertiary">
            {t('l6.searchSession.for', { name: search.name })}
          </p>
        )}

        <fieldset className="mt-3 space-y-2">
          <legend className="text-sm font-medium">{t('l6.searchSession.mode.legend')}</legend>
          {(['count', 'practice'] as Mode[]).map((value) => (
            <label
              key={value}
              className={[
                'flex cursor-pointer items-start gap-2 rounded-2xl border p-3 text-sm',
                mode === value
                  ? 'border-(--ac-mid) bg-(--ac-mid)/10'
                  : 'border-neutral-200 dark:border-(--hub-border)',
              ].join(' ')}
            >
              <input
                type="radio"
                name="session-mode"
                value={value}
                checked={mode === value}
                onChange={() => setMode(value)}
                className="mt-1 accent-(--ac-strong)"
              />
              <span>
                <span className="block font-medium">{t(`l6.searchSession.mode.${value}`)}</span>
                <span className="block text-xs text-tertiary">
                  {t(`l6.searchSession.mode.${value}.hint`)}
                </span>
              </span>
            </label>
          ))}
        </fieldset>

        <div className="mt-4 space-y-2">
          <span className="text-sm font-medium">{t('l6.searchSession.order.legend')}</span>
          <div className="flex flex-wrap gap-2">
            {ORDERS.map((value) => (
              <button
                key={value}
                type="button"
                onClick={() => setOrder(value)}
                aria-pressed={order === value}
                className={[
                  'rounded-full border px-3 py-1 text-xs',
                  order === value
                    ? 'border-(--ac-mid) bg-(--ac-soft) text-(--ac-strong)'
                    : 'border-neutral-200 text-secondary dark:border-(--hub-border)',
                ].join(' ')}
              >
                {t(`l6.searchSession.order.${value}`)}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-4 space-y-1">
          <label htmlFor="session-cap" className="text-sm font-medium">
            {t('l6.searchSession.size.label', { cap: SEARCH_SESSION_CAP })}
          </label>
          <input
            id="session-cap"
            type="number"
            min={1}
            max={SEARCH_SESSION_CAP}
            value={cap}
            onChange={(event) => setCap(Number(event.target.value))}
            className="w-24 rounded-xl border border-neutral-200 bg-white/70 px-2 py-1 text-sm tabular-nums dark:border-(--hub-border) dark:bg-(--hub-panel)/60"
          />
          {capTooHigh && (
            <p className="text-xs text-rose-600 dark:text-rose-400">
              {t('l6.searchSession.size.tooHigh', { cap: SEARCH_SESSION_CAP })}
            </p>
          )}
          <p className="text-xs text-tertiary">{t('l6.searchSession.size.hint')}</p>
        </div>

        <div className="mt-4">
          {busy && !plan ? (
            <Skeleton className="h-16 w-full" />
          ) : error === 'empty-result' ? (
            <EmptyState
              title={t('l6.searchSession.empty.title')}
              action={
                <button
                  type="button"
                  onClick={() => search && onWiden(search.query)}
                  className="text-sm font-medium text-(--ac-strong) underline-offset-2 hover:underline dark:text-(--ac-text)"
                >
                  {t('l6.searchSession.empty.widen')}
                </button>
              }
            >
              {t('l6.searchSession.empty.body')}
            </EmptyState>
          ) : error === 'all-excluded' ? (
            <EmptyState
              title={t('l6.searchSession.excluded.title')}
              action={
                <button
                  type="button"
                  onClick={() => setMode('practice')}
                  className="text-sm font-medium text-(--ac-strong) underline-offset-2 hover:underline dark:text-(--ac-text)"
                >
                  {t('l6.searchSession.excluded.practise')}
                </button>
              }
            >
              {t('l6.searchSession.excluded.body')}
            </EmptyState>
          ) : error ? (
            <p role="alert" className="text-sm text-rose-600 dark:text-rose-400">
              {t('l6.searchSession.error')}
            </p>
          ) : plan ? (
            <div className="space-y-1 text-sm">
              <p className="font-medium">
                {t('l6.searchSession.count', { n: plan.session.queue.length })}
              </p>
              {plan.session.excluded.total > 0 && (
                <p className="text-xs text-tertiary">
                  {t('l6.searchSession.excluded.count', {
                    n: plan.session.excluded.total,
                    suspended: plan.session.excluded.suspended,
                    buried: plan.session.excluded.buried,
                    retired: plan.session.excluded.retired,
                  })}
                </p>
              )}
              <p className="text-xs text-tertiary">
                {plan.session.mode === 'count'
                  ? t('l6.searchSession.note.count')
                  : t('l6.searchSession.note.practice')}
              </p>
            </div>
          ) : null}
        </div>

        <div className="mt-4 flex items-center justify-end gap-2">
          <Button variant="secondary" onClick={onClose}>
            {t('l6.searchSession.cancel')}
          </Button>
          <Button onClick={start} disabled={!plan || busy}>
            {t('l6.searchSession.start')}
          </Button>
        </div>
      </MotionSurface>
    </Sheet>
  )
}
