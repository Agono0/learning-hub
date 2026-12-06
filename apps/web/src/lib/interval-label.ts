import type { IntervalParts } from '@learning-hub/core/fsrs'
import type { Grade } from '@learning-hub/core/types'

/**
 * Format a due interval for a reader, from the parts core hands out rather than from a finished
 * string (#3222).
 *
 * Core never builds the sentence: it returns the number, the unit and whether the interval is under
 * a minute. The words live in the `u1-duration-units` lane, and they are deliberately asymmetric -
 * English keeps the compact symbol (10m, 4h), Arabic spells the unit with all six plural categories,
 * because a Latin letter inside an Arabic sentence reads as a foreign token and a symbol cannot
 * carry Arabic's plural forms.
 */
type Translate = (key: string, vars?: Record<string, string | number>) => string

const UNIT_KEY: Record<IntervalParts['unit'], string> = {
  minute: 'unit.duration.minutes',
  hour: 'unit.duration.hours',
  day: 'unit.duration.days',
  month: 'unit.duration.months',
  year: 'unit.duration.years',
}

export function formatIntervalParts(parts: IntervalParts, t: Translate): string {
  if (parts.lessThanOne || parts.count === null) return t('unit.duration.lessThanAMinute')
  return t(UNIT_KEY[parts.unit], { count: parts.count })
}

/** A tracked or estimated duration, using the same units and numeral path as grade badges. */
export function formatDurationMs(ms: number, t: Translate): string {
  const minutes = Math.max(0, Math.round(Number.isFinite(ms) ? ms / 60_000 : 0))
  const hours = Math.floor(minutes / 60)
  const unit = (count: number, kind: 'hour' | 'minute') =>
    formatIntervalParts({ count, unit: kind, lessThanOne: false }, t)
  if (hours === 0) return unit(minutes, 'minute')
  if (minutes % 60 === 0) return unit(hours, 'hour')
  return `${unit(hours, 'hour')} ${unit(minutes % 60, 'minute')}`
}

/** The same intervals as a per-grade record, for a surface that draws one badge per grade. */
export function intervalRecord(
  items: readonly { grade: Grade; interval: IntervalParts }[],
): Partial<Record<Grade, IntervalParts>> {
  const out: Partial<Record<Grade, IntervalParts>> = {}
  for (const item of items) out[item.grade] = item.interval
  return out
}

interface GradeMergeable {
  previews?: Record<Grade, string>
  intervals?: Partial<Record<Grade, IntervalParts>>
}

/**
 * What a card looks like after a grade: the response's card row, plus the next previews AND the next
 * intervals. Taking only `previews` leaves a requeued card showing the interval it had before the
 * grade, because the card row carries no intervals of its own (#3222).
 */
export function mergeGradedCard<T extends GradeMergeable>(
  current: T,
  data: {
    card?: Partial<T>
    nextPreviews?: Record<Grade, string>
    nextIntervals?: Partial<Record<Grade, IntervalParts>>
  },
): T {
  return {
    ...current,
    ...data.card,
    previews: data.nextPreviews ?? current.previews,
    intervals: data.nextIntervals ?? current.intervals,
  }
}
