/**
 * Message keys owned by the vault erase dialog (spec 27, ENC-1204, ENC-1206, ENC-1210). Add this
 * lane's keys here, in both locales, and nowhere else. Keys must be unique across the whole catalog
 * (tests/i18n-lanes.test.ts).
 */
export const en: Record<string, string> = {
  'vault.shred.title': 'Erase this vault',
  'vault.shred.what':
    'Erasing destroys the key first, so every item becomes unreadable, and then deletes the encrypted items on this device.',
  'vault.shred.unreadable': 'What stops opening',
  'vault.shred.remains': 'What stays readable',
  'vault.shred.typeWord': 'Type {word} to confirm',
  'vault.shred.action': 'Erase the vault',
  'vault.shred.cancel': 'Keep the vault',
  'vault.shred.confirmWrong': 'That is not the confirmation word, so nothing was erased.',
  'vault.shred.error': 'The erase did not finish. Nothing was erased if the key step failed.',
  'vault.shred.record':
    'This device: the key was destroyed at {at}. Nothing here proves no earlier copy exists.',
}
