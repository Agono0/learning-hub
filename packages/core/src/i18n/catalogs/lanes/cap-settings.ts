/**
 * Message keys owned by lane cap-settings for the capture settings screen (spec 17.07, CST-001,
 * CST-004, CST-010, VOX-003; CAP-30, CAP-31, CAP-32, CAP-33). Add this lane's keys here, in both
 * locales, and nowhere else. Keys must be unique across the whole catalog
 * (packages/core/tests/i18n-lanes.test.ts).
 *
 * A row's label is `capture.settings.row.<row key>.label`: `row()` in
 * `packages/core/src/capture/settings-home.ts` derives it, so adding a row without its label here
 * renders the key on screen and the DOM test catches it.
 */
export const en: Record<string, string> = {
  'capture.settings.title': 'Capture settings',
  'capture.settings.nextCapture': 'A change applies to the next capture, not one in progress.',

  // Row labels, one per row the section renders.
  'capture.settings.row.destinations.label': 'Destinations',
  'capture.settings.row.storage.label': 'Storage',
  'capture.settings.row.diagnostics.label': 'Diagnostics',
  'capture.settings.row.notifications.label': 'Notifications for capture',
  'capture.settings.row.extension.label': 'The browser extension',
  'capture.settings.row.transfer.label': 'Capture settings file',
  'capture.settings.row.audio.label': 'Voice and audio',
  'capture.settings.row.defaults.label': 'Defaults per surface',
  'capture.settings.row.scan-language.label': 'Scanning languages',
  'capture.settings.row.scan-handwriting.label': 'Handwriting',
  'capture.settings.row.scan-keep-image.label': 'Keep the scanned image',
  'capture.settings.row.scan-pack-ar.label': 'Arabic language pack',
  'capture.settings.row.scan-pack-en.label': 'English language pack',

  // Row values.
  'capture.settings.value.destinations': '{remembered} remembered, {pinned} pinned',
  'capture.settings.value.diagnostics':
    '{count, plural, one {# recent attempt} other {# recent attempts}}',
  'capture.settings.notifications.turnOff': 'Turn notifications off',
  'capture.settings.notifications.turnOn': 'Turn notifications on',
  'capture.settings.extension.href': '/settings/capture',
  'capture.settings.value.on': 'On',
  'capture.settings.value.off': 'Off',
  'capture.settings.value.extension': 'Clip mode and preview are set per surface',
  'capture.settings.value.transfer': 'A small file, separate from the whole backup',
  'capture.settings.value.audio': '{size} across {count, plural, one {# note} other {# notes}}',
  'capture.settings.value.audioNone': 'No voice notes kept on this device',
  'capture.settings.value.defaults':
    '{count, plural, one {# surface} other {# surfaces}} with a default of their own',

  // What each row means.
  'capture.settings.consequence.destinations':
    'Pinned destinations come first in the share sheet. Order and pins are kept on this device.',
  'capture.settings.consequence.diagnostics':
    'The list shows kind, size and result, never what you captured.',
  'capture.settings.consequence.notificationsOn':
    'A capture that fails says so once. A capture that works never notifies.',
  'capture.settings.consequence.notificationsOff':
    'Nothing will notify. The queue console and the held mail list stay as the record.',
  'capture.settings.consequence.extension':
    'The popup opens this section in one click, and it is here in the app too.',
  'capture.settings.consequence.transfer':
    'Preferences, templates, destination defaults and shortcuts only. Never the address, the sender lists, a token or the sync passphrase.',
  'capture.settings.consequence.audio':
    'Deleting audio keeps the transcript. A retention choice deletes on its own and reports what it deleted once a month.',
  'capture.settings.consequence.defaults':
    'Each surface keeps its own mode. A change never touches an item already saved.',

  // Permission lines.
  'capture.settings.needs.microphone': 'Allow the microphone to record a voice note.',
  'capture.settings.needs.clipboard': 'Allow the clipboard to paste into a capture.',
  'capture.settings.needs.camera': 'Allow the camera to scan a page.',
  'capture.settings.unavailable': 'Unavailable: {reason}',

  // Destinations and diagnostics controls.
  'capture.settings.noDestinations': 'No destinations yet.',
  'capture.settings.loadFailed': 'Could not load your decks.',
  'capture.settings.labelFor': 'Label for {title}',
  'capture.settings.pin': 'Pin',
  'capture.settings.unpin': 'Unpin',
  'capture.settings.pinned': 'Pinned.',
  'capture.settings.unpinned': 'Unpinned.',
  'capture.settings.renamed': 'Renamed. The deck title is unchanged.',
  'capture.settings.forget': 'Forget',
  'capture.settings.forgetNote': 'This forgets the destination. Nothing is deleted.',
  'capture.settings.forgotten': 'Forgotten. You can still find it by search.',
  'capture.settings.rememberAgain': 'Remember again',
  'capture.settings.remembered': 'Remembered again.',
  'capture.settings.forgottenCount':
    '{count, plural, one {# forgotten, still reachable by search.} other {# forgotten, still reachable by search.}}',
  'capture.settings.findDestination': 'Find a destination',
  'capture.settings.resetDestinations': 'Reset destinations',
  'capture.settings.resetConfirm': 'This changes {count} values in this section only:',
  'capture.settings.reset': 'Reset',
  'capture.settings.cancel': 'Cancel',
  'capture.settings.copyReport': 'Copy report',
  'capture.settings.copied': 'Copied. Nothing was uploaded.',
  'capture.settings.noAttempts': 'No attempts waiting or failed on this device.',
  'capture.settings.attemptLine': '{kind}, {size} bytes, {result}',
  'capture.settings.waiting': 'waiting',
  'capture.settings.storeFailed':
    'This device could not store that change, so it applies to this visit only.',

  // Defaults per surface (CAP-31, CST-004).
  'capture.settings.surface.extension': 'The extension',
  'capture.settings.surface.share': 'The share sheet',
  'capture.settings.surface.quick': 'The capture box',
  'capture.settings.surface.drop': 'A dropped file',
  'capture.settings.defaults.mode': 'Default mode',
  'capture.settings.defaults.preview': 'Show a preview before saving',
  'capture.settings.defaults.savedItems':
    'Changing a default never changes an item already saved.',
  'capture.settings.previewNeedsLossyMode':
    'The preview can be turned off only for a bookmark or simplified text, because those lose the page.',

  // Voice and audio (CAP-32, VOX-003).
  'capture.settings.audio.total':
    'Voice notes: {size} across {count, plural, one {# item} other {# items}}',
  'capture.settings.audio.empty': 'No voice notes are kept on this device yet.',
  'capture.settings.audio.retention': 'Delete audio after',
  'capture.settings.audio.retention.off': 'Never',
  'capture.settings.audio.retention.30': '30 days',
  'capture.settings.audio.retention.90': '90 days',
  'capture.settings.audio.retention.365': '365 days',
  'capture.settings.audio.retentionHint':
    'Only the audio is deleted. The transcript stays and the item says it is transcript only.',
  'capture.settings.audio.summary':
    'The last pass deleted {count, plural, one {# recording} other {# recordings}} and freed {size}.',
  'capture.settings.audio.delete': 'Delete audio',
  'capture.settings.audio.deleted': 'Audio deleted. The transcript was kept.',
  'capture.settings.audio.transcriptOnly': 'Transcript only',
  'capture.settings.audio.trashNote':
    'Audio in the trash still counts toward storage until the trash is emptied.',

  // The settings file (CAP-33, CST-010).
  'capture.settings.transfer.export': 'Export capture settings',
  'capture.settings.transfer.import': 'Import capture settings',
  'capture.settings.transfer.mode': 'What should the file do?',
  'capture.settings.transfer.preview': 'Show what would change',
  'capture.settings.transfer.apply': 'Apply the file',
  'capture.settings.transfer.previewTitle': 'What would change',
  'capture.settings.transfer.noChanges': 'Nothing would change.',
  'capture.settings.transfer.unknown': 'Ignored, because this version does not know them: {keys}',
  'capture.settings.transfer.applied':
    '{count, plural, one {Applied # value.} other {Applied # values.}}',
  'capture.settings.transfer.exported': 'Saved {fileName}.',
  'capture.settings.transfer.limit': 'The file must be under 256 KB.',
  'capture.settings.transfer.forbidden':
    'Never in this file: the capture address, the sender lists, a token or the sync passphrase.',

  // The clip studio's own mode and preview (CAP-31).
  'capture.settings.clip.mode': 'Save as',
  'capture.settings.clip.preview': 'Show a preview',
  'capture.settings.clip.bookmarkSaved': 'Saved as a bookmark. The page was not fetched.',
  'capture.settings.clip.default': 'This is the extension default. Change it in capture settings.',
}
