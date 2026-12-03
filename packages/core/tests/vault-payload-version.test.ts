import { describe, expect, it } from 'vitest'

import {
  ALLOWED_COLUMN_TYPES,
  INTEGRITY_SAMPLE,
  MIGRATION_FAILURE_LIMIT,
  MIN_RELEASES_BEFORE_READER_REMOVAL,
  PAYLOAD_VERSIONS,
  afterFailures,
  columnAllowed,
  derivationUpgrade,
  integrityCheck,
  integrityCheckRuns,
  interruptionState,
  migrationFailure,
  migrationKind,
  missingMigrationEntries,
  payloadQueue,
  payloadUpgrade,
  payloadUpgradeOrder,
  plaintextMigrationRun,
  readAfterRevert,
  readPayload,
  readersFor,
  removalIsReleaseNote,
  restoreBackup,
  revertAllowed,
  rewritesCiphertextInPlace,
  vaultMigrationReview,
  versionMarkerAfterFailure,
  writerVersion,
} from '../src/private-vault/payload-version'

describe('two kinds of schema change', () => {
  it('separates a plaintext migration from a payload version bump', () => {
    expect(migrationKind({ touchesPayload: false })).toBe('plaintext')
    expect(migrationKind({ touchesPayload: true })).toBe('payload')
  })

  it('never rewrites ciphertext in place and upgrades lazily', () => {
    expect(rewritesCiphertextInPlace()).toBe(false)
    expect(payloadUpgrade({ itemTouched: true })).toEqual({
      runs: true,
      logged: true,
      bulk: false,
    })
    expect(payloadUpgrade({ itemTouched: false }).runs).toBe(false)
  })
})

describe('a plaintext column beside ciphertext', () => {
  it('allows an id, a time, a count, a size or a hash', () => {
    for (const type of ALLOWED_COLUMN_TYPES) {
      expect(columnAllowed({ type, commented: true }).allowed).toBe(true)
    }
    expect(ALLOWED_COLUMN_TYPES).toHaveLength(6)
  })

  it('refuses user content, a kind, derived data and a debug column', () => {
    expect(columnAllowed({ type: 'userContent' })).toMatchObject({
      allowed: false,
      reason: 'forbiddenType',
    })
    expect(columnAllowed({ type: 'kind' }).allowed).toBe(false)
    expect(columnAllowed({ type: 'derivedFromPlaintext' }).allowed).toBe(false)
    expect(columnAllowed({ type: 'debug' }).allowed).toBe(false)
  })

  it('asks for the comment naming the allowed type', () => {
    expect(columnAllowed({ type: 'hash' })).toEqual({
      allowed: true,
      needsComment: true,
      reason: 'allowedType',
    })
    expect(columnAllowed({ type: 'hash', commented: true }).needsComment).toBe(false)
  })
})

describe('bumping the payload version', () => {
  it('writes the newest version and keeps every reader', () => {
    expect(writerVersion()).toBe(PAYLOAD_VERSIONS[PAYLOAD_VERSIONS.length - 1])
    expect(readersFor()).toEqual([...PAYLOAD_VERSIONS])
  })

  it('refuses an unknown version instead of guessing', () => {
    expect(readPayload(2)).toEqual({ ok: true, version: 2 })
    expect(readPayload(99)).toEqual({ ok: false, reason: 'unsupported_version', version: 99 })
  })

  it('treats removing an old reader as a release note item', () => {
    expect(removalIsReleaseNote()).toBe(true)
  })
})

describe('migrating the key derivation on a local database', () => {
  it('runs derive, canary, write, mark and logs counts without the key', () => {
    const upgrade = derivationUpgrade()
    expect(upgrade.steps).toEqual(['derive', 'verifyCanary', 'writeNewRecord', 'markOldSuperseded'])
    expect(upgrade.canary).toBe('verifiedBeforeWrite')
    expect(upgrade.logRecords).toBe('parameterCounts')
    expect(upgrade.logsKey).toBe(false)
  })

  it('leaves the old record in force until the new one is written', () => {
    expect(interruptionState(2)).toMatchObject({ oldRecordInForce: true, newRecordPresent: false })
    expect(interruptionState(3)).toMatchObject({ oldRecordInForce: false, newRecordPresent: true })
    expect(interruptionState(4).readerAcceptsEither).toBe(true)
  })
})

describe('migrating while the vault is locked', () => {
  it('runs plaintext migrations before the first screen and stops on failure', () => {
    expect(plaintextMigrationRun()).toEqual({
      when: 'appStart',
      beforeFirstScreen: true,
      failure: 'stopWithSupportLink',
    })
  })

  it('queues payload work with item ids only and keeps items readable', () => {
    const queue = payloadQueue({ itemIds: ['a', 'b'], dismissedAt: null, now: 0 })
    expect(queue.pending).toBe(2)
    expect(queue.storedFields).toEqual(['itemId'])
    expect(queue.readableWhilePending).toBe(true)
  })

  it('brings a dismissed count back after a week', () => {
    const day = 24 * 60 * 60 * 1000
    expect(payloadQueue({ itemIds: ['a'], dismissedAt: 0, now: 3 * day }).reappearsAfterDays).toBe(
      7,
    )
    expect(payloadQueue({ itemIds: ['a'], dismissedAt: 0, now: 8 * day }).reappearsAfterDays).toBe(
      0,
    )
  })
})

