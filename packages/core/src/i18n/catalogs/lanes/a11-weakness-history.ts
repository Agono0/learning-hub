/**
 * Message keys owned by lane 11 for the weakness history panel (spec 46.06 MTC-605).
 * Add this lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole
 * catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'a11.weaknessHistory.title': 'Weakness history',
  'a11.weaknessHistory.body':
    'One row a day, counted from the same cards the radar reads. Nothing here changes a card or a due date.',
  'a11.weaknessHistory.lastChecked': 'Last checked',
  'a11.weaknessHistory.never': 'not recorded yet',
  'a11.weaknessHistory.leeches': 'Leeches',
  'a11.weaknessHistory.overconfident': 'High-confidence misses',
  'a11.weaknessHistory.improving': 'improving',
  'a11.weaknessHistory.worsening': 'worsening',
  'a11.weaknessHistory.steady': 'steady',
  'a11.weaknessHistory.unknown': 'no comparison yet',
  'a11.weaknessHistory.needTwo': 'The direction appears once there are two days to compare.',
  'a11.weaknessHistory.days': '{count, plural, =0 {no days} one {# day} other {# days}} recorded',
  'a11.weaknessHistory.threshold': 'A card counts as a leech at {threshold} lapses.',
  'a11.weaknessHistory.checkToday': 'Check today',
  'a11.weaknessHistory.failed': 'The history did not load. Try again.',
}

export const ar: Record<string, string> = {
  'a11.weaknessHistory.title': 'تاريخ الضعف',
  'a11.weaknessHistory.body':
    'صف واحد كل يوم، محسوب من البطاقات نفسها التي يقرأها الرادار. لا شيء هنا يغيّر بطاقة أو موعد استحقاق.',
  'a11.weaknessHistory.lastChecked': 'آخر فحص',
  'a11.weaknessHistory.never': 'لم يُسجَّل بعد',
  'a11.weaknessHistory.leeches': 'البطاقات المتعثرة',
  'a11.weaknessHistory.overconfident': 'أخطاء بثقة عالية',
  'a11.weaknessHistory.improving': 'تحسّن',
  'a11.weaknessHistory.worsening': 'تراجع',
  'a11.weaknessHistory.steady': 'ثابت',
  'a11.weaknessHistory.unknown': 'لا مقارنة بعد',
  'a11.weaknessHistory.needTwo': 'يظهر الاتجاه عندما يتوفر يومان للمقارنة.',
  'a11.weaknessHistory.days':
    '{count, plural, zero {لا أيام} one {يوم واحد} two {يومان} few {# أيام} many {# يومًا} other {# يوم}} مسجّلة',
  'a11.weaknessHistory.threshold': 'تُحتسب البطاقة متعثرة عند {threshold} تعثّرات.',
  'a11.weaknessHistory.checkToday': 'افحص اليوم',
  'a11.weaknessHistory.failed': 'لم يتم تحميل التاريخ. حاول مرة أخرى.',
}
