/**
 * Message keys owned by spec 27.15 (help and support: ENC-141, ENC-142, ENC-145 to ENC-148) and
 * spec 27.47 (the log export, crash reports and case attachments: ENC-463 to ENC-465). Add this
 * lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'settings.privacy.crashReportsMode.label': 'Crash reports',
  'settings.privacy.crashReportsMode.description':
    'What this device may send when the app stops working. Saved here and not synced.',

  'settings.privacy.analyticsMode.label': 'Usage analytics',
  'settings.privacy.analyticsMode.description':
    'Whether this device may send anonymous usage counts while the app is working. Off means nothing leaves this device. Saved here and not synced.',

  'shell.nav.settings-support': 'Help and support',
  'support.intro':
    'Check the app yourself, put together a file for support, and read what support will and will not ask you for. Everything here runs on this device.',
  'support.localOnly': 'Nothing on this page is sent anywhere. Files are saved where you choose.',

  'support.selfCheck.title': 'Check before you write',
  'support.selfCheck.intro':
    'Seven checks that answer most questions before a message to support. The check reads local state only, makes no network call and never asks for a passphrase.',
  'support.selfCheck.run': 'Run the check',
  'support.selfCheck.copy': 'Copy the result',
  'support.selfCheck.copied': 'Copied',
  'support.selfCheck.unknown':
    'Not readable in this build: {items}. They are shown as unknown rather than as passing.',
  'support.selfCheck.item.vault_exists': 'A vault exists on this device',
  'support.selfCheck.item.unlock_method_present': 'An unlock method is set up',
  'support.selfCheck.item.recovery_key_confirmed': 'The recovery key was confirmed at setup',
  'support.selfCheck.item.ceremony_steps_completed': 'Every setup step finished',
  'support.selfCheck.item.last_error_code': 'The last error code',
  'support.selfCheck.item.storage_headroom': 'Free storage',
  'support.selfCheck.item.app_version': 'App version',
  'support.state.pass': 'pass',
  'support.state.fail': 'fail',
  'support.state.unknown': 'unknown',

  'support.bundle.title': 'Diagnostics bundle',
  'support.bundle.intro':
    'A small file for support. You see every section before it is built, and you can leave any of them out.',
  'support.bundle.section.appVersion': 'App version',
  'support.bundle.section.platform': 'Platform',
  'support.bundle.section.ceremonyRecord': 'Setup record',
  'support.bundle.section.diagnosticEntries': 'Diagnostic entries',
  'support.bundle.section.envelopeVersions': 'Envelope versions',
  'support.bundle.section.errorCodes': 'Error codes',
  'support.bundle.titles': 'Include item titles',
  'support.bundle.titlesWarn':
    'Titles say what your notes are about, so they need their own checkbox and nothing else turns them on.',
  'support.bundle.excluded': 'Left out unless you tick titles: {items}.',
  'support.bundle.build': 'Build the bundle',
  'support.bundle.size': '{lines} lines, {kb} KB',
  'support.bundle.files': 'Files in the bundle: {files}',
  'support.bundle.unavailable': 'Not in this file: {items}.',
  'support.bundle.savedLocally': 'Saved where you choose. Nothing is uploaded automatically.',
  'support.bundle.download': 'Download the bundle',

  'support.crash.title': 'Crash reports',
  'support.crash.intro':
    'If the app stops working, this is what a report can carry and what it never carries.',
  'support.crash.mode.review': 'Ask me before anything is sent',
  'support.crash.mode.automatic': 'Send without asking',
  'support.crash.mode.off': 'Never send a report',
  'support.crash.carries':
    'The app version, the platform, the event codes that led to the crash, and a stack trace filtered the same way as every other crash path.',
  'support.crash.never':
    'Never a memory snapshot, a heap dump, a thread dump, or the workspace id, not even hashed.',
  'support.crash.cap':
    'Capped at {kb} KB and shortened from the middle, so the last events survive.',
  'support.crash.preview': 'Preview a report',
  'support.crash.notSent':
    'This build has no crash endpoint, so your choice is saved and nothing is sent.',

  'support.logs.title': 'Export the log',
  'support.logs.intro':
    'A plain text file you can read before you send it. It is produced offline.',
  'support.logs.included': 'In the file: {items}.',
  'support.logs.excluded': 'Kept out: {items}.',
  'support.logs.noSource':
    'This build does not keep a device log, so the file carries the version, the platform and the device label, and no lines.',
  'support.logs.download': 'Download the file',

  'support.recovery.title': 'If the key is gone',
  'support.recovery.intro': 'Support walks you through what is left, in this order.',
  'support.recovery.step.confirm_the_key_is_not_reachable':
    'Confirm the key is not reachable anywhere',
  'support.recovery.step.try_a_second_device_with_an_approved_join':
    'Try a second device that already has an approved join',
  'support.recovery.step.offer_a_reset_that_deletes_the_old_ciphertext':
    'Offer a reset that deletes the old ciphertext',
  'support.recovery.cannotRecover':
    'The contents cannot be recovered without the key. Support will not pretend otherwise, and nothing tried later changes it.',
  'support.recovery.neverAsks':
    'Support never asks for a copy of your data and never asks you to read a key aloud.',
  'support.recovery.keyPlaces': 'Where people usually find the key',
  'support.recovery.place.a_password_manager': 'A password manager',
  'support.recovery.place.a_printed_copy': 'A printed copy',
  'support.recovery.place.a_photo_of_the_screen_taken_at_setup':
    'A photo of the screen taken at setup',
  'support.recovery.place.a_note_in_a_safe': 'A note in a safe',
  'support.recovery.typed': 'Type {word} to confirm',
  'support.recovery.confirmWord': 'reset',
  'support.recovery.reset': 'Reset and delete the old ciphertext',
  'support.recovery.resetRecorded':
    'The reset is recorded with your name on it, and the bundle is offered afterwards.',
  'support.recovery.resetBlocked': 'Nothing is deleted until the word is typed.',

  'support.scripts.title': 'What support says, by error code',
  'support.scripts.intro':
    'Each error code has one script, shipped with the app so a code change and its words change together.',
  'support.scripts.code': 'Error code',
  'support.scripts.checklist': 'What support does',
  'support.scripts.version': 'Script version {version}',
  'support.script.locked': 'This is not a fault. The app is waiting for the next unlock attempt.',
  'support.script.wrongKey':
    'The key did not match. Try the recovery key, then a second device with an approved join.',
  'support.script.corrupt': 'A write was interrupted. Restore from the last good copy, or reset.',
  'support.script.unsupportedVersion':
    'This version is too old for the vault. Update the app first, and do not reset.',
  'support.script.missingDeviceKey':
    'This device lost its key. Join again from an approved device, or use the recovery key.',
  'support.script.quota':
    'There is no room left to write. Free storage in the app settings and try again.',
  'support.script.noKeyNoCode':
    'The contents cannot be recovered without the key. The reset is the only step left.',

  // The support scripts module owns each checklist line; the lane owns its words, one key
  // per line, so a support person reads the same list in their own language instead of the
  // module's English fallback. tests/dom/support-panel.test.tsx guards the pair.
  'support.checklist.locked.0': 'Say it is not a fault.',
  'support.checklist.locked.1': 'Ask for the next unlock attempt.',
  'support.checklist.wrong_key.0': 'Guide to the recovery key.',
  'support.checklist.wrong_key.1': 'Check for a second device.',
  'support.checklist.corrupt.0': 'Ask about a restore or an interrupted write.',
  'support.checklist.corrupt.1': 'Offer the reset path.',
  'support.checklist.unsupported_version.0': 'Ask the person to update the app.',
  'support.checklist.unsupported_version.1': 'Do not reset.',
  'support.checklist.missing_device_key.0': 'Offer an approved join.',
  'support.checklist.missing_device_key.1': 'Offer the recovery key path.',
  'support.checklist.quota.0': 'Say it is not an unlock fault.',
  'support.checklist.quota.1': 'Point at the storage settings.',
  'support.checklist.no_key_no_code.0': 'State plainly that the contents cannot be recovered.',
  'support.checklist.no_key_no_code.1': 'Offer the reset.',
  'support.case.title': 'If you send a file',
  'support.case.intro': 'A log reaches support only as a file you attach to your own case.',
  'support.case.retention': 'The case keeps it for {days} days and then deletes it.',
  'support.case.noRemoteRead':
    'No endpoint returns a device log, and support cannot read one remotely.',
  'support.case.noExcerpt': 'The file is kept whole. No excerpt is stored beside it.',

  'support.error.load': 'The check could not run just now. Nothing was sent.',
  'support.bundle.sections': 'Sections',
  'support.crash.sample':
    'The preview uses a sample event and a sample stack line, so you can see what the filter does.',
  'support.recovery.notHere':
    'This screen does not delete anything by itself: the reset runs in the vault, and this build has no reset route yet.',
  'support.bundle.unavailableReason.ceremonyRecord':
    'the setup record is written on the device and no route reads it',
  'support.bundle.unavailableReason.diagnosticEntries':
    'the diagnostic entries are kept on the device and no route reads them',
  'support.bundle.field.itemTitles': 'item titles',
  'support.bundle.field.itemIds': 'item ids',
  'support.bundle.field.addresses': 'addresses',
  'support.bundle.field.workspaceName': 'the workspace name',
  'support.crash.modeLabel': 'When a crash happens',
  'support.crash.settingsLine':
    'version, platform, event codes and a filtered stack trace; never a memory snapshot or the workspace id',
  'support.checklist.corrupt.0': 'ask about a restore or an interrupted write',
  'support.checklist.corrupt.1': 'offer the reset path',
  'support.checklist.locked.0': 'say it is not a fault',
  'support.checklist.locked.1': 'ask for the next unlock attempt',
  'support.checklist.missing_device_key.0': 'offer an approved join',
  'support.checklist.missing_device_key.1': 'offer the recovery key path',
  'support.checklist.no_key_no_code.0': 'state plainly that the contents cannot be recovered',
  'support.checklist.no_key_no_code.1': 'offer the reset',
  'support.checklist.quota.0': 'say it is not an unlock fault',
  'support.checklist.quota.1': 'point at the storage settings',
  'support.checklist.unsupported_version.0': 'ask the person to update the app',
  'support.checklist.unsupported_version.1': 'do not reset',
  'support.checklist.wrong_key.0': 'guide to the recovery key',
  'support.checklist.wrong_key.1': 'check for a second device',
}
