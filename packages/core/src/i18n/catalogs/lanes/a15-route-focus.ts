/**
 * Message keys owned by lane A15 for route focus and the second skip link (spec 16.53). Add this
 * lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'shell.skipNav': 'Skip to navigation',
  'focusRoute.deviceOwner.title': 'Device owner setup for a locked session (Android)',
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
  'focusRoute.distraction.empty': 'Apps you add land here.',
  'focus.history.title': 'Session history',
  'focus.history.failed': "Couldn't load session history",
  'focus.history.empty': 'Finished blocks land here',
  'focus.history.emptyBody':
    'Start one above. It shows up here with how long it ran and how many times you left the page.',
  'focus.max.duration': 'Committed duration',
  'focus.max.task': 'Dedicated study task',
  'focus.max.taskPlaceholder': 'e.g. Master Neural Network Backprop & Math Exercises',
  'focus.max.preset': 'Allowlist preset',
  'focus.max.presetOption':
    '{name} ({domains, plural, one {# site} other {# sites}}, {apps, plural, one {# app} other {# apps}})',
  'focus.max.presetDefault': ' (default)',
  'focus.max.extraSites': 'Extra allowed websites',
  'focus.max.extraSitesPlaceholder': 'e.g. github.com, stackoverflow.com',
  'focus.max.extraApps': 'Extra allowed desktop apps (Windows only)',
  'focus.max.extraAppsPlaceholder': 'e.g. Code.exe, Anki.exe',
  'focus.max.minutes': '{minutes} min',
  'focus.max.add': 'Add',
  'focus.extension.title': 'The Chrome extension is what blocks sites',
  'focus.extension.connected': 'Connected',
  'focus.extension.awaiting': 'Not connected yet',
  'focus.extension.installA': 'Install the extension in Chrome from',
  'focus.extension.installB': 'then paste this code into its popup.',
  'focus.extension.loadingToken': 'Loading the code…',
  'focus.extension.copy': 'Copy',
  'focus.extension.copied': 'Copied',
  'focus.max.sessionTitle': 'Locked session',
  'focus.max.sessionBody':
    'Sites and apps you did not allow are blocked, in Chrome and on the desktop. It holds until the timer ends or the four-hour cap. Leaving early takes a minute and a reason.',
  'focus.max.appPrefix': 'app: {name}',
}
