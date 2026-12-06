/**
 * Lane: duration units.
 *
 * The unit a due interval or a badge is measured in, as words a reader can parse. The badge shows
 * a compact symbol in English (`10m`, `4h`, `1.5mo`) because that is the convention English readers
 * already read; Arabic spells the unit, because a Latin letter inside an Arabic sentence reads as a
 * foreign token and the Arabic plural has forms a symbol cannot carry.
 *
 * That asymmetry is deliberate and it is per locale, not per key: English values are one form for
 * every count, Arabic values are the full six categories. Do not "fix" the English ones to match.
 *
 * The number always arrives as `count` and is printed by the plural block, so it goes through the
 * translator's numeral path and follows the reader's digit preference.
 */
export const en = {
  'unit.duration.lessThanAMinute': '<1m',
  'unit.duration.minutes': '{count, plural, one {#m} other {#m}}',
  'unit.duration.hours': '{count, plural, one {#h} other {#h}}',
  'unit.duration.days': '{count, plural, one {#d} other {#d}}',
  'unit.duration.months': '{count, plural, one {#mo} other {#mo}}',
  'unit.duration.years': '{count, plural, one {#y} other {#y}}',
} as const
