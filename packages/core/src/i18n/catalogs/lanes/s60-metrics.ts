/**
 * Message keys owned by slice S4-S60: the label half of metrics that used to be one string with
 * the number built in (`ADL: {n}%`). The label and the unit are keyed here and the number is added
 * by `formatMetric` in apps/web/src/lib/studio-a11y.ts, so in an Arabic page the colon stays with
 * the label and the percent sign stays on the digits. Add keys here, in both locales, and nowhere
 * else.
 */
export const en: Record<string, string> = {
  's60.section.focusedMinutes':
    'Focused minutes per day, last {count, plural, one {# day} other {# days}}',
  's60.section.focusMetrics': 'Focus metrics',
  's60.unit.percent': '%',
  's60.radar.adl': 'ADL',
  's60.radar.pdl': 'PDL',
  's60.radar.overload': 'Overload',
  's60.radar.zpdActive': '⚡ Active ZPD Bandwidth',
}
