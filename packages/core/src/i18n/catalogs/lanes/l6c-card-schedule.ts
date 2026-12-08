/**
 * Message keys owned by the flashcards lane for forgetting a card and setting its due date by hand
 * (spec 10.68 FGT-001/003, spec 10.51 RSC-001). Add this lane's keys here, in both locales, and
 * nowhere else. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'l6c.cs.title': 'Card schedule',
  'l6c.cs.subtitle':
    'Forget a card, or choose the day it is next due. Each action shows what changes before it runs, and each one can be undone.',
  'l6c.cs.deck': 'Deck',
  'l6c.cs.empty': 'No cards in this deck yet.',
  'l6c.cs.noDecks': 'There are no decks yet. Make a deck and add cards to it first.',
  'l6c.cs.loading': 'Loading cards',
  'l6c.cs.loadError': 'The cards did not load. Nothing was changed.',
  'l6c.cs.retry': 'Try again',
  'l6c.cs.state.0': 'New',
  'l6c.cs.state.1': 'Learning',
  'l6c.cs.state.2': 'Review',
  'l6c.cs.state.3': 'Relearning',
  'l6c.cs.due': 'Due {date}',
  'l6c.cs.reps': '{count, plural, one {# review} other {# reviews}}',
  'l6c.cs.setDue': 'Set due date',
  'l6c.cs.forget': 'Forget',
  'l6c.cs.setDue.title': 'Set the due date',
  'l6c.cs.setDue.day': 'Due on',
  'l6c.cs.setDue.note':
    'This replaces the scheduler\u2019s date for this card only. Its memory stays, and the next grade schedules it normally.',
  'l6c.cs.setDue.preview': 'Preview',
  'l6c.cs.setDue.later':
    'Due moves from {from} to {to}, {days, plural, one {# day} other {# days}} later.',
  'l6c.cs.setDue.earlier':
    'Due moves from {from} to {to}, {days, plural, one {# day} other {# days}} sooner.',
  'l6c.cs.setDue.early': 'This card is not due yet. It will come up before the scheduler planned.',
  'l6c.cs.setDue.confirm': 'Set to {date}',
  'l6c.cs.setDue.done': 'Due date set to {date}.',
  'l6c.cs.forget.preview': 'Show what forgetting costs',
  'l6c.cs.forget.title': 'Forget this card',
  'l6c.cs.forget.preview': 'See what forgetting costs',
  'l6c.cs.forget.lost':
    'This discards {reps, plural, one {# review} other {# reviews}} and {lapses, plural, one {# lapse} other {# lapses}} of memory. The card goes back to the new queue.',
  'l6c.cs.forget.keeps':
    'The wording, tags and deck stay. Your review history stays on the record.',
  'l6c.cs.forget.confirm': 'Forget card',
  'l6c.cs.forget.done': 'Card forgotten. It is back in the new queue.',
  'l6c.cs.undo': 'Undo',
  'l6c.cs.undone': 'Undone. The card is back as it was.',
  'l6c.cs.cancel': 'Cancel',
  'l6c.cs.close': 'Close',
  'l6c.cs.err.nothing_to_forget': 'This card is new and has nothing to forget.',
  'l6c.cs.err.card_is_new': 'A new card has no due date to change. It comes up in the new queue.',
  'l6c.cs.err.bad_date': 'That is not a date.',
  'l6c.cs.err.date_in_past': 'Pick today or a later day.',
  'l6c.cs.err.date_too_far': 'That is more than ten years away.',
  'l6c.cs.err.same_day': 'The card is already due on that day.',
  'l6c.cs.err.card_changed_since': 'The card changed since, so nothing was changed or undone.',
  'l6c.cs.err.bad_snapshot': 'The undo did not run. The card is as it was.',
  'l6c.cs.err.card_not_found': 'That card is gone. Nothing changed.',
  'l6c.cs.err.generic': 'That did not run. Nothing was changed.',
}
