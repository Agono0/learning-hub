'use client'

/**
 * CloseOutCard: the end-of-study-day check-in (spec 19.4, PLN-134). After the study day boundary it shows
 * what was planned, what was done and how many reviews were done for the day that just ended, then asks one
 * optional question. No score, no grade, no streak warning. Skipping keeps only the skip time. Nothing here
 * changes a review date or the plan.
 *
 * Done minutes and reviews come from GET /api/study-days, bucketed in the learner's zone. Persistence is on this device only (localStorage): the page snapshots today's numbers while it is open,
 * and the card reads yesterday's snapshot after the boundary. A day nobody opened the planner has no
 * snapshot, so it has no close-out. Both limits are stated in the PR. Storage is read in effects so the
 * server and first client render match.
 */
import React, { useEffect, useMemo, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { MoonStar } from 'lucide-react'
import { createTranslator } from '@learning-hub/core'
import {
  MAX_ANSWER_LENGTH,
  mergeDaySnapshot,
  nextPrompt,
  parseCloseOutRecords,
  parseSnapshots,
  pendingCloseOut,
  pruneSnapshots,
  recordCloseOut,
  unfinishedMinutes,
  type CloseOutRecord,
  type DaySnapshot,
} from '@learning-hub/core/planner/close-out'
import { studyDayInZone } from '@learning-hub/core/planner/study-days'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { Button, TextArea } from '@/ui'

const SNAP_KEY = 'lh.planner.daySnapshots.v1'
const REC_KEY = 'lh.planner.closeOuts.v1'

interface StudyDaysLite {
  today: string
  days: { day: string; focusMinutes: number; reviews: number }[]
}

/** The learner's planning zone: the L3 setting, else this browser's zone. Read in effects only. */
function zoneOrLocal(setting: string | undefined): string {
  return setting && setting.length > 0 ? setting : Intl.DateTimeFormat().resolvedOptions().timeZone
}

function read(key: string): unknown {
  try {
    const raw = window.localStorage.getItem(key)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}
function write(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage full or blocked: the close-out just will not persist. Nothing else depends on it.
  }
}

export function CloseOutCard({ plannedMinutes }: { plannedMinutes: number | undefined }) {
  const locale = useStoredSetting<string>('language.locale')
  const dayStartHour = useStoredSetting<number>('calendar.day-start-hour')
  const { t, dir } = useMemo(() => createTranslator(locale), [locale])
  const zoneSetting = useStoredSetting<string>('calendar.timezone')
  const [zone, setZone] = useState<string | null>(null)
  // Totals per study day come from the server in the learner zone (not the UTC-day dashboard figure).
  const dash = useQuery<StudyDaysLite>({
    queryKey: ['study-days', zone, dayStartHour],
    enabled: zone !== null,
    queryFn: () =>
      apiGet<StudyDaysLite>(
        `/api/study-days?zone=${encodeURIComponent(zone ?? 'UTC')}&dayStartHour=${dayStartHour ?? 0}&days=14`,
      ),
  })
  const [snapshots, setSnapshots] = useState<DaySnapshot[]>([])
  const [records, setRecords] = useState<CloseOutRecord[]>([])
  const [today, setToday] = useState<string | null>(null)
  const [ready, setReady] = useState(false)
  const [answer, setAnswer] = useState('')

  useEffect(() => {
    setSnapshots(parseSnapshots(read(SNAP_KEY)))
    setRecords(parseCloseOutRecords(read(REC_KEY)))
    const z = zoneOrLocal(zoneSetting)
    setZone(z)
    setToday(studyDayInZone(new Date(), z, dayStartHour ?? 0))
    setReady(true)
  }, [dayStartHour, zoneSetting])

  // Snapshot today's numbers while the planner is open.
  useEffect(() => {
    if (!ready || !today || plannedMinutes === undefined || !dash.data) return
    const row = dash.data.days.find((d) => d.day === today)
    setSnapshots((all) => {
      const prev = all.find((s) => s.dayKey === today)
      const merged = mergeDaySnapshot(prev, {
        dayKey: today,
        plannedMinutes,
        doneMinutes: row?.focusMinutes ?? 0,
        reviewsDone: row?.reviews ?? 0,
      })
      // Days already snapshotted get their done numbers refreshed from the server totals (late sessions).
      const refreshed = all
        .filter((s) => s.dayKey !== today)
        .map((s) => {
          const d = dash.data?.days.find((x) => x.day === s.dayKey)
          return d
            ? {
                ...s,
                doneMinutes: Math.max(s.doneMinutes, d.focusMinutes),
                reviewsDone: Math.max(s.reviewsDone, d.reviews),
              }
            : s
        })
      const next = pruneSnapshots([merged, ...refreshed])
      write(SNAP_KEY, next)
      return next
    })
  }, [ready, today, plannedMinutes, dash.data])

  const pending = today ? pendingCloseOut(snapshots, records, today) : null
  const prompt = useMemo(() => nextPrompt(records), [records])
  if (!ready || !pending) return null

  const finish = (skipped: boolean) => {
    const next = recordCloseOut(records, {
      dayKey: pending.dayKey,
      promptId: prompt,
      answer,
      skipped,
      at: new Date(),
    })
    write(REC_KEY, next)
    setRecords(next)
    setAnswer('')
  }

  const left = unfinishedMinutes(pending)
  const stat = (label: string, value: number) => (
    <div className="rounded-2xl bg-black/5 px-3 py-2 dark:bg-white/5">
      <div className="text-lg font-semibold tabular-nums text-strong">{value}</div>
      <div className="text-xs text-tertiary">{label}</div>
    </div>
  )

  return (
    <section
      dir={dir}
      aria-label={t('l6.closeOut.title')}
      className="mb-4 rounded-2xl border border-black/10 bg-white/60 p-4 backdrop-blur dark:border-white/10 dark:bg-white/5"
    >
      <h2 className="mb-1 flex items-center gap-2 text-sm font-semibold text-strong">
        <MoonStar className="h-4 w-4 text-indigo-500" aria-hidden />
        {t('l6.closeOut.title')}
      </h2>
      <p className="mb-3 text-xs text-tertiary">{t('l6.closeOut.day', { day: pending.dayKey })}</p>
      <div className="mb-3 grid grid-cols-3 gap-2">
        {stat(t('l6.closeOut.planned'), pending.plannedMinutes)}
        {stat(t('l6.closeOut.done'), pending.doneMinutes)}
        {stat(t('l6.closeOut.reviews'), pending.reviewsDone)}
      </div>
      {left > 0 && (
        <p className="mb-3 text-xs text-secondary">{t('l6.closeOut.left', { min: left })}</p>
      )}
      <TextArea
        label={t(`l6.closeOut.prompt.${prompt}`)}
        hint={t('l6.closeOut.optional')}
        rows={2}
        maxLength={MAX_ANSWER_LENGTH}
        value={answer}
        onChange={(e) => setAnswer(e.target.value)}
      />
      <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
        <Button variant="ghost" onClick={() => finish(true)}>
          {t('l6.closeOut.skip')}
        </Button>
        <Button onClick={() => finish(false)}>{t('l6.closeOut.done.button')}</Button>
      </div>
      <p className="mt-2 text-xs text-tertiary">{t('l6.closeOut.note')}</p>
    </section>
  )
}
