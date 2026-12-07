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
  /** The card row's id: what says a grade response is about this card and not another one. */
  id?: number
  previews?: Record<Grade, string>
  intervals?: Partial<Record<Grade, IntervalParts>>
}

/** What a grade response did to the card it was merged into. */
export type GradeMergeResult<T> =
  | { refused: false; card: T }
  | {
      refused: true
      /** The card the caller passed in, unchanged: nothing from the response was written to it. */
      card: T
      /** The id of the card the caller held. */
      expectedCardId: number
      /** The id of the card the response was about. */
      responseCardId: number
    }

/**
 * What a card looks like after a grade: the response's card row, plus the next previews AND the next
 * intervals. Taking only `previews` leaves a requeued card showing the interval it had before the
 * grade, because the card row carries no intervals of its own (#3222).
 *
 * A response for a card other than the one it was called with is refused, not merged (#5677). The
 * grade API answers for the card in its request, and the caller is holding whatever card is on
 * screen by the time the answer lands: a hands-free voice loop spends seconds speaking before it
 * posts, so the person can grade, advance or end the session in between. Spreading such a response
 * over the current card writes the earlier card's schedule onto a card nobody graded, and the undo
 * entry then holds the wrong card. Refusing is the last line of defence, so the refusal is reported
 * in the result instead of being swallowed: the caller gets the card back unchanged and both ids.
 *
 * A response that carries no card id cannot be checked, so it merges as before; the caller's own
 * check against the card it posted for is what covers that case.
 */
export function mergeGradedCard<T extends GradeMergeable>(
  current: T,
  data: {
    card?: Partial<T>
    nextPreviews?: Record<Grade, string>
    nextIntervals?: Partial<Record<Grade, IntervalParts>>
  },
): GradeMergeResult<T> {
  const expectedCardId = current.id
  const responseCardId = data.card?.id
  if (
    expectedCardId !== undefined &&
    responseCardId !== undefined &&
    responseCardId !== expectedCardId
  ) {
    return { refused: true, card: current, expectedCardId, responseCardId }
  }
  return {
    refused: false,
    card: {
      ...current,
      ...data.card,
      previews: data.nextPreviews ?? current.previews,
      intervals: data.nextIntervals ?? current.intervals,
    },
  }
}
