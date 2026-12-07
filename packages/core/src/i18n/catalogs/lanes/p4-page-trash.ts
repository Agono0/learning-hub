/** Spec 04 PGS-004: the page Trash view. Keys are unique across the catalog. */
export const en: Record<string, string> = {
  'ptrash.title': 'Trash',
  'ptrash.subtitle': 'Deleted pages stay here for {days} days, then they are removed for good.',
  'ptrash.search.label': 'Search the trash',
  'ptrash.search.placeholder': 'Page title',
  'ptrash.empty.title': 'The trash is empty',
  'ptrash.empty.body': 'Pages you delete show up here so you can bring them back.',
  'ptrash.empty.search': 'No deleted page has that title.',
  'ptrash.noWorkspace': 'Open a workspace first to see its trash.',
  'ptrash.pageCount': '{count, plural, one {# page} other {# pages}}',
  'ptrash.daysLeft': '{count, plural, one {# day left} other {# days left}}',
  'ptrash.expiring': 'Removed with the next purge',
  'ptrash.restore': 'Restore',
  'ptrash.restore.done': 'Restored.',
  'ptrash.restore.topLevel': 'Restored at the top level because its parent is gone.',
  'ptrash.restore.failed': 'Could not restore this page.',
  // The policy restore (#3811): the result panel has its own heading, so the screen does not show
  // the word "Restore" twice, and every sentence it shows is a catalog string in the reader's
  // language rather than English assembled in the component.
  'ptrash.restore.result': 'What came back',
  'ptrash.restore.summary':
    '{restored, plural, one {# page restored} other {# pages restored}}, {left, plural, one {# page left in the trash} other {# pages left in the trash}}',
  // The sentence the server used to send as English only: the same words, in the reader's language,
  // so an Arabic screen explains what was not restored in Arabic (#5781).
  'ptrash.restore.notCovered':
    'This restores pages deleted in the last {days, plural, one {# day} other {# days}}. Decks, cards and notes are not restored: those tables keep no record of when a row was deleted, so there is nothing to measure a window against and nothing to bring back.',
  'ptrash.restore.reason.older-than-window':
    'deleted more than {days, plural, one {# day} other {# days}} ago',
  'ptrash.restore.reason.not-found': 'no longer found',
  'ptrash.restore.reason.anonymised': 'anonymised, so it cannot be attributed to you',
  'ptrash.restore.reason.restore-failed': 'eligible, but the restore itself failed',
  'ptrash.delete': 'Delete forever',
  'ptrash.cancel': 'Cancel',
  'ptrash.delete.confirm':
    'Delete "{title}" and everything under it for good? This cannot be undone.',
  'ptrash.delete.failed': 'Could not delete this page.',
  'ptrash.emptyAll': 'Empty trash',
  'ptrash.emptyAll.prompt':
    '{count, plural, one {This removes # deletion for good.} other {This removes # deletions for good.}} Type the number {count} to confirm. It cannot be undone.',
  'ptrash.emptyAll.input': 'Number of deletions',
  'ptrash.emptyAll.confirm': 'Empty the trash',
  'ptrash.emptyAll.cancel': 'Cancel',
  'ptrash.emptyAll.mismatch': 'That is not the number shown. Nothing was deleted.',
  'ptrash.emptyAll.failed': 'Could not empty the trash.',
  'ptrash.error.title': 'The trash could not be read',
  'ptrash.error.body': 'Nothing was deleted. Try again in a moment.',
}
