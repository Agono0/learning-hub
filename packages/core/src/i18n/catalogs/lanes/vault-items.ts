/**
 * Message keys for the private vault's item tools: the authenticator code (ENC-070), self-expiring
 * items (ENC-075) and the password-manager CSV import (ENC-074). These were a copy module beside the
 * three components that read them; they are a lane catalog now, so the strings arrive through the
 * same registry, the same parity check and the same lane split as every other screen. Both locales
 * live here and nowhere else, and no other lane edits this file.
 */

const EN = {
  'vaultitems.totp.heading': 'Authenticator code',
  'vaultitems.totp.hint':
    'Add a line to this note that starts with totp: and your setup key, or paste the otpauth link. The code is worked out on this device and is never copied by itself.',
  'vaultitems.totp.code': 'Code {code}, {seconds} seconds left',
  'vaultitems.totp.invalid': 'That setup key is not valid, so no code is shown.',
  'vaultitems.expiry.label': 'Delete this item',
  'vaultitems.expiry.never': 'Never',
  'vaultitems.expiry.d1': 'In 1 day',
  'vaultitems.expiry.d7': 'In {days} days',
  'vaultitems.expiry.d30': 'In {days} days',
  'vaultitems.expiry.afterOpen': 'After I open it once and close it',
  'vaultitems.expiry.past': 'That time has already passed, so the item was not saved.',
  'vaultitems.expiry.badDate': 'That date is not valid, so the item was not saved.',
  'vaultitems.expiry.copy-or-screenshot-not-affected':
    'A copy you made or a screenshot you took is not deleted.',
  'vaultitems.expiry.earlier-export-keeps-item': 'An export made earlier still has this item.',
  'vaultitems.expiry.deleted-without-trash': 'The item is deleted without going to a trash.',
  'vaultitems.csv.heading': 'Import from a password manager',
  'vaultitems.csv.hint':
    'Choose the CSV file your password manager exported. Nothing is saved until you confirm, and the file never leaves this device.',
  'vaultitems.csv.choose': 'Choose a CSV file',
  'vaultitems.csv.column': 'Column {n}: {name}',
  'vaultitems.csv.ignore': 'Do not import',
  'vaultitems.csv.field.title': 'Title',
  'vaultitems.csv.field.username': 'Username',
  'vaultitems.csv.field.password': 'Password',
  'vaultitems.csv.field.url': 'Website',
  'vaultitems.csv.field.notes': 'Notes',
  'vaultitems.csv.review': '{import} items will be imported and {skip} rows will be skipped.',
  'vaultitems.csv.skipMissingTitle': 'Line {line}: no title.',
  'vaultitems.csv.skipInvalid': 'Line {line}: {fields} did not pass the checks.',
  'vaultitems.csv.confirm': 'Import {n} items',
  'vaultitems.csv.done': '{n} items were imported.',
  'vaultitems.csv.stopped': '{n} items were imported, then Secrets were full or locked.',
  'vaultitems.csv.sourceFile':
    'The CSV file is still on your device. Delete it once you have checked the items.',
  'vaultitems.csv.empty': 'That file has no rows to import.',
  'vaultitems.csv.unreadable': 'That file could not be read.',
  'vaultitems.csv.noteField.username': 'Username',
  'vaultitems.csv.noteField.password': 'Password',
  'vaultitems.csv.noteField.url': 'Website',
  'vaultitems.history.count': '{n, plural, one {# version} other {# versions}}',
  'vaultitems.history.limit': 'Keeping the last {n} versions',
  'vaultitems.history.limitRange': 'Choose between {min} and {max} versions',
  'vaultitems.history.limitAccept': 'Keep {n, plural, one {# version} other {# versions}}',
  'vaultitems.history.dropped': 'An old version was removed so the newest ones fit',
  'vaultitems.history.pinned': 'Pinned, so the count never removes it',
  'vaultitems.history.pinAction': 'Pin this version',
  'vaultitems.history.pinLimit': 'You can pin up to {max} versions',
  'vaultitems.history.quota':
    'History is using {percent}% of its space. Lower the number kept, or pin fewer versions.',
  'vaultitems.history.restored': 'Restored version {n} as the newest version',
  'vaultitems.history.noWrite':
    'You can read this item but not change it, so a version cannot be restored',
  'vaultitems.history.unopenable': 'This version cannot be opened',
  'vaultitems.history.unknownAuthor': 'Unknown',
  'vaultitems.history.noAccess': 'You cannot see this item',
  'vaultitems.history.unavailable': 'Not on this device yet',
  'vaultitems.history.queued': 'Will download when you are back online',
  'vaultitems.history.localOnly':
    'The server did not answer, so this is the copy kept on this device',
  'vaultitems.history.badSignature':
    'The signature on this version does not match, so its author is unverified',
  'vaultitems.history.formerMember': 'Former member',
  'vaultitems.history.limit.dropped':
    'A version removed by the count is gone, with no way to bring it back.',
  'vaultitems.history.limit.unopenable':
    'A version whose key no longer opens is listed but cannot be read, and support cannot open it either.',
  'vaultitems.history.limit.delete':
    'Deleting an item deletes its history. The trash window is the only way back.',
  'vaultitems.history.limit.resync':
    'A device that was away for a long time can miss versions that were removed while it was gone.',
  'vaultitems.history.limit.backup':
    'History is not a backup. Lose every device and every recovery route and the history goes with your secrets.',
  'vaultitems.history.limit.keyHolder':
    'History is not tamper proof against the person who holds the key.',
  'vaultitems.history.limit.conflict':
    'When two devices save the same item, you choose which version wins. Secrets never choose for you.',
  'vaultitems.compare.title': 'Compare versions',
  'vaultitems.compare.confirmLarge':
    'These two versions are {size} together. Show the whole difference?',
  'vaultitems.compare.unavailable': 'One side of this comparison cannot be opened',
  'vaultitems.compare.copyConfirm': 'Copy this comparison? It holds the values of {fields}.',
  'vaultitems.compare.warning':
    'The difference is decrypted content, and the same screen protections apply.',
  'vaultitems.compare.locked': 'Unlock Secrets to compare versions',
  'vaultitems.compare.notSynced': 'Not on this device yet',
  'vaultitems.compare.unreadable': 'Unreadable: the key for this version is gone',
  'vaultitems.compare.limit.watcher': 'Anyone who can see your screen can see both versions.',
  'vaultitems.compare.limit.seen': 'A value you reveal stays in your memory, not in the app.',
  'vaultitems.compare.limit.proof':
    'A comparison shows that a key signed a change, not who was at the keyboard.',
  'vaultitems.compare.limit.dropped': 'A version the count removed cannot be compared.',
  'vaultitems.compare.limit.sync':
    'If sync is behind, the comparison can be missing the newest version.',
  'vaultitems.compare.limit.copied': 'Text you copy can be read by other apps.',
  'vaultitems.history.band.tiny': 'Under {size} KB',
  'vaultitems.history.band.small': '{from} to {to} KB',
  'vaultitems.history.band.medium': '{from} to {to} KB',
  'vaultitems.history.band.large': 'Over {size} KB',
  'vaultitems.history.restoreAction': 'Restore this version',
  'vaultitems.history.cancel': 'Cancel',
  'vaultitems.compare.reveal': 'Reveal',
  'vaultitems.compare.showDiff': 'Show the difference',
  'vaultitems.compare.copy': 'Copy',
  'vaultitems.compare.changed': 'Changed',
  'vaultitems.history.title': 'Version history',
} as const

/** Every key this lane defines. A locale map that misses one is a type error at the map. */
export type VaultItemsKey = keyof typeof EN

export const en: Record<VaultItemsKey, string> = EN
