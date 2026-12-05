/**
 * Message keys owned by lane A16 for capture accessibility (spec 17.10). Add this lane's keys here,
 * in both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'capture.a11y.command.savePage': 'Save this page to Reader',
  'capture.a11y.command.createCard': 'Create a flashcard from the selection',
  'capture.a11y.hint.keyboard':
    'To capture with the keyboard: select text, press the Menu key, then choose Create flashcard.',
  'capture.a11y.result.saved': '{title} saved to {place}.',
  'capture.a11y.result.savedForLater': 'Saved for later. It will be sent when you are back online.',
  'capture.a11y.result.cut': 'Cut to {kept} characters.',
  'capture.a11y.lastCapture.saved': 'Last capture: {text}',
  'capture.a11y.lastCapture.failed': 'Last capture failed.',
  'capture.a11y.pairing.saved': 'Saved.',
  'capture.a11y.pairing.connected': 'Connected to port {port}.',
  'capture.a11y.pairing.noAnswer': 'Saved, but nothing answered on port {port}.',
  'capture.a11y.pairing.tokenEmpty': 'Paste the pairing token first.',
  'capture.a11y.pairing.portRange': 'Port must be a number from {min} to {max}, using {fallback}.',
  'capture.a11y.alt.decorative': 'Decorative image. Screen readers skip it.',
  'capture.a11y.alt.fromSource': 'Alt text from the page.',
  'capture.a11y.alt.acceptedSuggestion': 'Suggested alt text, accepted by you.',
  'capture.a11y.alt.missing': 'No alt text. Add one so the image is readable.',
  'capture.a11y.sheet.shareTarget': '{name}, {count} items shared.',
  'capture.a11y.sheet.destination': 'Saving to {folder}. {inside} folders inside.',
  'capture.a11y.sheet.camera': 'Take a photo with the camera.',
  'capture.a11y.sheet.cameraReason':
    'The camera is used only for the photo you take now. Nothing is recorded in the background.',
  'capture.a11y.sheet.voice.started': 'Recording started.',
  'capture.a11y.sheet.voice.stopped': 'Recording stopped, {seconds} seconds.',
  'capture.a11y.sheet.arriving': 'Items waiting to send: {count}.',
  'capture.a11y.sheet.arrivingNone': 'No items waiting to send.',
  'capture.a11y.sheet.control.saveScan': 'Save the scanned code to your inbox',
  'capture.a11y.sheet.control.copyScan': 'Copy the scanned text',
  'capture.a11y.sheet.control.openLink': 'Open the scanned link in a new tab',
  'capture.a11y.sheet.control.deleteItem': 'Delete this waiting item',
  'capture.a11y.sheet.control.retryAll': 'Retry all failed items',
  'capture.a11y.sheet.control.clearOffline': 'Clear offline data from this device',
  'capture.a11y.error.bad_url':
    'This page type cannot be saved. Nothing was saved. Open a normal web page and try again.',
  'capture.a11y.error.blank_selection':
    'Select some text first. Nothing was saved. Select the words you want, then try again.',
  'capture.a11y.error.no_deck':
    'Create a deck in Learning HUB first. Nothing was saved. Make a deck, then capture again.',
  'capture.a11y.error.no_backend':
    'Learning HUB is not running. Nothing was saved. Open the app, then try again.',
  'capture.a11y.error.too_large':
    'The page was too large. Nothing was saved. Try a smaller page or save the link instead.',
  'capture.a11y.error.unreadable':
    'The page could not be read. It was saved as a bookmark. Open it to keep the address.',
  'capture.a11y.error.rejected':
    'The server refused this capture. Nothing was saved. Check your connection and try again.',
  'capture.a11y.error.bad_url.sentence': 'This page type cannot be saved.',
  'capture.a11y.error.bad_url.next': 'Open a normal web page and try again.',
  'capture.a11y.error.blank_selection.sentence': 'No text was selected.',
  'capture.a11y.error.blank_selection.next': 'Select the words you want, then try again.',
  'capture.a11y.error.no_deck.sentence': 'There is no deck to save this card to.',
  'capture.a11y.error.no_deck.next': 'Create a deck in Learning HUB, then try again.',
  'capture.a11y.error.no_backend.sentence': 'Learning HUB is not running.',
  'capture.a11y.error.no_backend.next': 'Open the app, then try again.',
  'capture.a11y.error.too_large.sentence': 'The page was too large.',
  'capture.a11y.error.too_large.next': 'Try a smaller page or save the link instead.',
  'capture.a11y.error.unreadable.sentence': 'The page could not be read.',
  'capture.a11y.error.unreadable.next': 'Open the saved bookmark to keep the address.',
  'capture.a11y.error.rejected.sentence': 'The server refused this capture.',
  'capture.a11y.error.rejected.next': 'Check your connection and try again.',
  // S22: the share notification (CAP-11) and the alt text of a photo a capture kept. The waiting
  // count carries its own plural here because capture.share.waiting has none ("1 items").
  'capture.a11y.notify.title': 'Captures waiting',
  'capture.a11y.notify.waiting':
    '{count, plural, one {# capture waiting} other {# captures waiting}}',
  'capture.a11y.notify.failed': 'A capture could not be sent: {reason}',
  'capture.a11y.notify.reasonFailed': 'delivery failed',
  'capture.a11y.alt.savedPhoto': 'Photo saved with this capture',
}
