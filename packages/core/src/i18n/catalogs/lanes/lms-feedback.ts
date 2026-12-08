/**
 * Message keys owned by the course feedback surface (spec 20.22 LMS-216..222): the learner's notes and
 * offline queue, and the author's unit view. Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'lmsfb.title': 'Notes to course authors',
  'lmsfb.intro':
    'Tell the author of a unit what lost you. Only the author sees it, it is never a rating, and it reaches no one else.',
  'lmsfb.course': 'Course id',
  'lmsfb.unit': 'Unit id',
  'lmsfb.edition': 'Edition, for example {example}',
  'lmsfb.kind': 'What kind of note',
  'lmsfb.kind.unclear': 'Unclear',
  'lmsfb.kind.error': 'Looks wrong',
  'lmsfb.kind.suggestion': 'Suggestion',
  'lmsfb.body': 'Your note',
  'lmsfb.shareName': 'Show my name to the author (anonymous unless you tick this)',
  'lmsfb.chars': '{count, plural, one {# character of {max}} other {# characters of {max}}}',
  'lmsfb.save': 'Save the note',
  'lmsfb.saved': 'Saved on this device. It sends when you are online.',
  'lmsfb.sentNow': 'Sent to the author.',
  'lmsfb.refused.empty': 'The note is empty.',
  'lmsfb.refused.too-long':
    '{max, plural, one {The note is longer than # character.} other {The note is longer than # characters.}}',
  'lmsfb.refused.unknown-kind': 'Choose one of the three kinds.',
  'lmsfb.refused.bad-id': 'This note has no valid id.',
  'lmsfb.refused.duplicate-id': 'This note is already saved.',
  'lmsfb.queue.title': 'Waiting to send',
  'lmsfb.queue.count':
    '{count, plural, one {# note waiting to send} other {# notes waiting to send}}',
  'lmsfb.queue.empty': 'Nothing is waiting. Notes you write offline appear here until they send.',
  'lmsfb.queue.pending': 'Pending: not sent yet',
  'lmsfb.queue.refused': 'Returned: {reason}',
  'lmsfb.queue.stale':
    '{days, plural, one {Waiting more than # day. It is kept and will still send.} other {Waiting more than # days. It is kept and will still send.}}',
  'lmsfb.queue.sendNow': 'Send now',
  'lmsfb.queue.edit': 'Edit',
  'lmsfb.queue.withdraw': 'Withdraw',
  'lmsfb.queue.update': 'Save changes',
  'lmsfb.queue.cancel': 'Cancel',
  'lmsfb.queue.damaged':
    '{count, plural, one {# saved note could not be read and was skipped.} other {# saved notes could not be read and were skipped.}}',
  'lmsfb.mine.title': 'Your notes',
  'lmsfb.mine.count': '{count, plural, one {# note sent} other {# notes sent}}',
  'lmsfb.mine.empty': 'You have not sent a note yet.',
  'lmsfb.mine.state.pending': 'Sent, not yet read',
  'lmsfb.mine.state.sent': 'Sent, not yet read',
  'lmsfb.mine.state.read': 'Read by the author',
  'lmsfb.mine.state.withdrawn': 'Withdrawn',
  'lmsfb.mine.withdraw': 'Withdraw',
  'lmsfb.mine.cannotWithdraw': 'The author has read this note, so it cannot be withdrawn.',
  'lmsfb.load.error': 'Your notes could not be read.',
  'lmsfb.retry': 'Try again',
  'lmsfb.unit.action': 'Notes to the author of this unit',
  'lmsfb.unit.hint':
    'Something here lost you? Tell its author. Only they see it, and it is never a rating.',
  'lmsfb.unit.needEdition': 'Say which edition you are reading, for example {example}.',
  'lmsfb.insight.title': 'What learners said about each unit',
  'lmsfb.insight.window':
    '{days, plural, one {Notes from the last # day} other {Notes from the last # days}}. Compared only with your own units.',
  'lmsfb.insight.unit': 'Unit {unit}',
  'lmsfb.insight.notes': '{count, plural, one {# note} other {# notes}}',
  'lmsfb.insight.high': 'More notes than your median unit ({median}).',
  'lmsfb.insight.median': 'Median across your units: {median}',
  'lmsfb.insight.check.wording': 'You could check the wording and the order of the explanation.',
  'lmsfb.insight.check.answer-key': 'You could check the marked answer and the facts in this unit.',
  'lmsfb.insight.check.example-or-order':
    'You could check whether an example or the order of the lessons fits what was suggested.',
  'lmsfb.insight.notes.title': 'Notes by unit',
  'lmsfb.insight.medianBasis':
    'Median taken over {units, plural, one {# unit} other {# units}}, {withNotes} with at least one note.',
  'lmsfb.insight.medianZero':
    'Most of your units have no notes, so any note counts as above the median.',
  'lmsfb.insight.items.title': 'Item analysis for the exam',
  'lmsfb.insight.items.connected':
    'Figures come from graded exam attempts against the bank version this course pins now.',
  'lmsfb.insight.items.empty': 'No graded attempt against the pinned bank yet.',
  'lmsfb.insight.items.otherVersion':
    '{count, plural, one {# attempt was graded against an earlier bank version and is left out.} other {# attempts were graded against an earlier bank version and are left out.}}',
  'lmsfb.insight.items.none':
    'This course pins no question bank, so its exam items carry no figure here.',
  'lmsfb.insight.item.notEnough': 'Item {item}: not enough data ({attempts} of {floor} attempts)',
  'lmsfb.insight.item.figure':
    'Item {item}: {percent}% marked wrong over {attempts, plural, one {# attempt} other {# attempts}}',
  'lmsfb.insight.empty': 'No notes in this window.',
  'lmsfb.insight.export': 'Copy as plain text',
  'lmsfb.hud.label': 'Feedback quality metrics',
  'lmsfb.hud.index': 'Feedback Quality Index',
  'lmsfb.hud.analyzed':
    '{count, plural, one {# statement analyzed} other {# statements analyzed}}',
  'lmsfb.hud.formative.label': 'Formative alignment',
  'lmsfb.hud.formative.hint':
    "Adherence to Shute's (2008) formative feedback guidelines",
  'lmsfb.hud.balance.label': 'Level balance',
  'lmsfb.hud.balance.hint':
    'Closeness to the Hattie & Timperley (2007) target level mix',
  'lmsfb.hud.safety.label': 'Self-focus safety',
  'lmsfb.hud.safety.hint':
    '{full} minus Kluger & DeNisi (1996) self-attention risk load',
  'lmsfb.hud.formulaNote': 'weights documented in the core engine.',
}
