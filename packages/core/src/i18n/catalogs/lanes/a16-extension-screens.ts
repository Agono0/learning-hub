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
  'capture.ext.popup.staleMany': '{count} saved clips are over {days} days old and waiting. Send them?',

  // The port rule the popup words itself: the a11y sentence names a fallback port, and the popup
  // has already decided one by the time it shows the message (popup.ts PAIRING_ERROR_KEYS).
  'capture.ext.popup.portRange': 'Port must be a number from {min} to {max}.',

  // The first run block, the Save page access ask and the capability table (popup-access.ts).

  // The options page (options.html, options.ts).
  'capture.ext.options.clips': '{count} clips',
  'capture.ext.options.remove': 'Remove',
  'capture.ext.options.removedAll': 'Removed {count} sites.',

  // The two context menu items the service worker creates.
}