describe('a migration that fails', () => {
  it('writes the new payload before deleting the old one', () => {
    expect(payloadUpgradeOrder()).toEqual(['writeNew', 'verifyNew', 'deleteOld'])
  })

  it('records the migration name and an error code and no payload', () => {
    expect(migrationFailure({ name: '0042_vault_items', code: 'E_LOCK' })).toEqual({
      name: '0042_vault_items',
      code: 'E_LOCK',
      containsPayload: false,
    })
  })

  it('stops after three failures and offers diagnostics', () => {
    expect(MIGRATION_FAILURE_LIMIT).toBe(3)
    expect(afterFailures(2)).toEqual({ retry: true, offerDiagnostics: false })
    expect(afterFailures(3)).toEqual({ retry: false, offerDiagnostics: true })
  })

  it('leaves the version marker where it was so the next start retries', () => {
    expect(versionMarkerAfterFailure()).toEqual({ advanced: false, retries: true })
  })
})

describe('restoring an old backup', () => {
  it('accepts a version the app still reads and queues its items', () => {
    expect(restoreBackup(1, readersFor())).toEqual({
      accepted: true,
      reason: 'supported',
      writes: true,
      queued: 1,
    })
  })

  it('refuses a newer version without writing', () => {
    expect(restoreBackup(9, readersFor())).toEqual({
      accepted: false,
      reason: 'unsupported_version',
      writes: false,
      queued: 0,
    })
  })

  it('refuses a version whose reader was removed without writing', () => {
    expect(restoreBackup(1, [3])).toEqual({
      accepted: false,
      reason: 'reader_removed',
      writes: false,
      queued: 0,
    })
  })
})

describe('integrity check after a migration', () => {
  it('samples twenty items, compares hashes and never decrypts', () => {
    expect(INTEGRITY_SAMPLE).toBe(20)
    const result = integrityCheck({
      sampleHashes: [
        { itemId: 'a', stored: 'x', expected: 'x' },
        { itemId: 'b', stored: 'y', expected: 'z' },
      ],
    })
    expect(result).toEqual({
      sampled: 2,
      mismatched: ['b'],
      decrypts: false,
      blockingScreen: true,
    })
  })

  it('runs once after a vault table migration and not on every start', () => {
    expect(integrityCheckRuns({ migratedVaultTable: true, runsThisStart: 0 })).toBe(true)
    expect(integrityCheckRuns({ migratedVaultTable: true, runsThisStart: 1 })).toBe(false)
    expect(integrityCheckRuns({ migratedVaultTable: false, runsThisStart: 0 })).toBe(false)
  })
})

describe('the migration list and its review', () => {
  it('requires the metadata line and both reviews for a vault table', () => {
    expect(
      vaultMigrationReview({
        touchesVaultTable: true,
        metadataLine: false,
        columnsChecked: true,
        versionsChecked: false,
      }),
    ).toEqual({ passes: false, missing: ['metadataLine', 'versionRules'] })
    expect(
      vaultMigrationReview({
        touchesVaultTable: true,
        metadataLine: true,
        columnsChecked: true,
        versionsChecked: true,
      }),
    ).toEqual({ passes: true, missing: [] })
    expect(
      vaultMigrationReview({
        touchesVaultTable: false,
        metadataLine: false,
        columnsChecked: false,
        versionsChecked: false,
      }),
    ).toEqual({ passes: true, missing: [] })
  })

  it('names a migration that has no entry in this folder', () => {
    expect(
      missingMigrationEntries(['0042_vault_items', '0043_other'], ['0042_vault_items']),
    ).toEqual(['0043_other'])
  })
})

describe('undoing a payload version bump', () => {
  it('is allowed inside two releases while the old reader is kept', () => {
    expect(MIN_RELEASES_BEFORE_READER_REMOVAL).toBe(2)
    expect(revertAllowed({ releasesSinceBump: 1, oldReaderRemoved: false })).toEqual({
      allowed: true,
      keepsNewPayloadsReadable: true,
      reason: 'retainedReader',
    })
    expect(revertAllowed({ releasesSinceBump: 3, oldReaderRemoved: false }).allowed).toBe(false)
  })

  it('is refused once the old reader is gone', () => {
    expect(revertAllowed({ releasesSinceBump: 1, oldReaderRemoved: true })).toEqual({
      allowed: false,
      keepsNewPayloadsReadable: true,
      reason: 'oldReaderRemoved',
    })
  })

  it('still reads a payload written in the new version after a revert', () => {
    expect(readAfterRevert(writerVersion())).toEqual({ ok: true, version: writerVersion() })
  })
})
