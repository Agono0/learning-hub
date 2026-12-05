/**
 * Backup file rules (spec 27 ENC-050, ENC-054): file names by type, sorted top-level serialisation,
 * no identifying keys, encrypted by default, the typed word for a plain backup (English and Arabic),
 * the passphrase rule, and the choice staying on encrypted after a failure.
 */
import { describe, expect, it } from 'vitest'
import {
  BACKUP_MIN_PASSPHRASE,
  DEFAULT_BACKUP_CHOICE,
  PLAIN_CONFIRM_WORD_AR,
  backupFileName,
  backupKindFromName,
  choiceAfterFailure,
  findIdentifiers,
  serializeBackup,
  validateBackupChoice,
} from '../src/backup-file'

describe('file names (ENC-054 rule 4)', () => {
  it('differ by type and round-trip back to the kind', () => {
    expect(backupFileName('encrypted', '2026-12-01')).toBe('backup-2026-12-01.lhbackup')
    expect(backupFileName('plain', '2026-12-01')).toBe('backup-2026-12-01.json')
    expect(backupKindFromName('backup-2026-12-01.lhbackup')).toBe('encrypted')
    expect(backupKindFromName('backup-2026-12-01.json')).toBe('plain')
    expect(backupKindFromName('notes.json')).toBeNull()
    expect(backupKindFromName('backup-2026-12-01.lhbackup.json')).toBeNull()
  })

  it('refuses a date that is not YYYY-MM-DD', () => {
    expect(() => backupFileName('plain', '12/01/2026')).toThrow()
    expect(() => backupFileName('plain', '2026-12-01T10:00:00Z')).toThrow()
  })
})

describe('serialisation (ENC-050 rule 6)', () => {
  it('sorts the top-level keys and leaves nested order alone', () => {
    const text = serializeBackup({ version: 1, tables: { b: [], a: [] }, exportedAt: 'x' })
    expect(text).toBe('{"exportedAt":"x","tables":{"b":[],"a":[]},"version":1}')
  })

  it('makes two documents with different key order byte-identical', () => {
    const a = serializeBackup({ version: 1, exportedAt: 'x', tables: {} })
    const b = serializeBackup({ tables: {}, exportedAt: 'x', version: 1 })
    expect(a).toBe(b)
  })

  it('keeps Arabic text as UTF-8 characters', () => {
    expect(serializeBackup({ tables: { t: [{ s: 'ب' }] } })).toContain('ب')
  })
})

describe('identifiers (ENC-050 rule 3)', () => {
  it('reports keys that would identify the author, at top level and in the manifest', () => {
    expect(findIdentifiers({ version: 1, tables: {} })).toEqual([])
    expect(findIdentifiers({ version: 1, deviceId: 'd', hostname: 'h' })).toEqual([
      'deviceId',
      'hostname',
    ])
    expect(findIdentifiers({ manifest: { accountId: 'a', checksum: 'x' } })).toEqual([
      'manifest.accountId',
    ])
  })
})

describe('the choice (ENC-054)', () => {
  it('opens on encrypted', () => {
    expect(DEFAULT_BACKUP_CHOICE.kind).toBe('encrypted')
  })

  it('needs 12 characters and a matching confirmation for an encrypted backup', () => {
    expect(BACKUP_MIN_PASSPHRASE).toBe(12)
    expect(validateBackupChoice({ kind: 'encrypted', passphrase: 'short' })).toEqual([
      'passphrase_too_short',
    ])
    expect(
      validateBackupChoice({
        kind: 'encrypted',
        passphrase: 'twelve chars',
        passphraseConfirm: 'twelve chars!',
      }),
    ).toEqual(['passphrase_mismatch'])
    expect(
      validateBackupChoice({
        kind: 'encrypted',
        passphrase: 'twelve chars',
        passphraseConfirm: 'twelve chars',
      }),
    ).toEqual([])
  })

  it('needs the typed word for a plain backup', () => {
    expect(validateBackupChoice({ kind: 'plain' })).toEqual(['plain_confirmation_missing'])
    expect(validateBackupChoice({ kind: 'plain', typedConfirmation: 'yes' })).toEqual([
      'plain_confirmation_missing',
    ])
    expect(validateBackupChoice({ kind: 'plain', typedConfirmation: ' Unencrypted ' })).toEqual([])
  })

  it('accepts the Arabic word only when the interface is Arabic', () => {
    expect(
      validateBackupChoice({
        kind: 'plain',
        typedConfirmation: PLAIN_CONFIRM_WORD_AR,
        locale: 'ar',
      }),
    ).toEqual([])
    expect(
      validateBackupChoice({
        kind: 'plain',
        typedConfirmation: PLAIN_CONFIRM_WORD_AR,
        locale: 'en',
      }),
    ).toEqual(['plain_confirmation_missing'])
  })

  it('stays on encrypted after a failed attempt and drops the typed word', () => {
    const next = choiceAfterFailure({ kind: 'plain', typedConfirmation: 'unencrypted' })
    expect(next.kind).toBe('encrypted')
    expect(next.typedConfirmation).toBeUndefined()
  })
})
