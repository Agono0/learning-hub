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
  'capture.ext.blocked.title': 'Focus lock',
  'capture.ext.blocked.badge': 'Focus lock is on',
  'capture.ext.blocked.siteTitle': 'This site is paused for your focus session',
  'capture.ext.blocked.siteTimed':
    'Your focus lock runs until {time}. You can go back to Learning HUB or to a site you allowed.',
  'capture.ext.blocked.siteOpen':
    'Your focus lock is on. You can go back to Learning HUB or to a site you allowed.',
  'capture.ext.blocked.settingsTitle': 'Browser settings are closed for now',
  'capture.ext.blocked.settingsTimed':
    'Extensions and browser settings stay closed until {time}, so the lock keeps working. They open again right after.',
  'capture.ext.blocked.settingsOpen':
    'Extensions and browser settings stay closed while your focus lock is on.',
  'capture.ext.blocked.button': 'Return to Learning HUB',
  'capture.ext.blocked.footnote': 'Take a breath. You can pick this up again when the lock ends.',

  // The popup's own chrome (popup.html, popup.ts).
  'capture.ext.popup.title': 'Learning HUB Focus',
  'capture.ext.popup.status': 'Status',
  'capture.ext.popup.statusActive': 'Active lockdown',
  'capture.ext.popup.statusIdle': 'Idle',
  'capture.ext.popup.friction': 'Friction capture',
  'capture.ext.popup.frictionActive': 'active',
  'capture.ext.popup.frictionOff': 'off',
  'capture.ext.popup.endsAt': 'Ends at',
  'capture.ext.popup.tokenLabel': 'Pairing token (from App Settings)',
  'capture.ext.popup.tokenPlaceholder': 'Paste token here…',
  'capture.ext.popup.portLabel': 'Loopback port',
  'capture.ext.popup.originLabel': 'App address (web fallback)',
  'capture.ext.popup.originPlaceholder': 'http://localhost:3000',
  'capture.ext.popup.save': 'Save pairing',
  'capture.ext.popup.disconnect': 'Disconnect',
  'capture.ext.popup.checking': 'Saved. Checking the connection…',
  'capture.ext.popup.sendThem': 'Send them',
  'capture.ext.popup.staleOne': '1 saved clip is over {days} days old and waiting. Send it?',
  'capture.ext.popup.staleMany': '{count} saved clips are over {days} days old and waiting. Send them?',
  'capture.ext.popup.staleQueued': 'They will go out on the next sync.',
  'capture.ext.popup.disconnected':
    'Disconnected. The pairing token was removed from this browser.',
  'capture.ext.popup.notSaved': 'Not saved.',
  'capture.ext.popup.notSavedFix': 'Not saved. Fix the field marked below.',
  'capture.ext.popup.portRange': 'The port must be a whole number from {min} to {max}.',
  'capture.ext.popup.portReplaced': 'Port {typed} is not usable; using {used}.',
  'capture.ext.popup.badOrigin':
    'Not saved. Enter a full address such as https://app.example.com. Plain http works only for localhost.',
  'capture.ext.popup.unverified':
    'Saved, but the app answered without proving it is Learning HUB. Update the app; if it is current, something else may be using the port. Until then the lock syncs through the verified web app or the last known lock.',

  // The first run block, the Save page access ask and the capability table (popup-access.ts).
  'capture.ext.firstRunTitle': 'What works with no site access',
  'capture.ext.firstRunBlocking':
    'Blocking needs access to all sites. That is the only feature that does.',
  'capture.ext.dismiss': 'Got it',
  'capture.ext.savePage': 'Save page',
  'capture.ext.saved': 'Saved to Learning HUB.',
  'capture.ext.savedPrivate': 'Saved from a private window. It stays on this device.',
  'capture.ext.notSaved': 'Not saved. Learning HUB did not answer, or this page cannot be saved.',
  'capture.ext.allow': 'Allow this site',
  'capture.ext.saveWithout': 'Save without remembering the site',
  'capture.ext.askingFor': 'Site: {origin}',
  'capture.ext.suppressed':
    'You declined twice. We will not ask again until {date}. You can change this in settings.',
  'capture.ext.openSettings': 'Open settings',
  'capture.ext.capabilities': 'What the extension can do now',
  'capture.ext.state.on': 'On',
  'capture.ext.state.off': 'Off',
  'capture.ext.feature.capture': 'Capture',
  'capture.ext.feature.blocking': 'Blocking',
  'capture.ext.feature.pairing': 'Pairing',

  // The options page (options.html, options.ts).
  'capture.ext.options.title': 'Learning HUB extension settings',
  'capture.ext.options.access': 'Site access',
  'capture.ext.options.mode.active-tab':
    'Active tab only: each save asks once and the site is not remembered.',
  'capture.ext.options.mode.allow-list':
    'Allow list: the sites you allow are remembered, one at a time.',
  'capture.ext.options.mode.all-sites':
    'All sites: reads every page address and title. Needed only for blocking.',
  'capture.ext.options.confirm': 'Allow all sites',
  'capture.ext.options.cancel': 'Cancel',
  'capture.ext.options.allSitesRefused':
    'The browser did not grant access to all sites. Nothing changed.',
  'capture.ext.options.sites': 'Allowed sites',
  'capture.ext.options.noSites':
    'No sites allowed yet. Save a page and allow its site to add it here.',
  'capture.ext.options.clips': '{count} clips',
  'capture.ext.options.clipsOne': '1 clip',
  'capture.ext.options.lastClip': 'last clip {date}',
  'capture.ext.options.noClip': 'no clips yet',
  'capture.ext.options.remove': 'Remove',
  'capture.ext.options.removeAll': 'Remove all',
  'capture.ext.options.removeAllNote':
    'Removing all keeps the app address. Saved items are never deleted.',
  'capture.ext.options.removedAll': 'Removed {count} sites.',
  'capture.ext.options.shortcut': 'Keyboard shortcut for Save page',
  'capture.ext.options.shortcutNew': 'New shortcut',
  'capture.ext.options.shortcutCheck': 'Check shortcut',
  'capture.ext.options.shortcutFree': 'Free. Set it on the browser shortcuts page.',
  'capture.ext.options.shortcutConflict': '{key} is already used by another command.',
  'capture.ext.options.shortcutOpen': 'Open browser shortcuts',
  'capture.ext.options.version': 'Version',
  'capture.ext.options.versionCurrent': 'Installed {installed}. Up to date as of {date}.',
  'capture.ext.options.versionUpdate': 'Installed {installed}. Version {latest} is available.',
  'capture.ext.options.versionUnchecked': 'Installed {installed}. Not checked yet.',
  'capture.ext.options.versionCheck': 'Check for updates',
  'capture.ext.options.versionFailed': 'The update check could not run. Try again later.',
  'capture.ext.options.private': 'Private windows',
  'capture.ext.options.privateBody':
    'Private window access is off until you turn it on in the browser extension settings. A clip from a private window is marked, never joins the site list, stays on this device and is left out of exports unless you ask. Turning it off deletes nothing already saved.',
  'capture.ext.options.language': 'Language',
  'capture.ext.options.languageBody':
    'Sets the language of this page, the popup and the blocked page.',
  'capture.ext.options.languageAuto': 'Browser language',

  // The two context menu items the service worker creates.
  'capture.ext.menu.reader': 'Save to Learning HUB Reader',
  'capture.ext.menu.inbox': 'Clip to Learning HUB Inbox',
  'capture.ext.menu.flashcard': 'Create Flashcard from "%s"',
}
