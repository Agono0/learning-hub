/**
 * Message keys owned by slice S4-S60: the label half of metrics that used to be one string with
 * the number built in (`ADL: {n}%`). The label and the unit are keyed here and the number is added
 * by `formatMetric` in apps/web/src/lib/studio-a11y.ts, so in an Arabic page the colon stays with
 * the label and the percent sign stays on the digits. Add keys here, in both locales, and nowhere
 * else.
 */
export const ar: Record<string, string> = {
  's60.section.focusedMinutes':
    'دقائق التركيز يوميًا، آخر {count, plural, zero {لا أيام} one {يوم واحد} two {يومين} few {# أيام} many {# يومًا} other {# يوم}}',
  's60.section.focusMetrics': 'مقاييس التركيز',
  's60.unit.percent': '٪',
  's60.radar.adl': 'ADL',
  's60.radar.pdl': 'PDL',
  's60.radar.overload': 'الحمل الزائد',
  's60.radar.zpdActive': '⚡ عرض نطاق ZPD النشط',
}
