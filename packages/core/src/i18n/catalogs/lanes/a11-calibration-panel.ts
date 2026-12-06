/**
 * Message keys owned by lane A11: the learner's own calibration panel on /metacognition
 * (spec 46.02 MTC-206). Both locales live here and nowhere else.
 */
export const en: Record<string, string> = {
  'mtc.real.title': 'Your calibration',
  'mtc.real.loading': 'Reading your review history',
  'mtc.real.error': 'Could not load your calibration. Try again.',
  'mtc.real.retry': 'Try again',
  'mtc.real.empty.title': 'Not enough data yet',
  'mtc.real.empty.body':
    'Review cards and mark how sure you were. With {min, plural, zero {no rated reviews} one {# rated review} two {# rated reviews} few {# rated reviews} many {# rated reviews} other {# rated reviews}} or more this panel shows your calibration. You have {count, plural, zero {no reviews} one {# review} two {# reviews} few {# reviews} many {# reviews} other {# reviews}}.',
  'mtc.real.drill.title': 'Confident misses to retest',
  'mtc.real.drill.body':
    'You missed these while feeling sure. Errors made with high confidence are the ones most worth correcting.',
  'mtc.real.drill.none': 'No confident misses in your recent reviews.',
  'mtc.real.drill.card': 'Card {id}',
  'mtc.real.sample': '{count} reviews used',
}
