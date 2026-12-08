'use client'

/**
 * CatchUpCard: the offer after three or more missed study days (spec 19.4, PLN-135). It says how many
 * planned lesson minutes are behind, the day they would clear at today's pace and at a raised daily
 * capacity the learner picks, and offers "keep this pace" (hide for a week) or "drop the backlog" (no
 * guilt, no confirmation loop). It is advice only: it does not write blocks and never moves a review.
 *
 * Numbers come from the day snapshots the close-out card keeps on this device, so the offer only
 * exists on a device that has been used for planning. Storage is read in effects.
 */
import React, { useEffect, useMemo, useState } from 'react'
import { LifeBuoy } from 'lucide-react'
import {
  BACKLOG_WINDOW_DAYS,
  backlogMinutes,
  clearingPlan,
  missedDaysInARow,
  offerAllowed,
} from '@learning-hub/core/planner/catch-up'
import { dailyCapacity } from '@learning-hub/core/planner/daily-target'
import { addDayKeys } from '@learning-hub/core/planning-zones/index'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, SelectField } from '@/ui'
import { useStudyDays } from './use-study-days'
import { useAppTranslator } from '@/lib/use-app-translator'
import './planner-lane-catalogs'

/** "Keep my pace" is a preference about this screen, so it stays on this device. */
const OFFER_KEY = 'lh.planner.catchUpOffer.v1'

interface Props {
  blocks: { day: number; minutes: number }[] | undefined
  weeklyMinutes: number | undefined
  restDay: number | null | undefined
}

function readOffer(): string | null {
  try {
    const raw = window.localStorage.getItem(OFFER_KEY)
    const v = raw ? JSON.parse(raw) : null
    return typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : null
  } catch {
    return null
  }
}

export function CatchUpCard({ blocks, weeklyMinutes, restDay }: Props) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir, locale: resolved } = useAppTranslator(locale)
  const { ledger, close } = useStudyDays()
  const [lastOffer, setLastOffer] = useState<string | null>(null)
  const [extra, setExtra] = useState('30')
  useEffect(() => setLastOffer(readOffer()), [])

  const data = ledger.data
  const today = data?.today ?? null
  const snapshots = data?.snapshots
  const records = data?.records

  const view = useMemo(() => {
    if (!today || !snapshots || !records || weeklyMinutes === undefined || !blocks) return null
    const missed = missedDaysInARow(snapshots, today)
    if (!offerAllowed(missed, lastOffer, today)) return null
    const backlog = backlogMinutes(snapshots, records, today)
    if (backlog.minutes <= 0) return null
    const planned = Array.from({ length: 7 }, (_, d) =>
      blocks.filter((b) => b.day === d).reduce((a, b) => a + b.minutes, 0),
    )
    const capacity = dailyCapacity(weeklyMinutes, restDay ?? null)
    const common = {
      backlogMinutes: backlog.minutes,
      startDay: addDayKeys(today, 1),
      plannedByWeekday: planned,
      restDay: restDay ?? null,
    }
    return {
      missed,
      backlog,
      capacity,
      now: clearingPlan({ ...common, capacity }),
      raised: clearingPlan({ ...common, capacity: capacity + Number(extra) }),
    }
  }, [today, snapshots, records, weeklyMinutes, blocks, restDay, lastOffer, extra])

  if (!view || !today) return null

  const fmt = (key: string | null) =>
    key
      ? new Intl.DateTimeFormat(resolved, { dateStyle: 'medium', timeZone: 'UTC' }).format(
          new Date(`${key}T00:00:00Z`),
        )
      : t('l6.catchUp.noDate')

  const keep = () => {
    try {
      window.localStorage.setItem(OFFER_KEY, JSON.stringify(today))
    } catch {
      // Nothing else depends on this write.
    }
    setLastOffer(today)
  }
  const drop = () => {
    // Close yesterday: the backlog sums only the days after the newest closed day, and the close syncs.
    close.mutate({ day: addDayKeys(today, -1), status: 'closed', promptId: 'catch-up-drop' })
    keep()
  }

  return (
    <section
      dir={dir}
      aria-label={t('l6.catchUp.title')}
      className="mb-4 rounded-2xl border border-black/10 bg-white/60 p-4 backdrop-blur dark:border-white/10 dark:bg-white/5"
    >
      <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold text-strong">
        <LifeBuoy className="h-4 w-4 text-indigo-500" aria-hidden />
        {t('l6.catchUp.title')}
      </h2>
      <p className="mb-2 text-sm text-secondary">
        {t('l6.catchUp.body', { min: view.backlog.minutes ?? 0, days: view.backlog.days ?? 0 })}
      </p>
      {view.backlog.excludedOlder && (
        <p className="mb-2 text-xs text-tertiary">
          {t('l6.catchUp.older', { days: BACKLOG_WINDOW_DAYS })}
        </p>
      )}
      <ul className="mb-3 space-y-1 text-sm">
        <li>
          {t('l6.catchUp.clearNow', { min: view.capacity ?? 0, date: fmt(view.now.clearDate) })}
        </li>
        <li>
          {t('l6.catchUp.clearRaised', {
            min: view.capacity + Number(extra),
            date: fmt(view.raised.clearDate),
          })}
        </li>
      </ul>
      <SelectField
        label={t('l6.catchUp.raise')}
        className="mb-3 w-56"
        value={extra}
        onChange={(e) => setExtra(e.target.value)}
      >
        {[15, 30, 60].map((n) => (
          <option key={n} value={String(n)}>
            {t('l6.catchUp.plus', { min: n })}
          </option>
        ))}
      </SelectField>
      <p className="mb-3 text-xs text-tertiary">{t('l6.catchUp.note')}</p>
      <div className="flex flex-wrap items-center justify-end gap-2">
        <Button variant="ghost" onClick={drop}>
          {t('l6.catchUp.drop')}
        </Button>
        <Button variant="secondary" onClick={keep}>
          {t('l6.catchUp.keep')}
        </Button>
      </div>
    </section>
  )
}
