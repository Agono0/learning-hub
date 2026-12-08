/**
 * Message keys owned by lane A15 for route focus and the second skip link (spec 16.53). Add this
 * lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'shell.skipNav': 'Skip to navigation',
  'focusRoute.deviceOwner.title': 'Device Owner provisioning — Max Focus Tier 1 (Android)',
  'focusRoute.deviceOwner.body':
    'One-time setup from a computer with ADB, on a device that has no Google account yet. This enables Lock Task Mode; enabling device admin alone grants nothing.',
  'focusRoute.deviceOwner.copy': 'Copy command',
  'focusRoute.deviceOwner.copied': 'Copied',
  'focusRoute.deviceOwner.provisioned': 'This device is provisioned — Lock Task Mode is available.',
  'focusRoute.deviceOwner.notProvisioned':
    'Not provisioned yet — run the command above, then reopen this page.',
  'focusRoute.deviceOwner.unknown': 'Provisioning state unknown until the native shell reports it.',
  'focusRoute.distraction.title': 'Distraction apps',
  'focusRoute.distraction.body':
    'These are logged when a focus session catches you switching to them.',
  'focusRoute.distraction.placeholder': 'Add a domain or app name…',
  'focusRoute.distraction.addLabel': 'Add a distraction app or domain',
  'focusRoute.distraction.add': 'Add',
  'focusRoute.distraction.empty': 'Nothing logged yet.',
  'focus.history.title': 'Session history',
  'focus.history.failed': "Couldn't load session history",
  'focus.history.empty': 'No sessions yet',
  'focus.history.emptyBody':
    'Start your first protected block above - completed blocks and honest leak counts land here.',
  // The post-session report card (M2-34): its two accessible names and the copy it shows.
  'focus.report.ended': 'Max Focus session ended',
  'focus.report.dismiss': 'Dismiss session report',
  'focus.report.titleBattery': 'Session ended early — low battery',
  'focus.report.titleTimer': 'Session complete',
  'focus.report.bodyBattery':
    'The battery was running low, so Max Focus let go to protect your device. Your progress is saved — you can start again any time.',
  'focus.report.bodyMinutes':
    'You stayed for the full {minutes, plural, one {# minute} other {# minutes}}. Deep work banked — pick your next move when ready.',
  'focus.report.bodyWhole':
    'You stayed for the whole session. Deep work banked — pick your next move when ready.',
  'focus.report.done': 'Done',
}
