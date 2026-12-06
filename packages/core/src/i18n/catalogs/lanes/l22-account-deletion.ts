/**
 * Message keys owned by the account deletion screen (spec 22.17, REL-1901 to REL-1908). Add this
 * lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'deletion.title': 'Delete your account data',
  'deletion.intro':
    'This lists exactly what will be removed and what will stay. Nothing is deleted until the date below, and you can cancel before then with no explanation.',
  'deletion.loading': 'Reading what this account holds…',
  'deletion.error': 'The list could not be read. Nothing was scheduled and nothing was deleted.',
  'deletion.offline':
    'You are offline, so this list may be out of date. Nothing is scheduled until the server answers.',
  'deletion.denied': 'Only the account this install is signed in as can ask for its own deletion.',
  'deletion.empty': 'There is nothing in this account that this run can delete.',
  'deletion.localCopy':
    'This deletes what the server holds for this account. The library on this device (notes, cards and their review history) has no account column, so it is not reached by this run; it is removed by erasing the local database, and the screen says so rather than implying everything is gone.',
  'deletion.whatGoes': 'What is removed',
  'deletion.whatStays': 'What stays',
  'deletion.unattributed': 'Kept with your identifier replaced',
  'deletion.count': '{count, plural, one {# record} other {# records}}',
  'deletion.totals':
    '{deleted, plural, one {# record} other {# records}} will be removed and {kept, plural, one {# record} other {# records}} will be kept.',
  'deletion.schedule': 'Deletion is scheduled for {date}. You can cancel until then.',
  'deletion.openRequest': 'A request is already open, scheduled for {date}.',
  'deletion.graceNote':
    'The waiting period is 30 days for every account. Nothing is deleted during it, so cancelling never has to undo a partial deletion.',
  'deletion.confirm': 'Schedule the deletion',
  'deletion.confirming': 'Scheduling…',
  'deletion.cancel': 'Cancel the deletion',
  'deletion.cancelling': 'Cancelling…',
  'deletion.cancelled': 'The deletion is cancelled and nothing was deleted.',
  'deletion.cancelFailed': 'The cancel did not go through. The deletion is still scheduled.',
  'deletion.retry': 'Try again',
  'deletion.download': 'Download the record',
  'deletion.pause.title': 'This deletion is waiting for a person',
  'deletion.pause.body':
    'A shared record needs a person before this can run, so your account is intact and the deletion is paused until {date}. You can still cancel it.',
  'deletion.backup.title': 'Backups are not edited',
  'deletion.noLegalHold':
    'No backup is kept beyond that window for the purpose of keeping deleted data, and this release has no legal-hold exception.',
  'deletion.scope.label': 'What the request covers',
  'deletion.scope.account': 'The whole account',
  'deletion.scope.reflection-text': 'Reflection text only',
  'deletion.scope.journal': 'Journal only',
  'deletion.scope.learning-history': 'Learning history only',
  'deletion.scope.refused': 'That group has nothing to delete in this account.',
  'deletion.conflict': 'A request is already open.',
  'deletion.afterRun':
    'When the deletion finishes, the confirmation is downloadable here and from the support path, without an account.',
}
