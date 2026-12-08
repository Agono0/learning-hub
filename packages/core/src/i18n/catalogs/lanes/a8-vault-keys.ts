/**
 * Message keys owned by lane A8, vault keys and at-rest storage (spec 27, ENC-032, 055, 060). Keys must be unique
 * across the whole catalog (tests/i18n-lanes.test.ts) and exist in both locales.
 */
export const en: Record<string, string> = {
  'vaultkeys.recovery.title': 'Your recovery key',
  'vaultkeys.recovery.description':
    'If you forget your passphrase, this key opens your secrets. It is shown once and never again.',
  'vaultkeys.recovery.keyLabel': 'Recovery key',
  'vaultkeys.recovery.copy': 'Copy',
  'vaultkeys.recovery.copied': 'Copied',
  'vaultkeys.recovery.copyFailed': 'Could not copy. Select the key and copy it by hand.',
  'vaultkeys.recovery.print': 'Print card',
  'vaultkeys.recovery.saved': 'I saved this key',
  'vaultkeys.recovery.done': 'Done',
  'vaultkeys.recovery.closeAnyway': 'Close without confirming',
  'vaultkeys.recovery.cardTitle': 'Secrets recovery key',
  'vaultkeys.recovery.warning.title': 'Recovery key not confirmed',
  'vaultkeys.recovery.warning.body':
    'You closed the key dialog without saying you saved the key. It is shown once and never stored, so if it is lost your secrets open only with the passphrase.',
  'vaultkeys.atrest.title': 'Encrypt the database on this device',
  'vaultkeys.atrest.switch': 'Encrypt the local database with a passphrase',
  'vaultkeys.atrest.limit1':
    'This protects a copy of the database file taken without your passphrase.',
  'vaultkeys.atrest.limit2':
    'It does not protect the app while it is running on an unlocked device.',
  'vaultkeys.atrest.passphrase': 'Passphrase',
  'vaultkeys.atrest.confirm': 'Type it again',
  'vaultkeys.atrest.enable': 'Turn on',
  'vaultkeys.atrest.disable': 'Turn off',
  'vaultkeys.atrest.disableWarning':
    'Turning this off rewrites the database without encryption. Anyone who copies the file can read it.',
  'vaultkeys.atrest.typed': 'Type the word "{word}" to confirm',
  'vaultkeys.atrest.disableWord': 'unencrypted',
  'vaultkeys.atrest.status.off': 'Off',
  'vaultkeys.atrest.status.on': 'On',
  'vaultkeys.atrest.status.converting': 'Converting',
  'vaultkeys.atrest.progress': 'Re-encrypting: {done} of {total}',
  'vaultkeys.atrest.failed': 'The conversion stopped. It will resume where it left off.',
  'vaultkeys.atrest.error.short':
    'Use at least {n, plural, zero {no characters} one {# character} two {# characters} few {# characters} many {# characters} other {# characters}}.',
  'vaultkeys.atrest.error.mismatch': 'The two passphrases do not match.',
  'vaultkeys.atrest.error.typed': 'Type the confirmation word exactly.',
  'vaultkeys.search.aria': 'Search your secrets',
}

