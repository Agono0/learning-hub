/**
 * Message keys owned by lane A16 for the extension's own screens (spec 17.11, 17.73, CST-009,
 * CAX-002): the popup, the blocked page, the pairing errors, the options page, the two context menu
 * items and the extension's language row. Add this lane's keys here, in both locales, and nowhere
 * else. Keys must be unique across the whole catalog (tests/i18n-lanes.test.ts).
 *
 * Before CAP-28 these sentences lived in three English literal maps in apps/extension/src
 * (access-text.ts, popup.ts, blocked-view.ts). They are here so the extension reads the same
 * catalog the app does: `apps/extension/src/i18n.ts` bundles this lane's `en` and `.ar` maps and
 * nothing else from the catalog tree.
 *
 * Keys this lane uses but does not own: `capture.a11y.access.*` and `capture.a11y.audit.*` are in
 * a16-site-access, `capture.a11y.pairing.*` in a16-capture-accessibility, and the capture settings
 * keys in a16-capture-settings. Do not repeat them here.
 *
 * The lane was emptied once, down to the four plural-heavy keys, and every screen went on asking
 * for keys nothing held: `apps/extension/src/i18n.ts` imports a lane that does not exist, so the
 * extension did not typecheck, and behind that failure sat 83 keys no catalog carried. The bodies
 * are back, and `apps/extension/tests/i18n-catalog.test.ts` now scans every `capture.` literal in
 * the source rather than only the ones handed to `text()`, so a key read through a ternary or a map
 * cannot go missing again without the suite saying so.
 */
