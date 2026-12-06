/**
 * Message keys owned by the planner lane for importing a plan file (spec 19.8 PLN-171).
 * Add this lane's keys here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'pln.import.title': 'Import a calendar file into the plan',
  'pln.import.desc':
    'Pick a calendar file. You will see what would change before anything is written, and a file you import twice changes nothing the second time.',
  'pln.import.choose': 'Choose a calendar file',
  'pln.import.privacy':
    'The file is sent to this app for a preview. Import these saves the accepted blocks to your plan. Titles are not logged.',
  'pln.import.preview': 'What this file would do, {from} to {to}',
  'pln.import.add': '{count, plural, one {# new block} other {# new blocks}}',
  'pln.import.update': '{count, plural, one {# block updated} other {# blocks updated}}',
  'pln.import.skip':
    '{count, plural, one {# block already matches} other {# blocks already match}}',
  'pln.import.refuse': '{count, plural, one {# item cannot land} other {# items cannot land}}',
  'pln.import.refusedTitle': 'Not imported',
  'pln.import.reason.overlap': 'the slot is already taken by another block',
  'pln.import.reason.noTime': 'it has no time of day',
  'pln.import.more': '{count, plural, one {# more} other {# more}}',
  'pln.import.series':
    '{count, plural, one {# repeating block is written as its dated occurrences} other {# repeating blocks are written as their dated occurrences}}',
  'pln.import.empty': 'Nothing in this file can land as a study block.',
  'pln.import.apply': 'Import these',
  'pln.import.cancel': 'Cancel',
  'pln.import.loading': 'Reading the file',
  'pln.import.error': 'Could not read that file.',
  'pln.import.retry': 'Try again',
  'pln.import.done':
    '{added, plural, one {# block added} other {# blocks added}}, {updated, plural, one {# updated} other {# updated}}, {refused, plural, one {# left out} other {# left out}}.',
}
