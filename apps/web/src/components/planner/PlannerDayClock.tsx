'use client'

/**
 * PlannerDayClock - today as one clock (direction B).
 *
 * The shipped page listed the day three times (a next-block panel, a day list, and a card with its
 * own list) and never showed *when* the plan happens. This is that picture, once: a 06:00-23:00 rail
 * with the calendar's busy time behind it, the day's blocks on it in their own tones, and a line for
 * now. The rail draws; it does not act. The one action the day is asking for sits in the panel
 * header, and every per-block action sits behind the panel's "Start times and actions" line.
 *
 * It is a picture, so it is exposed as one: `role="img"` with a sentence naming the count and the
 * span, and the bands inside are hidden from assistive tech. The same blocks, with their times and
 * their actions, are in the disclosure under it - a screen reader reads the list, not the drawing.
 */
import React from 'react'
import { useAppTranslator } from '@/lib/use-app-translator'
import { formatAppClock } from '@/lib/format'
import {
  CLOCK_MIN_BAND_PX,
  CLOCK_TICKS,
  CLOCK_WINDOW,
  clockHeight,
  clockPercent,
  clockVisible,
} from './planner-day-clock'
import './planner-lane-catalogs'

export interface ClockBusyPeriod {
  calendarId: string
  startMinute: number
  endMinute: number
  title: string | null
}

export interface ClockBand {
  id: string
  startMinute: number
  endMinute: number
  label: string
  /** `done` and `in-progress` come from the focus screen; `moved` and `unplaced` from the conflict rules. */
  tone: 'planned' | 'done' | 'running' | 'moved' | 'unplaced'
}

const TONE: Record<ClockBand['tone'], string> = {
  planned: 'border-indigo-500/40 bg-indigo-500/10 text-strong',
  running: 'border-indigo-600 bg-indigo-500/20 text-strong',
  done: 'border-emerald-600/40 bg-emerald-500/10 text-secondary',
  moved: 'border-amber-500/50 bg-amber-500/10 text-strong',
  unplaced: 'border-rose-500/50 bg-rose-500/10 text-strong',
}

export function PlannerDayClock({
  bands,
  busy,
  nowMinute,
  className,
}: {
  bands: readonly ClockBand[]
  busy: readonly ClockBusyPeriod[]
  nowMinute: number
  className?: string
}) {
  const { t } = useAppTranslator()
  const first = bands.length > 0 ? Math.min(...bands.map((band) => band.startMinute)) : null
  const last = bands.length > 0 ? Math.max(...bands.map((band) => band.endMinute)) : null
  const label =
    first === null || last === null
      ? t('pln.page.clockEmpty')
      : t('pln.page.clockLabel', {
          count: bands.length,
          first: formatAppClock(first),
          last: formatAppClock(last),
        })

  return (
    <div
      role="img"
      aria-label={label}
      className={className ?? 'relative h-[19rem]'}
      data-planner-clock=""
    >
      <div aria-hidden="true" className="absolute inset-0">
        {CLOCK_TICKS.map((hour) => (
          <div
            key={hour}
            className="absolute inset-x-0 flex items-center gap-2"
            style={{ top: `${clockPercent(hour * 60)}%` }}
          >
            <span
              className="w-10 shrink-0 font-mono text-[10px] tabular-nums text-tertiary"
              dir="ltr"
            >
              {formatAppClock(hour * 60)}
            </span>
            <span className="h-px grow bg-neutral-200 dark:bg-(--hub-border)" />
          </div>
        ))}

        <div className="absolute inset-y-0 start-10 end-0">
          {busy.map((period) => (
            <div
              key={`${period.calendarId}-${period.startMinute}`}
              className="absolute inset-x-0 overflow-hidden rounded bg-neutral-500/10 px-1.5 text-[10px] leading-4 text-tertiary"
              style={{
                top: `${clockPercent(period.startMinute)}%`,
                height: `${clockHeight(period.startMinute, period.endMinute)}%`,
                minHeight: CLOCK_MIN_BAND_PX,
              }}
            >
              <span className="block truncate">{period.title ?? t('pln.page.clockBusy')}</span>
            </div>
          ))}

          {bands.map((band) => (
            <div
              key={band.id}
              className={`absolute inset-x-0 flex items-center gap-2 overflow-hidden rounded-md border px-1.5 ${TONE[band.tone]}`}
              style={{
                top: `${clockPercent(band.startMinute)}%`,
                height: `${clockHeight(band.startMinute, band.endMinute)}%`,
                minHeight: CLOCK_MIN_BAND_PX,
              }}
              data-clock-band={band.tone}
            >
              <span className="truncate text-xs font-medium">{band.label}</span>
              <span
                className="ms-auto shrink-0 font-mono text-[10px] tabular-nums text-tertiary"
                dir="ltr"
              >
                {formatAppClock(band.startMinute)}
              </span>
            </div>
          ))}

          {clockVisible(nowMinute) ? (
            <div
              className="pointer-events-none absolute inset-x-0 flex items-center gap-1"
              style={{ top: `${clockPercent(nowMinute)}%` }}
            >
              {/* The line first and the word at its end: the label used to sit on the block it
                  crossed and covered the block's own name. */}
              <span className="h-px grow bg-rose-600" />
              <span className="rounded-full bg-rose-600 px-1.5 text-[10px] font-semibold text-neutral-50">
                {t('pln.page.clockNow')}
              </span>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  )
}

export { CLOCK_WINDOW }
