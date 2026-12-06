/**
 * Message keys owned by lane A7 (spec 12 history and versions, settings surface). Add this lane's
 * keys here, in both locales, and nowhere else. Keys must be unique across the whole catalog.
 */
export const en: Record<string, string> = {
  'history.retention.title': 'Page history',
  'history.retention.hint':
    'How long versions of a page are kept. A version you pinned is never removed.',
  'history.retention.loading': 'Reading the history limits...',
  'history.retention.failed': 'The history limits could not be read.',
  'history.retention.usage':
    'History now takes {bytes} in {count, plural, one {# version} other {# versions}}.',
  'history.retention.days': 'Keep {count, plural, one {# day} other {# days}}',
  'history.retention.forever': 'Keep forever',
  'history.retention.cost': '{bytes} kept, {count, plural, one {# version} other {# versions}}',
  'history.retention.max-versions': 'Versions kept per page',
  'history.retention.last-purge':
    'Last cleanup removed {count, plural, one {# version} other {# versions}} and freed {bytes}, {date}.',
  'history.retention.save': 'Save history limits',
  'history.retention.saved': 'History limits saved.',
  'history.retention.saved-freed':
    'History limits saved: {count, plural, one {# version removed} other {# versions removed}}, {bytes} freed.',
  'history.retention.confirm-title': 'This deletes saved versions',
  'history.retention.confirm-body':
    'This deletes {count, plural, one {# saved version} other {# saved versions}} and frees {bytes}. Continue?',
  'history.retention.confirm-yes': 'Yes, delete them',
  'history.retention.confirm-no': 'Cancel',
}
