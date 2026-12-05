/**
 * Message keys owned by lane foc-week: the weekly review at /focus/review (spec 08 AMB-904) and the
 * planned-versus-done week view (AMB-1805). Add this lane's keys here, in both locales, and nowhere
 * else. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 *
 * Nothing here grades the week: no percentage, no score, no "behind".
 */
export const en: Record<string, string> = {
  'focWeek.title': 'Weekly review',
  'focWeek.subtitle': 'Three numbers from the week that just ended, and one optional question.',
  'focWeek.weekOf': 'Week of {from} to {to}',
  'focWeek.due': 'This review is open now.',
  'focWeek.nextReview': 'Next review: {date}.',
  'focWeek.weeklyLink': 'The week’s totals and trend are on the weekly review page.',
  'focWeek.loading': 'Loading your week',
  'focWeek.loadFailed': 'your weekly review',

  'focWeek.numbers.sessions': 'Sessions',
  'focWeek.numbers.minutes': 'Focus minutes',
  'focWeek.numbers.days': 'Days with a session',
  'focWeek.bestDay': 'Most focus on {day}.',
  'focWeek.quietDay': 'Least focus on {day}.',

  'focWeek.short': 'A short week, so there is nothing to suggest. The numbers are above.',
  'focWeek.suggestions.title': 'One or two things to try',
  'focWeek.suggest.morning':
    'Move your heaviest sessions to the morning, where your ratings are highest.',
  'focWeek.suggest.evening':
    'Move your heaviest sessions to the evening, where your ratings are highest.',
  'focWeek.suggest.shorter':
    'Split the {minutes} minute sessions into two shorter ones with a break between them.',
  'focWeek.suggest.longer':
    'Lengthen the shortest sessions a little so the time adds up to something.',
  'focWeek.suggest.steady':
    'Keep the same days next week. The week was even enough that nothing needs moving.',

  'focWeek.question.label': 'Anything to remember about this week? You can leave this empty.',
  'focWeek.question.hint': 'Up to {max} characters.',
  'focWeek.question.tooLong': 'That is over {max} characters. Shorten it to save.',
  'focWeek.save': 'Save this review',
  'focWeek.skip': 'Skip this week',
  'focWeek.saved': 'Saved. This review is kept with the week it covers.',
  'focWeek.skipped': 'Skipped. This week stays quiet.',

  'focWeek.pvd.title': 'Planned and done this week',
  'focWeek.pvd.subtitle':
    'Read only. Each day shows what was planned, what you focused, and the blocks you finished.',
  'focWeek.pvd.planned': 'Planned',
  'focWeek.pvd.focused': 'Focused',
  'focWeek.pvd.blocks': 'Blocks done',
  'focWeek.pvd.minutes': '{minutes} min',
  'focWeek.pvd.unplanned': 'Includes {minutes} min that ran on no plan block.',
  'focWeek.pvd.loadFailed': 'the planned and done week',
}
