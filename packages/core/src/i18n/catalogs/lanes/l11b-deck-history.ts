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
  // A row written before the log carried its own words stores the key instead of the sentence, and
  // the facts that filled it were never persisted (#3332). These say what kind of change it was,
  // from the kind the row does carry, and claim nothing about the detail that was lost.
  'l11b.history.recorded.import': 'An import was recorded',
  'l11b.history.recorded.source-update': 'A source update was recorded',
  'l11b.history.recorded.move-in': 'Cards were moved into this deck',
  'l11b.history.recorded.move-out': 'Cards were moved out of this deck',
  'l11b.history.recorded.copy': 'Cards were copied in from another deck',
  'l11b.history.recorded.reset': 'Cards were reset',
  'l11b.history.recorded.bulk-edit': 'A bulk edit was recorded',
  'l11b.history.recorded.rename': 'The deck was renamed',
  'l11b.history.recorded.settings': 'A scheduling setting was changed',

  // Rows written before this log carried its own words keep the count and lose every other fact,
  // so a repaired line says how many cards when the row recorded a number above zero. `rename` and
  // `settings` count nothing and have no block here.
  'l11b.history.recordedCount.import': '{n, plural, one {# card imported} other {# cards imported}}',
  'l11b.history.recordedCount.source-update': '{n, plural, one {# card updated from a source} other {# cards updated from a source}}',
  'l11b.history.recordedCount.move-in': '{n, plural, one {# card moved in} other {# cards moved in}}',
  'l11b.history.recordedCount.move-out': '{n, plural, one {# card moved out} other {# cards moved out}}',
  'l11b.history.recordedCount.copy': '{n, plural, one {# card copied in from another deck} other {# cards copied in from another deck}}',
  'l11b.history.recordedCount.reset': '{n, plural, one {# card reset to new} other {# cards reset to new}}',
  'l11b.history.recordedCount.bulk-edit': '{n, plural, one {# card edited in the browser} other {# cards edited in the browser}}',
  'l11b.history.originImport': 'Created by importing {source}',
  'l11b.history.originCopy': 'Duplicated from {source}',
  'l11b.history.originFresh': 'Created empty',
  'l11b.history.originShared': 'Created from a shared deck, {source}',
  'l11b.history.actorLabel': 'by {actor}',
  'l11b.history.open': 'History',
  'l11b.history.loadMore': 'Load older changes',
  'l11b.history.err': 'The history could not be loaded. Nothing changed.',
  'l11b.history.field.retention': 'target retention',
  'l11b.history.field.fsrsWeights': 'scheduling weights',
  'l11b.history.field.delayedFeedback': 'delayed feedback',
  'l11b.history.field.options': 'deck options',
  'l11b.history.field.reviewsPerDay': 'reviews a day',
}
