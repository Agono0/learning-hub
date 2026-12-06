/**
 * Message keys owned by lane T2 (plan sharing, spec 19.14; task import, spec 19.08).
 * Add this lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole
 * catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'planShare.title': 'Share this plan',
  'planShare.intro':
    'A share is private until you make it. You choose what it shows, and you can withdraw it at any time.',
  'planShare.import.title': 'Import a task list',
  'planShare.import.intro':
    'Paste a CSV with title, due date and minutes. Nothing is written until you commit, and the whole batch can be undone.',
  'planShare.import.paste': 'The file',
  'planShare.import.preview': 'Preview',
  'planShare.import.counts': '{create} to create, {merge} to merge, {skip} skipped',
  'planShare.import.col.title': 'Title',
  'planShare.import.col.due': 'Due',
  'planShare.import.col.action': 'What happens',
  'planShare.import.action.create': 'Create',
  'planShare.import.action.merge': 'Merge',
  'planShare.import.action.skip': 'Skip',
  'planShare.import.reason.missing-title': 'no title',
  'planShare.import.reason.missing-date': 'no date',
  'planShare.import.reason.bad-date': 'the date is not a real day',
  'planShare.import.reason.duplicate-in-file': 'a second copy in the file',
  'planShare.import.reason.counts-not-confirmed': 'the file changed since the preview',
  'planShare.import.reason.nothing-to-import': 'nothing in the file would change anything',
  'planShare.import.reason.too-many-rows': 'more rows than one import allows',
  'planShare.import.reason.missing-title-column': 'no title column',
  'planShare.import.reason.empty-file': 'the file is empty',
  'planShare.import.reason.refused': 'the import was refused',
  'planShare.import.minutesIgnored': 'minutes not usable',
  'planShare.import.commit': 'Import it',
  'planShare.import.batches': 'Past imports',
  'planShare.import.noBatches': 'No imports yet.',
  'planShare.import.batchLine': '{rows} rows · {created} created · {filled} filled',
  'planShare.import.undo': 'Undo',
  'planShare.import.undone': 'Undone',
  'planShare.import.committed': 'Imported. You can undo it from the list below.',
  'planShare.import.refused': 'That did not go through. Try again.',
  'planShare.import.loadFailed': 'Past imports could not be loaded.',
  'planShare.import.retry': 'Try again',
  'planShare.import.previewAgain': 'The file no longer matches the preview. Preview it again before importing.',
  'planShare.nav.import': 'Import tasks',
  'shell.nav.tasks-import': 'Import tasks',
  'shell.navShort.tasks-import': 'Import',
}
