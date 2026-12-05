/**
 * Message keys owned by lane 11b for a deck's change log (spec 10.52 CHS-001..003).
 * Add this lane's keys here, in both locales, and nowhere else.
 *
 * Every line is plain words for a learner: "182 cards imported from biology.apkg",
 * never an event name. The reader is someone asking what happened to their deck.
 */
export const en: Record<string, string> = {
  'l11b.history.title': 'What changed in this deck',
  'l11b.history.empty': 'Nothing has changed in this deck yet.',
  'l11b.history.emptyImported': 'This deck starts here, with the import that made it.',
  'l11b.history.retention': 'History keeps {days} days. Older lines are removed.',
  'l11b.history.import':
    '{n, plural, one {# card imported from {source}} other {# cards imported from {source}}}',
  'l11b.history.sourceUpdate':
    '{n, plural, one {# card updated from {source}} other {# cards updated from {source}}}',
  'l11b.history.moveIn':
    '{n, plural, one {# card moved in from {source}} other {# cards moved in from {source}}}',
  'l11b.history.moveOut':
    '{n, plural, one {# card moved to {target}} other {# cards moved to {target}}}',
  'l11b.history.copy':
    '{n, plural, one {# card copied from {source}} other {# cards copied from {source}}}',
  'l11b.history.reset': '{n, plural, one {# card reset to new} other {# cards reset to new}}',
  'l11b.history.bulkEdit':
    '{n, plural, one {# card edited in the browser} other {# cards edited in the browser}}',
  'l11b.history.rename': 'Renamed from {from} to {to}',
  'l11b.history.settings': 'Scheduling setting changed: {field}',
  'l11b.history.originImport': 'Created by importing {source}',
  'l11b.history.originCopy': 'Duplicated from {source}',
  'l11b.history.originFresh': 'Created empty',
  'l11b.history.originShared': 'Created from a shared deck, {source}',
  'l11b.history.actorLabel': 'by {actor}',
  'l11b.history.open': 'History',
  'l11b.history.loadMore': 'Load older changes',
  'l11b.history.loading': 'Loading the deck’s history',
  'l11b.history.err': 'The history could not be loaded. Nothing changed.',
  'l11b.history.countLine': '{n, plural, one {# card} other {# cards}}',
  'l11b.history.field.retention': 'target retention',
  'l11b.history.field.fsrsWeights': 'scheduling weights',
  'l11b.history.field.delayedFeedback': 'delayed feedback',
  'l11b.history.field.options': 'deck options',
  'l11b.history.field.reviewsPerDay': 'reviews a day',
}