export const en: Record<string, string> = {
  // The blocked page (blocked.html, blocked.ts, blocked-view.ts).
  'capture.ext.blocked.badge': 'Focus lock',
  'capture.ext.blocked.siteTitle': 'This site is closed for now',
  'capture.ext.blocked.settingsTitle': 'Browser settings are closed for now',
  'capture.ext.blocked.siteOpen':
    'Your focus session is running. This site opens again when the session ends.',
  'capture.ext.blocked.siteTimed': 'This site opens again at {time}.',
  'capture.ext.blocked.settingsOpen':
    'Extensions and browser settings stay closed while a focus session runs.',
  'capture.ext.blocked.settingsTimed': 'Extensions and browser settings open again at {time}.',
  'capture.ext.blocked.button': 'Open your focus page',
  'capture.ext.blocked.footnote':
    'The lock comes from your Learning Hub account. It lifts by itself.',

  // The popup's own chrome (popup.html, popup.ts).
  'capture.ext.popup.title': 'Capture',
  'capture.ext.popup.status': 'Status',
  'capture.ext.popup.statusActive': 'Active lockdown',
  'capture.ext.popup.statusIdle': 'Idle',
  'capture.ext.popup.friction': 'Blocked attempts',
  'capture.ext.popup.frictionActive': 'Recorded',
  'capture.ext.popup.frictionOff': 'Not recorded',
  'capture.ext.popup.endsAt': 'Ends at',
  'capture.ext.popup.saveTitle': 'Save this page',
  'capture.ext.popup.save': 'Save',
  'capture.ext.popup.tokenLabel': 'Pairing token',
  'capture.ext.popup.tokenPlaceholder': 'Paste the token from your account',
  'capture.ext.popup.portLabel': 'Local port',
  'capture.ext.popup.originLabel': 'App address',
  'capture.ext.popup.originPlaceholder': 'http://localhost:3000',
  'capture.ext.popup.disconnect': 'Disconnect',
  'capture.ext.popup.sendThem': 'Send them',
  'capture.ext.popup.staleOne': 'A saved clip is over {days} days old and waiting. Send it?',
  'capture.ext.popup.staleMany':
    '{count} saved clips are over {days} days old and waiting. Send them?',
  'capture.ext.popup.staleQueued': 'Queued. They send when the connection is back.',
  'capture.ext.popup.disconnected': 'Disconnected.',
  'capture.ext.popup.notSaved': 'Not saved',
  'capture.ext.popup.notSavedFix': 'Nothing was saved. Fix the field marked below.',
  'capture.ext.popup.portRange': 'The app listens on a port between {min} and {max}.',
  'capture.ext.popup.portReplaced':
    "{typed} is outside the app's range, so {used} was used instead.",
  'capture.ext.popup.badOrigin': 'That is not an app address. It starts with http:// or https://.',
  'capture.ext.popup.checking': 'Checking the connection…',
  'capture.ext.popup.unverified': 'The app did not answer the check. The address was saved.',

  // The first run block, the Save page access ask and the capability table (popup-access.ts).
  'capture.ext.firstRunTitle': 'Welcome',
  'capture.ext.firstRunBlocking': 'Blocking needs access to all sites. Everything else works now.',
  'capture.ext.dismiss': 'Dismiss',
  'capture.ext.capabilities': 'What works without access',
  'capture.ext.feature.capture': 'Capture',
  'capture.ext.feature.blocking': 'Blocking',
  'capture.ext.feature.pairing': 'Pairing',
  'capture.ext.state.on': 'On',
  'capture.ext.state.off': 'Off',
  'capture.ext.savePage': 'Save page',
  'capture.ext.allow': 'Allow access',
  'capture.ext.saveWithout': 'Save without access',
  'capture.ext.openSettings': 'Open settings',
  'capture.ext.notSaved': 'Not saved.',
  'capture.ext.saved': 'Saved',
  'capture.ext.savedPrivate': 'Saved as private',
  'capture.ext.askingFor': 'Site: {origin}',
  'capture.ext.suppressed': 'Ask again on {date}.',

  // The options page (options.html, options.ts).
  'capture.ext.options.title': 'Options',
  'capture.ext.options.access': 'Access',
  'capture.ext.options.mode.active-tab': 'This tab only',
  'capture.ext.options.mode.allow-list': 'Sites I allow',
  'capture.ext.options.mode.all-sites': 'Every site',
  'capture.ext.options.allSitesRefused': 'The browser did not grant access to all sites.',
  'capture.ext.options.confirm': 'Allow',
  'capture.ext.options.cancel': 'Cancel',
  'capture.ext.options.sites': 'Sites',
  'capture.ext.options.noSites': 'No sites yet.',
  'capture.ext.options.clips': '{count} clips',
  'capture.ext.options.clipsOne': '1 clip',
  'capture.ext.options.noClip': 'No clips',
  'capture.ext.options.lastClip': 'Last clip {date}',
  'capture.ext.options.remove': 'Remove',
  'capture.ext.options.removeAll': 'Remove all sites',
  'capture.ext.options.removeAllNote': 'Clips already saved are kept.',
  'capture.ext.options.removedAll': 'Removed {count} sites.',
  'capture.ext.options.shortcut': 'Keyboard shortcut',
  'capture.ext.options.shortcutNew': 'New shortcut',
  'capture.ext.options.shortcutCheck': 'Check',
  'capture.ext.options.shortcutOpen': 'Open shortcut settings',
  'capture.ext.options.shortcutFree': 'That shortcut is free.',
  'capture.ext.options.shortcutConflict': '{key} is already taken by another extension.',
  'capture.ext.options.version': 'Version',
  'capture.ext.options.versionCheck': 'Check for updates',
  'capture.ext.options.versionUpdate': 'Version {latest} is out. You have {installed}.',
  'capture.ext.options.versionCurrent': 'You are on the latest version, {installed}.',
  'capture.ext.options.versionUnchecked': 'Could not check. You have {installed}.',
  'capture.ext.options.versionFailed': 'The update check failed.',
  'capture.ext.options.language': 'Language',
  'capture.ext.options.languageBody':
    'The extension reads this language. The browser decides when it is set to match the browser.',
  'capture.ext.options.languageAuto': 'Match the browser',
  'capture.ext.options.private': 'Private captures',
  'capture.ext.options.privateBody':
    'Clips from private windows are marked private and never shared.',

  // The two context menu items the service worker creates.
  'capture.ext.menu.reader': 'Save to Reader',
  'capture.ext.menu.inbox': 'Save to inbox',
  'capture.ext.menu.flashcard': 'Make a card',
}
