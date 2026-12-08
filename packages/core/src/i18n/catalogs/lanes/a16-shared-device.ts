/**
 * Message keys owned by spec 16.46 (shared devices and profiles). Add this lane's keys here, in both
 * locales, and nowhere else. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'privacy.profiles.switch': 'Switch profile',
  'privacy.guest.banner': 'Guest mode. Nothing is saved on this device.',
  'privacy.notify.generic': 'Learning HUB has something for you',
  'privacy.notify.titlesRisk':
    'On a shared device anyone holding it can read a notification title, so titles are off unless you turn them on.',

  'privacy.notify.heading': 'Notifications',
  'privacy.notify.intro':
    'What a notification says when the app has something for you. The quieter choice is the default: it says something arrived, not what it is.',
  'privacy.notify.sampleTitle': 'Your daily review is ready',
  'privacy.notify.quietNow': 'quiet hours are on right now',
  'settings.privacy.notifyTitles.label': 'Show titles in notifications',
  'settings.privacy.notifyTitles.description':
    'Off means a notification says the app has something for you. On means it names it, which anyone looking at the screen can read.',
  'settings.privacy.quietHours.label': 'Quiet hours for notifications',
  'settings.privacy.quietHours.description':
    'A period like 22-7 in your own time, when no notification is sent. Empty means none.',

  'privacy.profiles.heading': 'Profiles on this device',
  'privacy.profiles.intro':
    'A profile is who is using this device, not who is in the workspace: someone can be in the workspace without being a profile here, and a profile can exist for someone who never joins it. The list stays on this device.',
  'privacy.profiles.empty': 'No profiles on this device yet.',
  'privacy.profiles.active': 'in use',
  'privacy.profiles.locked': 'locked',
  'privacy.profiles.rename': 'Rename',
  'privacy.profiles.remove': 'Remove',
  'privacy.profiles.add': 'Add a profile',
  'privacy.profiles.addPrompt': 'Name for the new profile',
  'privacy.profiles.renamePrompt': 'New name',
  'settings.device.profiles.label': 'Profiles on this device',
  'settings.device.profiles.description':
    'The people who use this device, each with a name of their own. Kept on this device and never synced.',
  'settings.device.activeProfile.label': 'Profile in use',
  'settings.device.activeProfile.description': 'Which profile a session on this device runs under.',

  'privacy.guest.heading': 'Guest mode',
  'privacy.guest.intro':
    'Whether a published page may be opened in guest mode: a {hours}-hour session that saves nothing on the device and cannot capture. Off unless you turn it on.',
  'privacy.guest.toggle': 'Allow guest sessions on published pages',
  'privacy.guest.unavailable': 'Not read: this screen could not load the workspace setting.',

  'capacity.featureFlags.heading': 'Feature flags',
  'capacity.featureFlags.intro':
    'What each flag evaluates to for this workspace, with the reason the gate gives. A flag that is off here is off everywhere it gates: no route, no affordance, no event.',
  'capacity.featureFlags.on': 'On',
  'capacity.featureFlags.off': 'Off',
  'capacity.featureFlags.empty': 'No flags are defined on this install yet.',
  'capacity.featureFlags.unavailable': 'Not read: the flag readout could not be loaded.',
  'capacity.featureFlags.storeUnreachable':
    'The flag store could not be read, so this is not a list of flags that are off - it is a list nobody could read. Nothing has been decided from it.',
  'capacity.featureFlags.reason.noSnapshot': 'No snapshot has been read yet, so the flag is off.',
  'capacity.featureFlags.reason.notInSnapshot': 'The flag is not in the snapshot, so it is off.',
  'capacity.featureFlags.reason.offForEveryone': 'The flag is off for everyone.',
  'capacity.featureFlags.reason.onForEveryone': 'The flag is on for everyone.',
  'capacity.featureFlags.reason.rollout':
    'This workspace sits at {bucket} in a {percent} percent rollout.',

  'outbound.intro':
    'What every request leaving the app is checked against before it leaves: which addresses are refused, which URLs are never followed, and why.',
  'outbound.rules': 'Rules',
  'outbound.addresses': 'Addresses, classified',
  'outbound.urls': 'URLs, classified',
  'outbound.public': 'public',
  'outbound.allowed': 'allowed',
  'outbound.unavailable': 'Not read: the outbound policy could not be loaded.',
  'outbound.verdict.loopback': 'loopback address',
  'outbound.verdict.unspecified': 'unspecified address',
  'outbound.verdict.private': 'private network',
  'outbound.verdict.link-local': 'link-local',
  'outbound.verdict.shared-address-space': 'shared address space',
  'outbound.verdict.reserved': 'reserved',
  'outbound.verdict.multicast-or-reserved': 'multicast or reserved',
  'outbound.verdict.ipv4-embedded': 'IPv4 inside IPv6',
  'outbound.verdict.not-an-ip': 'not an IP address',
  'outbound.reason.invalid': 'not a valid URL',
  'outbound.reason.scheme': 'scheme {scheme} is not allowed',
  'outbound.reason.credentials': 'credentials in the URL are not allowed',
  'outbound.reason.missingHost': 'missing host',
  'outbound.reason.address': '{kind} address',
  'outbound.rule.resolve':
    'The hostname is resolved by our lookup and every returned address is checked; any private, loopback or link-local answer refuses the whole request.',
  'outbound.rule.socket':
    'The socket opens to the validated address while the URL hostname stays in the Host header, TLS SNI and certificate check.',
  'outbound.rule.redirects':
    'Redirects are never followed: the 3xx comes back and the caller re-validates each hop.',
  'outbound.rule.decompress':
    'Compressed bodies are decompressed as a stream, so a byte cap applies to the decompressed size.',
  'outbound.rule.methods':
    'Only GET and HEAD without a body are supported; there is no fallback to the global fetch on refusal or error.',
  'outbound.rule.keepalive': 'No keep-alive pooling: every request resolves and validates afresh.',

  'nav.diagnostics': 'Diagnostics',
  'nav.ideas': 'Ideas',

  'shell.nav.study-session-timer': 'Study timer',
  'shell.navShort.study-session-timer': 'Timer',
  'shell.nav.collections': 'Collections',
  'shell.nav.inbox-rules': 'Inbox rules',
  'shell.nav.inbox-organize': 'Organize captures',
  'shell.nav.inbox-digest': 'Capture digest',
  'shell.navShort.inbox-digest': 'Digest',
  'shell.nav.sources': 'Source library',
  'shell.navShort.sources': 'Sources',
  'shell.nav.capture-share': 'Share and scan',
  'shell.nav.inbox-automation': 'Inbox automation',
  'shell.nav.sites': 'Sites',
  'shell.navShort.sites': 'Sites',
  'shell.nav.workspace-admin': 'Workspace admin',
  'shell.nav.settings-platform-runtime': 'Platform runtime',

  'subprocessors.intro':
    'Who else touches your data, what they touch and where. Any member of the workspace can read this list, not only owners.',
  'subprocessors.notPublished':
    'This list has not been published yet. Nothing is listed here because nothing has been published, not because there is nobody to list.',
  'subprocessors.unavailable': 'Not read: this list could not be loaded just now.',
  'subprocessors.versionLine': 'Version {version}, last changed {date}.',
  'subprocessors.name': 'Name',
  'subprocessors.purpose': 'What they do',
  'subprocessors.data': 'Data they touch',
  'subprocessors.location': 'Where',
  'subprocessors.dpaLink': 'Read the data processing agreement',
  'subprocessors.noticeDays': 'A change is announced {days} days before it takes effect.',
}
