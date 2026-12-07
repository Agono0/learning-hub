/**
 * Lane: duration units, Arabic.
 *
 * The English side keeps the compact symbol (`10m`, `4h`); this side spells the unit. A Latin unit
 * letter inside an Arabic sentence reads as a foreign token, and Arabic has six plural categories
 * that a symbol cannot carry: 3 minutes is `3 دقائق` (few), 11 is `11 دقيقة` (many), 1 is
 * `دقيقة واحدة`, 2 is `دقيقتان`.
 *
 * The number is always `#` inside the block, so it is printed by the translator's numeral path and
 * follows the reader's digit preference rather than being pasted in as Latin digits.
 */
export const ar = {
  'unit.duration.lessThanAMinute': 'أقل من دقيقة',
  'unit.duration.minutes':
    '{count, plural, zero {# دقيقة} one {دقيقة واحدة} two {دقيقتان} few {# دقائق} many {# دقيقة} other {# دقيقة}}',
  'unit.duration.hours':
    '{count, plural, zero {# ساعة} one {ساعة واحدة} two {ساعتان} few {# ساعات} many {# ساعة} other {# ساعة}}',
  'unit.duration.days':
    '{count, plural, zero {# يوم} one {يوم واحد} two {يومان} few {# أيام} many {# يومًا} other {# يوم}}',
  'unit.duration.months':
    '{count, plural, zero {# شهر} one {شهر واحد} two {شهران} few {# أشهر} many {# شهرًا} other {# شهر}}',
  'unit.duration.years':
    '{count, plural, zero {# سنة} one {سنة واحدة} two {سنتان} few {# سنوات} many {# سنة} other {# سنة}}',
} as const
