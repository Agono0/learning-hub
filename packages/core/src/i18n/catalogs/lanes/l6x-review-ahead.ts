/**
 * Message keys owned by the flashcards lane for reviewing ahead of schedule
 * (spec 10.61 SAH-001). Add this lane's keys here, in both locales, and nowhere else.
 * Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'l6x.ahead.title': 'Review ahead',
  'l6x.ahead.subtitle':
    'Pull cards due in the next few days into today\u2019s session. Each one is a real review: graded now, logged now, and its next date counts from today.',
  'l6x.ahead.blockedTitle': 'Today\u2019s queue is not finished',
  'l6x.ahead.blocked':
    'The ahead offer appears when nothing is due today. Reviewing ahead while cards are due would be a way around the cards that matter.',
  'l6x.ahead.dueCount': '{count, plural, one {# card} other {# cards}} due today',
  'l6x.ahead.window': 'Days ahead',
  'l6x.ahead.windowHint': 'Between 1 and 7 days.',
  'l6x.ahead.price':
    'Each card is graded now, so its next interval counts from today, and the evidence behind it is one day shorter for every day pulled.',
  'l6x.ahead.days': 'Borrowed days',
  'l6x.ahead.dayCount': '{count, plural, one {# card} other {# cards}}',
  'l6x.ahead.total':
    '{count, plural, one {# card} other {# cards}} in the next {windowDays, plural, one {# day} other {# days}}',
  'l6x.ahead.none': 'Nothing is due in the next {windowDays, plural, one {# day} other {# days}}.',
  'l6x.ahead.capped':
    'Showing {shown} of {total} cards in this window. The price above counts the cards shown.',
  'l6x.ahead.loading': 'Checking today\u2019s queue',
  'l6x.ahead.error': 'The queue did not load. Nothing was changed.',
  'l6x.ahead.refused.queue_not_empty': 'Today\u2019s queue still has cards.',
  'l6x.ahead.refused.bad_window': 'The window must be a whole number of days from 1 to 7.',
  'l6x.ahead.refused.nothing_ahead': 'Nothing sits in that window.',
  'l6x.ahead.start': 'Start the ahead session',
  'l6x.ahead.tooMany':
    'This window holds {count, plural, zero {no cards} one {# card} two {# cards} few {# cards} many {# cards} other {# cards}}, more than one session takes. Narrow the window to start.',
  'l6x.ahead.startNote':
    'The session itself is the ordinary review screen; this page chooses the cards and states the price first.',
}
