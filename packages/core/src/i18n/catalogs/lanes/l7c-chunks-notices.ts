/**
 * Message keys for what a screen says about reading parts: a range problem, a gap, and where one
 * part's goal stands (spec 18/61 TKN-001, TKN-002, contract cases TKN-008). Add this lane's keys
 * here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'chunks.fold.overlap': '{a} and {b} cover the same pages. Shorten one of them.',
  'chunks.fold.outOfRange': '{name} is outside this document, which has {pages} pages.',
  'chunks.fold.badRange': '{name} does not end after it starts.',
  'chunks.fold.duplicateId': '{name} shares its id with another part.',
  'chunks.fold.gap': 'Pages {from} to {to} are not in any part.',
  'chunks.fold.gapOne': 'Page {page} is not in any part.',
  'chunks.fold.dueToday': 'Due today',
  'chunks.fold.overdue': '{days} days late',
  'chunks.fold.trimmedAway': '{name} was removed to make room for the pages you kept.',
}
