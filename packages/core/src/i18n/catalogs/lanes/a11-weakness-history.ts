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
  'a11.weaknessHistory.retry': 'Try again',
}
