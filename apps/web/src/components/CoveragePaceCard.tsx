'use client'

/**
 * CoveragePaceCard: how much of the syllabus is left against the course's nearest exam (spec 19, PLN-121).
 * It shows the countdown, the minutes per study day needed, and whether that fits the learner's own daily
 * capacity, with no promise attached. The learner's own calendar day is read in an effect (never during
 * render) and sent to the server, so the count never depends on the server's UTC day. Loading, error and
 * "no exam" states all say what to do next.
 */
import React, { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { CalendarClock } from 'lucide-react'
import { dayKeyInZone, dayLengthHours } from '@learning-hub/core/planning-zones/index'
import { MINUTES_PER_DAY } from '@learning-hub/core/study-calendar/days'
import { apiGet } from '@/lib/transport'
import { useStoredSetting } from '@/lib/settings-store'
import { useCalendarPrefs } from '@/lib/use-calendar-prefs'
import { Button, LoadingStatus, Skeleton, TextField } from '@/ui'
import { useAppTranslator } from '@/lib/use-app-translator'
import '@/ui/lane-catalogs/subsets/src-components--l6-learning-capture'

type Pace =
  | { kind: 'review-only' }
  | { kind: 'no-days'; remainingMinutes: number }
  | {
      kind: 'pace'
      remainingMinutes: number
      studyDays: number
      perDayMinutes: number
      deficitPerDay: number
      percentOver: number
      estimatedLessons: number
    }

type Countdown =
  { kind: 'days'; days: number } | { kind: 'today' } | { kind: 'past'; daysAgo: number }

interface PaceResponse {
  courseId: number
  exam: { id: number; date: string; countdown: Countdown } | null
  lessonCount?: number
  pace?: Pace
}

export function CoveragePaceCard({ courseId }: { courseId: number }) {
  const locale = useStoredSetting<string>('language.locale')
  const { t, dir } = useAppTranslator(locale)
  // Read in an effect so server and first client render match (no hydration mismatch).
  // The resolver owns the zone and its device fallback.
  const { zone: savedZone } = useCalendarPrefs()
  const [today, setToday] = useState<string | null>(null)
  const [zone, setZone] = useState<string | null>(null)
  const [capacity, setCapacity] = useState('60')
  // The planning day is the learner's calendar day in their planning zone (the saved zone, or this device's
  // when none is saved), so a trip or a late night never moves the exam countdown by a day.
  useEffect(() => {
    setZone(savedZone)
    setToday(dayKeyInZone(new Date(), savedZone))
  }, [savedZone])
  const dayHours = today && zone ? dayLengthHours(today, zone) : 24

  // The plural block takes the number itself and applies the reader's numerals preference. A
  // fractional day length is held to one decimal, which is the digit the reader sees, so the form
  // the block picks always agrees with the number printed in it.
  const dayHoursCount = Number.isInteger(dayHours) ? dayHours : Number(dayHours.toFixed(1))

  const cap = /^\d{1,4}$/.test(capacity.trim()) ? Number(capacity.trim()) : null
  const q = useQuery({
    queryKey: ['curriculum-pace', courseId, today, cap],
    queryFn: () =>
      apiGet<PaceResponse>(
        `/api/curriculum/pace?courseId=${courseId}&today=${today}&capacity=${cap}`,
      ),
    enabled: today !== null && cap !== null && cap <= 1440,
  })

  const countdown = (c: Countdown): string =>
    c.kind === 'days'
      ? t('l6.pace.inDays', { n: c.days })
      : c.kind === 'today'
        ? t('l6.pace.today')
        : t('l6.pace.past', { n: c.daysAgo })

  const body = (r: PaceResponse) => {
    if (!r.exam || !r.pace) return <p className="text-sm text-secondary">{t('l6.pace.noExam')}</p>
    const p = r.pace
    return (
      <div className="space-y-1.5 text-sm">
        <p className="font-medium text-strong">{countdown(r.exam.countdown)}</p>
        {p.kind === 'review-only' && <p className="text-secondary">{t('l6.pace.reviewOnly')}</p>}
        {p.kind === 'no-days' && (
          <p className="text-secondary">{t('l6.pace.noDays', { min: p.remainingMinutes ?? 0 })}</p>
        )}
        {p.kind === 'pace' && (
          <>
            <p className="text-secondary">
              {t('l6.pace.perDay', { min: p.perDayMinutes ?? 0, days: p.studyDays ?? 0 })}
            </p>
            <p
              className={
                p.deficitPerDay > 0 ? 'text-amber-600 dark:text-amber-400' : 'text-secondary'
              }
            >
              {p.deficitPerDay > 0
                ? t('l6.pace.over', { min: p.deficitPerDay ?? 0, pct: p.percentOver })
                : t('l6.pace.fits')}
            </p>
            {p.estimatedLessons > 0 && (
              <p className="text-xs text-tertiary">
                {t('l6.pace.estimated', { n: p.estimatedLessons })}
              </p>
            )}
          </>
        )}
      </div>
    )
  }

  return (
    <section
      dir={dir}
      aria-label={t('l6.pace.title')}
      className="rounded-2xl border border-black/10 bg-white/60 p-4 backdrop-blur dark:border-white/10 dark:bg-white/5"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-sm font-semibold text-strong">
          <CalendarClock className="h-4 w-4 text-indigo-500" aria-hidden />
          {t('l6.pace.title')}
        </h2>
        <TextField
          label={t('l6.pace.capacity')}
          className="w-44"
          inputMode="numeric"
          value={capacity}
          error={
            cap === null || cap > MINUTES_PER_DAY
              ? t('l6.pace.capacityError', { min: 0, max: MINUTES_PER_DAY })
              : undefined
          }
          onChange={(e) => setCapacity(e.target.value)}
        />
      </div>
      {zone && (
        <p className="mb-2 text-xs text-tertiary">
          {t('l6.pace.zone', { zone })}
          {dayHours !== 24 &&
            ` ${t('l6.pace.dayLength', {
              h: dayHoursCount,
              zone,
            })}`}
        </p>
      )}
      {q.isError ? (
        <div role="alert" className="flex items-center gap-3 text-sm text-danger-text">
          <span>{t('l6.pace.error')}</span>
          <Button variant="secondary" onClick={() => void q.refetch()}>
            {t('l6.pace.retry')}
          </Button>
        </div>
      ) : q.data ? (
        body(q.data)
      ) : (
        <div>
          <LoadingStatus label="Loading your pace…" />
          <Skeleton className="h-12 w-full rounded-xl" />
        </div>
      )}
    </section>
  )
}
