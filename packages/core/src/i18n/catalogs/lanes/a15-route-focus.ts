/**
 * Message keys owned by lane A15 for route focus and the second skip link (spec 16.53). Add this
 * lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'shell.skipNav': 'Skip to navigation',
  'focus.history.title': 'Session history',
  'focus.history.failed': "Couldn't load session history",
  'focus.history.empty': 'No sessions yet',
  'focus.history.emptyBody':
    'Start your first protected block above - completed blocks and honest leak counts land here.',
  'focus.distraction.title': 'Distraction apps',
  'focus.distraction.hint': 'These are logged when a focus session catches you switching to them.',
  'focus.distraction.empty': 'Nothing logged yet.',
}
