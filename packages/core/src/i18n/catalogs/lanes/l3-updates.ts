/**
 * Message keys with the prefix updates, split out of l3-designer-settings so a surface
 * that paints one of these families does not carry the other eleven. Keys are unchanged and keep
 * their original text; the split is proven by packages/core/tests/i18n-lane-split.test.ts, which
 * asserts that the union of the split lanes is exactly the old key set, with no key in two lanes.
 */
export const en: Record<string, string> = {
  'updates.changelog.title': "What's new on this channel",
  'updates.changelog.loading': 'Loading changelog',
  'updates.changelog.none':
    'No changelog published for this channel right now. Check back after the next release.',
  'updates.changelog.current': 'Current: {version}',
  'updates.changelog.published': 'Current: {version} · published {date}',
  'updates.changelog.noNotes': 'No notes for this build.',
  'updates.flavor.nightly': 'nightly',
  'updates.flavor.beta': 'beta',
  'updates.flavor.stable': 'stable',
  'updates.flavor.play': 'store',
  'updates.flavor.dev': 'dev',
  'updates.title': 'Updates',
  'updates.intro': 'Choose the release channel your app follows. Stored on this device only.',
  'updates.version': 'Version {version}',
  'updates.lastCheck': 'Last check {when}',
  'updates.store.title': 'App store build',
  'updates.store.body':
    'This copy was installed from an app store, so updates arrive through the store and the settings below are read-only.',
  'updates.channel.label': 'Release channel',
  'updates.channel.hint': 'Nightly tracks fresh builds; stable changes rarely.',
  'updates.channel.nightly': 'Nightly',
  'updates.channel.beta': 'Beta',
  'updates.channel.stable': 'Stable',
  'updates.interval.label': 'Check interval',
  'updates.interval.hint': 'How often the app looks for a newer build.',
  'updates.interval.1': 'Every hour',
  'updates.interval.6': 'Every 6 hours',
  'updates.interval.12': 'Every 12 hours',
  'updates.interval.24': 'Daily',
  'updates.interval.72': 'Every 3 days',
  'updates.interval.168': 'Weekly',
  'updates.wifi.label': 'Download on Wi-Fi only',
  'updates.wifi.description': 'Wait for an unmetered network before downloading updates.',
  'updates.background.label': 'Download updates in the background',
  'updates.background.description':
    'Only on Wi-Fi or another unmetered network. Updates are downloaded and checked ahead of time so they are ready to start. Nothing installs without your OK.',
  'updates.checkNow': 'Check now',
  'updates.saved': 'Saved on this device',
  'updates.status.checking': 'Checking for updates…',
  'updates.status.upToDate': 'You are on the latest build for this channel.',
  'updates.status.available': '{version} is available. Restart after the download to apply it.',
  'updates.status.unavailable': 'The channel pointer is unreachable right now.',
  'updates.status.idle':
    'Automatic checks also run on app start, honoring the interval and Wi-Fi policy above.',
}
