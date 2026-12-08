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
 */
export const en: Record<string, string> = {
  // The blocked page (blocked.html, blocked.ts, blocked-view.ts).

  // The popup's own chrome (popup.html, popup.ts).
  'capture.ext.popup.staleMany':
    '{count} saved clips are over {days} days old and waiting. Send them?',

  // The port rule the popup words itself: the a11y sentence names a fallback port, and the popup
  // has already decided one by the time it shows the message (popup.ts PAIRING_ERROR_KEYS).

  // The first run block, the Save page access ask and the capability table (popup-access.ts).

  // The options page (options.html, options.ts).
  'capture.ext.options.clips': '{count} clips',
  'capture.ext.options.remove': 'Remove',
  'capture.ext.options.removedAll': 'Removed {count} sites.',

  // The two context menu items the service worker creates.

  // The keys the extension's screens asked for and no lane carried (#6910): the popup, the
  // first run and capability blocks, the save card, the options page, the blocked page and the
  // three context menu items.
  // English is the wording the call sites ask for; the Arabic beside it in the .ar file is a
  // proposal awaiting the copy lane's acceptance.
  'capture.ext.allow': 'Allow',
  'capture.ext.askingFor': 'Site: {origin}',
  'capture.ext.blocked.badge': 'Blocked',
  'capture.ext.blocked.button': 'Open Learning Hub',
  'capture.ext.blocked.footnote': 'The extension is paused for this site.',
  'capture.ext.blocked.settingsOpen': 'Settings stay closed for this session.',
  'capture.ext.blocked.settingsTimed': 'Settings stay closed until {time}.',
  'capture.ext.blocked.settingsTitle': 'Browser settings are closed for now',
  'capture.ext.blocked.siteOpen': 'This site stays paused for this session.',
  'capture.ext.blocked.siteTimed': 'This site stays paused until {time}.',
  'capture.ext.blocked.siteTitle': 'This site is paused',
  'capture.ext.capabilities': 'What the extension can do',
  'capture.ext.dismiss': 'Not now',
  'capture.ext.feature.blocking': 'Blocking',
  'capture.ext.feature.capture': 'Capture',
  'capture.ext.feature.pairing': 'Pairing',
  'capture.ext.firstRunBlocking': 'Two things have to be allowed before a page can be captured.',
  'capture.ext.firstRunTitle': 'Before the first capture',
  'capture.ext.menu.flashcard': 'Make a flashcard',
  'capture.ext.menu.inbox': 'Send to inbox',
  'capture.ext.menu.reader': 'Open in reader',
  'capture.ext.notSaved': 'Not saved',
  'capture.ext.openSettings': 'Open settings',
  'capture.ext.options.access': 'Where the extension works',
  'capture.ext.options.allSitesRefused': 'The browser did not allow all sites, so nothing changed.',
  'capture.ext.options.cancel': 'Cancel',
  'capture.ext.options.clipsOne': 'One clip',
  'capture.ext.options.confirm': 'Allow all sites',
  'capture.ext.options.language': 'Language',
  'capture.ext.options.languageAuto': 'Same as the browser',
  'capture.ext.options.languageBody':
    'The extension reads this language for its popup, its settings and the blocked page.',
  'capture.ext.options.lastClip': 'Last clip {date}',
  'capture.ext.options.mode.active-tab': 'Only the active tab',
  'capture.ext.options.mode.all-sites': 'All sites',
  'capture.ext.options.mode.allow-list': 'Only sites I allow',
  'capture.ext.options.noClip': 'No clips yet',
  'capture.ext.options.noSites': 'No site has been allowed yet.',
  'capture.ext.options.private': 'Private captures',
  'capture.ext.options.privateBody':
    'Private clips are marked private when they are saved, so they stay out of the shared views.',
  'capture.ext.options.removeAll': 'Remove all sites',
  'capture.ext.options.removeAllNote':
    'This clears the allow list. Clips already saved are not deleted.',
  'capture.ext.options.shortcut': 'Keyboard shortcut',
  'capture.ext.options.shortcutCheck': 'Check shortcut',
  'capture.ext.options.shortcutConflict': '{key} is already taken by another extension.',
  'capture.ext.options.shortcutFree': 'The shortcut is free.',
  'capture.ext.options.shortcutNew': 'New shortcut',
  'capture.ext.options.shortcutOpen': 'Open this page',
  'capture.ext.options.sites': 'Sites',
  'capture.ext.options.title': 'Capture settings',
  'capture.ext.options.version': 'Version',
  'capture.ext.options.versionCheck': 'Check for updates',
  'capture.ext.options.versionCurrent': 'You are on the current version, {installed}.',
  'capture.ext.options.versionFailed': 'The version check did not answer.',
  'capture.ext.options.versionUnchecked': 'Version {installed}, not checked yet.',
  'capture.ext.options.versionUpdate': 'Version {installed} is installed; {latest} is available.',
  'capture.ext.popup.badOrigin': 'That address does not look like the app origin.',
  'capture.ext.popup.checking': 'Checking…',
  'capture.ext.popup.disconnected': 'Disconnected',
  'capture.ext.popup.frictionActive': 'Friction is on',
  'capture.ext.popup.frictionOff': 'Friction is off',
  'capture.ext.popup.notSaved': 'Not saved',
  'capture.ext.popup.notSavedFix': 'Not saved. Fix the highlighted field and try again.',
  'capture.ext.popup.portRange': 'The port must be a number between {min} and {max}.',
  'capture.ext.popup.portReplaced':
    'Port {typed} is not one this build can use, so it uses {used}.',
  'capture.ext.popup.staleOne': 'One saved clip is over {days} days old and waiting. Send it?',
  'capture.ext.popup.staleQueued': 'Queued. It goes when the app answers.',
  'capture.ext.popup.statusActive': 'Focus lock is on',
  'capture.ext.popup.statusIdle': 'No focus lock',
  'capture.ext.popup.title': 'Capture',
  'capture.ext.popup.unverified': 'The app answered on loopback, and that path is not verified.',
  'capture.ext.savePage': 'Save this page',
  'capture.ext.saveWithout': 'Save without access',
  'capture.ext.saved': 'Saved',
  'capture.ext.savedPrivate': 'Saved, privately',
  'capture.ext.state.off': 'Off',
  'capture.ext.state.on': 'On',
  'capture.ext.suppressed': 'Asks are paused until {date}.',
  'capture.ext.popup.disconnect': 'Disconnect',
  'capture.ext.popup.endsAt': 'Ends at',
  'capture.ext.popup.friction': 'Friction',
  'capture.ext.popup.originLabel': 'App address',
  // The pairing form's two fields carry their example as a placeholder, which never reaches
  // `innerText`: without these keys the page printed the key itself inside the input.
  'capture.ext.popup.originPlaceholder': 'https://app.learning-hub.example',
  'capture.ext.popup.portLabel': 'Port',
  'capture.ext.popup.save': 'Save',
  'capture.ext.popup.saveTitle': 'Save this page',
  'capture.ext.popup.sendThem': 'Send them',
  'capture.ext.popup.status': 'Status',
  'capture.ext.popup.tokenLabel': 'Pairing token',
  'capture.ext.popup.tokenPlaceholder': 'Paste the pairing token',
}
