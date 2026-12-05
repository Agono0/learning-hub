import type { IntervalParts } from '@learning-hub/core'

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
