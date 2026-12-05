/**
 * Message keys owned by lane 11b for leaving a shared deck (spec 10.70 USB-001..003).
 * Add this lane's keys here, in both locales, and nowhere else.
 *
 * The confirm has one job: make the card consequence impossible to misread. "Unsubscribe"
 * sounds harmless; deleting a hundred cards the learner has been studying for a month is not.
 */
export const en: Record<string, string> = {
  'l11b.unsub.action': 'Unsubscribe',
  'l11b.unsub.title': 'Stop following this shared deck?',
  'l11b.unsub.intro':
    '“{deck}” has {cards, plural, =0 {no imported cards} one {# imported card} other {# imported cards}} and {reviews, plural, =0 {no reviews} one {# review} other {# reviews}}.',
  'l11b.unsub.historyNote':
    'Your review history stays either way. It is your study record, not the publisher’s, and nothing here touches it.',
  'l11b.unsub.keep.label': 'Keep the cards as a local copy',
  'l11b.unsub.keep.note':
    'They stop updating and stay exactly as they are, with your edits and their scheduling.',
  'l11b.unsub.remove.label': 'Remove the cards this deck imported',
  'l11b.unsub.remove.note':
    'Only cards that came from this share are removed, and you can undo it. Cards you made yourself stay.',
  'l11b.unsub.confirm': 'Unsubscribe',
  'l11b.unsub.cancel': 'Keep following',
  'l11b.unsub.done': 'You are no longer following this deck. Nothing more will be fetched from it.',
  'l11b.unsub.endedKeep': 'Not following. The cards were kept as a local copy.',
  'l11b.unsub.endedRemove': 'Not following. The imported cards were removed.',
  'l11b.unsub.provenance': 'imported from {source}, followed until {date}',
  'l11b.unsub.err': 'The unsubscribe did not go through. You are still following this deck.',
  'l11b.unsub.again': 'Follow this deck again',
  'l11b.unsub.undo': 'Undo',
  'l11b.unsub.undone': 'The cards are back, with their scheduling.',
  'l11b.unsub.undoClosed': 'The undo window ({seconds} seconds) has closed. The cards are gone.',
}
