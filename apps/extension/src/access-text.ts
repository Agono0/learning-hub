/**
 * The words the access screens show (CAP-25, CAP-26, CAP-27).
 *
 * The a11y and settings modules return template keys; which message applies is their decision and only
 * the copy lives here. Keys that already exist in the capture lanes are read from the English lane
 * files so a sentence has one home; the keys prefixed `capture.ext.` are the screens' own labels and
 * move into the lane catalog when CAP-28 localises the extension.
 */
import { en as siteAccess } from '@learning-hub/core/i18n/catalogs/lanes/a16-site-access'
import { en as captureSettings } from '@learning-hub/core/i18n/catalogs/lanes/a16-capture-settings'

const OWN: Record<string, string> = {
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
}

const ALL: Record<string, string> = { ...siteAccess, ...captureSettings, ...OWN }

/** The English sentence for a template key, with {name} slots filled. An unknown key reads as itself. */
export function text(key: string, params: Record<string, string | number> = {}): string {
  const template = ALL[key] ?? key
  return template.replace(/\{(\w+)\}/g, (whole, name: string) =>
    name in params ? String(params[name]) : whole,
  )
}
