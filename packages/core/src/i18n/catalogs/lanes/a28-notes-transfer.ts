/**
 * Message keys owned by lane AHMED-L28 for the notes transfer screen (spec 15 XAR-002, IPT-001..004).
 * Add this lane's keys here, in both locales, and nowhere else.
 *
 * The screen is the missing half of data portability: the six endpoints that export and
 * import a learner's notes existed and did real work, but no screen called them.
 */
export const en: Record<string, string> = {
  'notes.transfer.title': 'Notes transfer',
  'notes.transfer.subtitle':
    'Take your notes out as a file you can keep, and put them back later without losing what they are.',
  'notes.transfer.export.heading': 'Export your notes',
  'notes.transfer.export.hint':
    'The archive is the one to keep: a restore reads it back exactly. Markdown and CSV are for reading and for other tools.',
  'notes.transfer.export.archive': 'Archive (restorable)',
  'notes.transfer.export.markdown': 'Markdown folder',
  'notes.transfer.export.csv': 'CSV table',
  'notes.transfer.import.heading': 'Import notes',
  'notes.transfer.import.hint':
    'Nothing is written until you have seen what the file would do. You choose the file, the screen shows the report, and only then does anything change.',
  'notes.transfer.import.pick.archive': 'Choose an archive',
  'notes.transfer.import.pick.markdown': 'Choose a folder or files',
  'notes.transfer.import.pick.csv': 'Choose a CSV',
  'notes.transfer.reading': 'Reading the file…',
  'notes.transfer.preview.heading': 'What this import would do',
  'notes.transfer.preview.counts': '{notes} notes, {properties} properties, {links} links',
  'notes.transfer.preview.issues':
    '{count, plural, zero {no things need your attention} one {# thing needs your attention} two {# things need your attention} few {# things need your attention} many {# things need your attention} other {# things need your attention}}',
  'notes.transfer.preview.unrepresentable':
    '{count, plural, zero {no things in the file cannot be kept} one {# thing in the file cannot be kept} two {# things in the file cannot be kept} few {# things in the file cannot be kept} many {# things in the file cannot be kept} other {# things in the file cannot be kept}}',
  'notes.transfer.preview.nothing': 'This file holds no notes this app can read.',
  'notes.transfer.choice.label': 'If a note is already here',
  'notes.transfer.choice.skip': 'Keep the one I have',
  'notes.transfer.choice.update': 'Replace it with the imported one',
  'notes.transfer.choice.copy': 'Keep both',
  'notes.transfer.confirm': 'Import these notes',
  'notes.transfer.cancel': 'Not now',
  'notes.transfer.importing': 'Importing…',
  'notes.transfer.done': 'Imported {created} new, {updated} replaced, {skipped} skipped.',
  'notes.transfer.done.copy': '{copied} kept as copies.',
  'notes.transfer.failed': 'The import did not finish: {message}',
  'notes.transfer.failed.hint':
    'Nothing was half-written. Fix the file and import it again, or pick a different one.',
  'notes.transfer.undo': 'Undo this import',
  'notes.transfer.undoing': 'Undoing…',
  'notes.transfer.undone': 'Removed {removed} notes this import created.',
  'notes.transfer.undone.kept':
    '{count, plural, zero {no notes were kept} one {# note was kept} two {# notes were kept} few {# notes were kept} many {# notes were kept} other {# notes were kept}} because you edited them after the import: {names}',
  'notes.transfer.jobs.heading': 'Recent imports',
  'notes.transfer.jobs.empty': 'You have not imported any notes yet.',
  'notes.transfer.jobs.rolledback': 'Undone',
  'notes.transfer.jobs.completed': 'Imported',
  'notes.transfer.jobs.pending': 'Not imported yet',
  'notes.transfer.jobs.undo': 'Undo',
}
