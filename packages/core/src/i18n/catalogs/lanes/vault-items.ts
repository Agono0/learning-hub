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
  'vaultitems.csv.stopped': '{n} items were imported, then the vault was full or locked.',
  'vaultitems.csv.sourceFile':
    'The CSV file is still on your device. Delete it once you have checked the items.',
  'vaultitems.csv.empty': 'That file has no rows to import.',
  'vaultitems.csv.unreadable': 'That file could not be read.',
  'vaultitems.csv.noteField.username': 'Username',
  'vaultitems.csv.noteField.password': 'Password',
  'vaultitems.csv.noteField.url': 'Website',
} as const

/** Every key this lane defines. A locale map that misses one is a type error at the map. */
export type VaultItemsKey = keyof typeof EN

export const en: Record<VaultItemsKey, string> = EN
