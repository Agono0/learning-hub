/**
 * Message keys owned by spec 16.55 (confirmations and destructive actions). Add this lane's keys here,
 * in both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'destructive.confirm.button': '{verb} {noun}',
  'destructive.confirm.buttonCount': '{verb} {count} {noun}',
  'destructive.confirm.cancel': 'Cancel',
  'destructive.confirm.delete': 'Delete',
  'destructive.confirm.revoke': 'Revoke',
  'destructive.planner.block.title': 'Delete this block?',
  'destructive.reading.source.title': 'Delete this source?',
  'destructive.reading.source.body': 'Its reading position and notes go with it.',
  'destructive.capture.autoTag.title': 'Delete this auto-tag rule?',
  'destructive.tasks.task.title': 'Delete this task?',
  'destructive.tasks.task.body':
    'It is removed for good: this path keeps no trash snapshot to restore from.',
  'destructive.tasks.view.title': 'Delete this view?',
  'destructive.tasks.trash.title': 'Delete everything in the trash?',
  'destructive.share.invite.title': 'Revoke this invite?',
  'destructive.journal.session.title': 'Delete this session?',
  'destructive.bulk.summary':
    '{count, plural, zero {nothing} one {# item} two {# items} few {# items} many {# items} other {# items}} selected',
  'destructive.bulk.overLimit':
    '{count, plural, zero {nothing} one {# item} two {# items} few {# items} many {# items} other {# items}} selected. Do this in groups of {limit} or fewer.',
  'destructive.bulk.progress': '{done} of {total}',
}
