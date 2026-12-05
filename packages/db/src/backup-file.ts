/**
 * Backup file naming, serialisation and the encrypted-by-default choice (spec 27 ENC-050, ENC-054).
 *
 * - ENC-050 rule 6: the file is UTF-8 JSON with the top-level keys sorted, so two backups of the same
 *   data are byte-comparable. Table order and row order are left as the backup wrote them (tables are in
 *   foreign-key order and rows keep their ids); only the top level is sorted.
 * - ENC-050 rule 3: the document carries no device id, account id or host name. `findIdentifiers` reports
 *   any top-level or manifest key that would identify the author, so a test and a pre-download check can
 *   refuse it.
 * - ENC-054: encrypted is the default and is preselected; a plain backup needs the typed word
 *   `unencrypted` (or the Arabic word when the interface is Arabic); an encrypted backup needs a
 *   passphrase of at least 12 characters and a matching confirmation; file names differ by type
 *   (`backup-<date>.lhbackup` and `backup-<date>.json`); after a failed encrypted attempt the choice
 *   stays on encrypted.
 */

export type BackupKind = 'encrypted' | 'plain'

/** Minimum passphrase length for an encrypted backup (ENC-002). */
export const BACKUP_MIN_PASSPHRASE = 12

export const PLAIN_CONFIRM_WORD_EN = 'unencrypted'
/** The Arabic confirmation word, used when the interface is Arabic (ENC-054 Arabic note). */
export const PLAIN_CONFIRM_WORD_AR = 'غير_مشفّر'

export function backupFileName(kind: BackupKind, date: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new Error('backup date must be YYYY-MM-DD')
  return kind === 'encrypted' ? `backup-${date}.lhbackup` : `backup-${date}.json`
}

/** Which kind a file name says it is, or null for something else. */
export function backupKindFromName(name: string): BackupKind | null {
  if (/^backup-\d{4}-\d{2}-\d{2}\.lhbackup$/.test(name)) return 'encrypted'
  if (/^backup-\d{4}-\d{2}-\d{2}\.json$/.test(name)) return 'plain'
  return null
}

/** JSON text with the top-level keys sorted. Nested objects keep their order. */
export function serializeBackup(doc: Record<string, unknown>): string {
  const sorted: Record<string, unknown> = {}
  for (const k of Object.keys(doc).sort()) sorted[k] = doc[k]
  return JSON.stringify(sorted)
}

const IDENTIFYING_KEYS = [
  'deviceId',
  'device_id',
  'accountId',
  'account_id',
  'host',
  'hostname',
  'machine',
  'userId',
  'user_id',
  'email',
]

/** Top-level or manifest keys that would identify the author. Empty means the document is anonymous. */
export function findIdentifiers(doc: Record<string, unknown>): string[] {
  const found: string[] = []
  const check = (obj: unknown, prefix: string) => {
    if (typeof obj !== 'object' || obj === null || Array.isArray(obj)) return
    for (const k of Object.keys(obj)) {
      if (IDENTIFYING_KEYS.includes(k)) found.push(prefix + k)
    }
  }
  check(doc, '')
  check(doc.manifest, 'manifest.')
  return found.sort()
}

export interface BackupChoice {
  kind: BackupKind
  passphrase?: string
  passphraseConfirm?: string
  typedConfirmation?: string
  locale?: 'en' | 'ar'
}

export type BackupChoiceProblem =
  'passphrase_too_short' | 'passphrase_mismatch' | 'plain_confirmation_missing'

/** The state the screen opens in: encrypted, preselected. */
export const DEFAULT_BACKUP_CHOICE: BackupChoice = { kind: 'encrypted' }

/** Problems that stop the download for this choice. Empty means it may proceed. */
export function validateBackupChoice(c: BackupChoice): BackupChoiceProblem[] {
  const problems: BackupChoiceProblem[] = []
  if (c.kind === 'encrypted') {
    const p = c.passphrase ?? ''
    if (p.length < BACKUP_MIN_PASSPHRASE) problems.push('passphrase_too_short')
    else if (p !== (c.passphraseConfirm ?? '')) problems.push('passphrase_mismatch')
    return problems
  }
  const typed = (c.typedConfirmation ?? '').trim()
  const ok =
    typed.toLowerCase() === PLAIN_CONFIRM_WORD_EN ||
    (c.locale === 'ar' && typed === PLAIN_CONFIRM_WORD_AR)
  if (!ok) problems.push('plain_confirmation_missing')
  return problems
}

/** After a failed encrypted attempt the choice stays encrypted; it never falls back to plain. */
export function choiceAfterFailure(prev: BackupChoice): BackupChoice {
  return { ...prev, kind: 'encrypted', typedConfirmation: undefined }
}
