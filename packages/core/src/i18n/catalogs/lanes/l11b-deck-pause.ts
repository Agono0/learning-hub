/**
 * Message keys owned by lane 11b for pausing a deck until a date (spec 10.35, CFD-001 to CFD-003).
 * Add this lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole
 * catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'l11b.pause.button': 'Pause this deck',
  'l11b.pause.end': 'End the pause',
  'l11b.pause.badge': 'Paused until {date}',
  'l11b.pause.title': 'Pause {name}?',
  'l11b.pause.body':
    'The deck leaves the queue until the day you come back. No card changes and no review is lost: due dates keep passing while it waits, and the deck rejoins by itself.',
  'l11b.pause.until': 'Back on',
  'l11b.pause.days': '{count, plural, =0 {no days} one {# day} other {# days}} out of the queue',
  'l11b.pause.openEnded': 'For an open-ended break, suspend the cards instead of pausing the deck.',
  'l11b.pause.confirm': 'Pause the deck',
  'l11b.pause.cancel': 'Cancel',
  'l11b.pause.failed': 'That pause did not take. Check the date and try again.',
  'l11b.pause.endFailed': 'The pause was not ended. Try again.',
  'l11b.pause.needDate': 'Pick the day the deck comes back.',
  'l11b.vacation.title': 'Vacation mode',
  'l11b.vacation.hint':
    'One switch pauses {decks, plural, =0 {no decks} one {# deck} other {# decks}} and {cards, plural, =0 {no cards} one {# card} other {# cards}} due until the day you come back.',
  'l11b.vacation.until': 'Back on',
  'l11b.vacation.start': 'Start the break',
  'l11b.vacation.running':
    'Every deck is paused until {date}. Nothing is lost: the cards wait and due dates keep passing.',
  'l11b.vacation.end': 'End it early',
  'l11b.vacation.kept': 'A deck already paused for longer keeps its own day.',
  'l11b.vacation.needDate': 'Pick the day you come back.',
  'l11b.vacation.failed': 'The break was not started. Check the date and try again.',
  'l11b.vacation.endFailed': 'The break was not ended. Try again.',
}
