/**
 * English for src/components/backup/safety-strings.ts. Keys are prefixed `backupSafety.`; the module that paints them
 * (`apps/web/src/components/backup/safety-strings.ts`) strips the prefix, so the names after the dot are that screen's own.
 */
export const en: Record<string, string> = {
  'backupSafety.title': 'Safety copies',
  'backupSafety.subtitle': 'Before a Full Replace restore, a copy of your current data is kept here. Put one back if you restored the wrong file.',
  'backupSafety.empty': 'No safety copies yet. One is made the next time you run a Full Replace restore.',
  'backupSafety.loading': 'Loading safety copies',
  'backupSafety.failed': 'Could not load the safety copies. Try again.',
  'backupSafety.reasonReplace': 'Before a Full Replace restore',
  'backupSafety.reasonUndo': 'Before putting a copy back',
  'backupSafety.minute': '{n} min ago',
  'backupSafety.hour': '{n} h ago',
  'backupSafety.day': '{n} d ago',
  'backupSafety.size': '{n} KB',
  'backupSafety.putBack': 'Put this copy back',
  'backupSafety.confirmLabel': 'Type UNDO to replace your current data with this copy',
  'backupSafety.confirmGo': 'Replace with this copy',
  'backupSafety.cancel': 'Cancel',
  'backupSafety.working': 'Restoring',
  'backupSafety.done': 'The copy was put back. Your current data was kept as a new safety copy first.',
  'backupSafety.refusalNeedsUndo': 'Type UNDO in the box to confirm. Nothing was replaced.',
  'backupSafety.refusalUnknown': 'That is not one of the copies kept here. Reload the page to see the list.',
  'backupSafety.refusalGone': 'That copy is no longer here. Reload the page to see what is left.',
  'backupSafety.refusalRefused': 'The copy was not put back. Your current data is unchanged.',
  'backupSafety.keep': 'The newest {n} copies are kept.',
}
