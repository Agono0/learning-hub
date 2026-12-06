/**
 * Message keys owned by lane vault-archive-S27, the sealed vault archive (spec 27, ENC-036). Keys must
 * be unique across the whole catalog (tests/i18n-lanes.test.ts) and exist in both locales.
 *
 * Every message that carries a count selects on it with a plural block, so a reader never sees one
 * frozen Arabic form for every number (scripts/check-plural-forms.mjs).
 */
export const en: Record<string, string> = {
  'vaultArchive.heading': 'Export and import the vault',
  'vaultArchive.intro':
    'The file leaves this device sealed with a passphrase you choose. Without that passphrase nobody can read it, including us.',
  'vaultArchive.locked': 'Unlock the vault to export or import it.',

  'vaultArchive.export.heading': 'Export',
  'vaultArchive.export.count':
    '{count, plural, =0 {This vault is empty} one {# item in this vault} other {# items in this vault}}',
  'vaultArchive.export.passphrase': 'Passphrase for the file',
  'vaultArchive.export.confirm': 'Type it again',
  'vaultArchive.export.short':
    '{n, plural, one {Use at least # character.} other {Use at least # characters.}}',
  'vaultArchive.export.mismatch': 'The two passphrases do not match.',
  'vaultArchive.export.empty': 'There is nothing to export yet.',
  'vaultArchive.export.action': 'Create the file',
  'vaultArchive.export.busy': 'Sealing the file…',
  'vaultArchive.export.ready': 'The file is ready. Save it somewhere you control.',
  'vaultArchive.export.download': 'Download the file',
  'vaultArchive.export.fileName': 'vault-archive-{date}.json',
  'vaultArchive.export.warning':
    'Anyone who has this file and its passphrase can read every item in it. There is no way to take it back.',

  'vaultArchive.import.heading': 'Import',
  'vaultArchive.import.intro':
    'Open a file this vault made, on this device or another. Nothing is written until you confirm.',
  'vaultArchive.import.pick': 'Choose a file',
  'vaultArchive.import.paste': 'Or paste the text of the file',
  'vaultArchive.import.passphrase': 'Passphrase of the file',
  'vaultArchive.import.action': 'Open the file',
  'vaultArchive.import.busy': 'Opening…',
  'vaultArchive.refused':
    'That passphrase does not open this file, or the file changed after it was made.',
  'vaultArchive.import.notArchive': 'This file is not a vault archive.',
  'vaultArchive.import.unsupported': 'This file was made by a newer version of the app.',
  'vaultArchive.import.tooLarge': 'This file is too large to open.',
  'vaultArchive.import.short':
    '{n, plural, one {Use at least # character.} other {Use at least # characters.}}',
  'vaultArchive.import.add':
    '{count, plural, =0 {Nothing new will be added} one {# item will be added} other {# items will be added}}',
  'vaultArchive.import.replace':
    '{count, plural, one {# item has the same id as one already here} other {# items have the same id as ones already here}}',
  'vaultArchive.import.conflict.question':
    'Some items already exist in this vault. What should happen to them?',
  'vaultArchive.import.conflict.replaceAll': 'Replace the existing items',
  'vaultArchive.import.conflict.keepBoth': 'Keep both',
  'vaultArchive.import.conflict.cancel': 'Cancel',
  'vaultArchive.import.write': 'Import',
  'vaultArchive.import.done':
    '{count, plural, =0 {Nothing was imported} one {# item imported} other {# items imported}}',
  'vaultArchive.import.replaced':
    '{count, plural, one {# existing item replaced} other {# existing items replaced}}',
  'vaultArchive.import.skipped': '{count, plural, one {# item skipped} other {# items skipped}}',
  'vaultArchive.import.problem': 'Item {position}, {field}: {reason}',
  'vaultArchive.import.reason.title_required': 'the title is empty',
  'vaultArchive.import.reason.title_too_long': 'the title is too long',
  'vaultArchive.import.reason.body_missing': 'the body is missing',
  'vaultArchive.import.reason.body_too_long': 'the body is too long',
  'vaultArchive.import.reason.id_missing': 'the id is missing',
  'vaultArchive.import.reason.duplicate_id': 'the id appears twice in the file',
  'vaultArchive.import.reason.updated_at_bad': 'the time is not a number',
  'vaultArchive.import.reason.expiry_bad': 'the expiry is not readable',
  'vaultArchive.import.cap':
    '{n, plural, one {This would pass the vault limit of # item.} other {This would pass the vault limit of # items.}}',
  'vaultArchive.import.sourceNote':
    'The file you imported is still on this device. Delete it when you are done.',
}
