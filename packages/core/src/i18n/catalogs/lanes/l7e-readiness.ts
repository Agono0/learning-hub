/**
 * Exam readiness studio: the controls, the gauge legend and the gain list. Written as a lane of its
 * own because the directory painted English literals in an Arabic app and no lane covered it.
 */
export const en: Record<string, string> = {
  'readiness.title': 'Your exam',
  'readiness.savedExam': 'Saved exam',
  'readiness.chooseDate': 'Choose an exam date…',
  'readiness.anyDate': 'Or any date',
  'readiness.scenario': 'Review scenario',
  'readiness.cardsPerDay': 'Cards per day',
  'readiness.targetRecall': 'Target recall (%)',
  'readiness.budget': 'Reviews you can fit today',
  'readiness.plan.onSchedule': 'Review every card the day it is due',
  'readiness.plan.capacity': 'Review at most N cards a day',
  'readiness.plan.none': 'Stop reviewing today',
  'readiness.dateNote': 'A date counts through the end of that day. Scenarios are hypothetical: they show what a plan could do, not what will happen.',
  'readiness.empty.title': 'Pick an exam date',
  'readiness.empty.body': 'Choose a saved exam or any date to see how much you are likely to recall on that day.',
  'readiness.loading': 'Working it out…',
  'readiness.error': 'Could not build the forecast. Check the date and try again.',
  'readiness.expired': 'Date has passed',
  'readiness.daysLeft': '{count, plural, one {# day left} other {# days left}}',
  'readiness.noneStudied': 'You have not studied any of these cards yet, so there is nothing to forecast.',
  'readiness.decks.title': 'By deck, weakest first',
  'readiness.skills.title': 'By skill, weakest first',
  'readiness.gains.title': 'Where a review helps most',
  'readiness.gains.summary':
    'The model estimates that if you reviewed {budget, plural, one {the best # card} other {the best # cards}} today and remembered each one, average recall on {date} would move from {before} to {after}.',
  'readiness.gains.unreachable': 'Under the same assumption, {target} on {date} is not reachable with one review per card today.',
  'readiness.gains.already': 'The model already estimates {target} or more on {date} if you stop.',
  'readiness.gains.needed':
    'Under the same assumption, the model estimates about {needed, plural, one {# review} other {# reviews}} today would be needed to reach {target} on {date}.',
  'readiness.gains.caveat': 'An estimate, not a promise. It assumes each card is reviewed once today and answered correctly.',
  'readiness.gains.card': 'Card #{id}',
  'readiness.gains.advice': 'This list is advice only. The button opens your normal review queue, which does not follow this list or its order.',
  'readiness.gains.openQueue': 'Open the review queue',
  'readiness.gauge.baseline': 'If you stop reviewing today',
  'readiness.gauge.planned': 'With the review scenario',
  'readiness.assumptions.summary': 'How to read these numbers',
  'interleaving.copied': '{count, plural, one {Copied # card} other {Copied # cards}}',
  'interleaving.copyUnavailable': 'Clipboard unavailable',
}
