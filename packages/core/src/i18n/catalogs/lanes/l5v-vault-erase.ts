/**
 * Message keys for vault erasure (spec 27 ENC-067, ENC-1204 to ENC-1210). Add this lane's keys
 * here, in both locales, and nowhere else.
 */
export const en: Record<string, string> = {
  'vault.erase.title': 'Erase this vault',
  'vault.erase.subtitle': 'Destroy the key that opens every note in this vault.',
  'vault.erase.body':
    'Erasing destroys the key. Nothing in this vault opens again, on this device or from a copy of it.',
  'vault.erase.limit':
    'The key is destroyed. The storage medium is not erased, so a flash device may still hold old bytes that can no longer be opened.',
  'vault.erase.limit.title': 'What this cannot do',
  'vault.erase.field': 'Type {word} to confirm',
  'vault.erase.action': 'Erase the vault',
  'vault.erase.failed': 'The vault was not erased. Nothing changed; try again.',
  'vault.erase.done': 'The vault key was destroyed. {n} key rows were removed.',
  'vault.erase.log.title': 'Erase history',
  'vault.erase.log.empty': 'No erase has run on this device.',
  'vault.erase.log.unnamed': 'Unnamed vault',
  'vault.erase.log.done': 'Erased',
  'vault.erase.log.failed': 'Failed',
  'vault.erase.log.step': 'stopped at {step}',
  'vault.erase.error.title': 'Could not read the erase history',
  'vault.erase.error.body': 'Try again in a moment. Nothing changed in the meantime.',
}
