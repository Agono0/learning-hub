/**
 * Schema changes under encryption (spec 27.21, ENC-200 to ENC-209). Pure rules, no I/O.
 *
 * 1. A plaintext column change is a normal migration and a payload change is a version bump with a
 *    reader that handles both versions. A migration never rewrites ciphertext in place, and a
 *    client-side payload upgrade runs lazily on the next unlock that touches the item and is logged.
 * 2. A new plaintext column is allowed only when it holds an id, a time, a count, a size or a hash,
 *    never user content, a kind or anything derived from plaintext, and the migration carries a
 *    comment naming which allowed type it is.
 * 3. A payload version bump adds the version and its reader, keeps the old reader for at least two
 *    releases, and switches the writer in the same release. An unknown version is refused rather
 *    than guessed, and removing an old reader is a release note item.
 * 4. A key derivation upgrade runs after a successful unlock with the old parameters, in the order
 *    derive, verify by canary, write the new record, mark the old superseded, and an interruption at
 *    any point leaves a readable state.
 * 5. Plaintext migrations run at start before any screen renders, payload work queues for the next
 *    unlock, a queued item stays readable in its old version, and the queue survives a restart with
 *    item ids only.
 * 6. A plaintext migration runs in one transaction; a payload upgrade writes the new payload before
 *    deleting the old one; a failure is recorded with the migration name and an error code and never
 *    a payload, and three failures of one migration stop retrying and offer the diagnostics bundle.
 * 7. A restore accepts any backup version the app still reads, queues restored items, and refuses a
 *    newer version or a version whose reader was removed without writing anything.
 * 8. An integrity check samples twenty items after a migration that touched a vault table, compares
 *    stored hashes without decrypting, and shows a blocking screen on a mismatch.
 * 9. A migration touching a vault table needs its metadata line and the column and version review,
 *    and a documentation check keeps every such migration in this folder's list.
 * 10. A payload version bump can be reverted while the new version has been out for fewer than two
 *     releases, and the retained reader keeps new payloads readable afterwards.
 *
 * Copy keys are returned instead of prose so the Arabic strings live in the catalog.
 */

export type MigrationKind = 'plaintext' | 'payload'

export interface MigrationEntry {
  name: string
  kind: MigrationKind
  /** Set for a plaintext column change: which allowed type the new column holds. */
  allowedType?: AllowedColumnType
  /** Set for a payload change: the version it introduces. */
  version?: number
}

/** The two kinds are labelled, so a reviewer can see which one a change is. */
export function migrationKind(input: { touchesPayload: boolean }): MigrationKind {
  return input.touchesPayload ? 'payload' : 'plaintext'
}

/** No migration rewrites ciphertext in place. */
export function rewritesCiphertextInPlace(): false {
  return false
}

/** A payload upgrade is lazy and logged, not a bulk rewrite on release. */
export function payloadUpgrade(input: { itemTouched: boolean }): {
  runs: boolean
  logged: true
  bulk: false
} {
  return { runs: input.itemTouched, logged: true, bulk: false }
}

export const ALLOWED_COLUMN_TYPES = [
  'itemId',
  'deviceId',
  'timestamp',
  'partCount',
  'size',
  'hash',
] as const

export type AllowedColumnType = (typeof ALLOWED_COLUMN_TYPES)[number]

export const FORBIDDEN_COLUMN_TYPES = [
  'userContent',
  'kind',
  'derivedFromPlaintext',
  'debug',
] as const

/** A column is allowed only when it holds an id, a time, a count, a size or a hash. */
export function columnAllowed(input: {
  type: AllowedColumnType | (typeof FORBIDDEN_COLUMN_TYPES)[number]
  commented?: boolean
}): { allowed: boolean; needsComment: boolean; reason: string } {
  const allowed = (ALLOWED_COLUMN_TYPES as readonly string[]).includes(input.type)
  return {
    allowed,
    needsComment: allowed && !input.commented,
    reason: allowed ? 'allowedType' : 'forbiddenType',
  }
}

export const PAYLOAD_VERSIONS = [1, 2, 3] as const

/** A writer uses the newest version and a reader keeps the previous one for two releases. */
export function writerVersion(): number {
  return PAYLOAD_VERSIONS[PAYLOAD_VERSIONS.length - 1]
}

export function readersFor(): number[] {
  return [...PAYLOAD_VERSIONS]
}

export type ReadResult =
  { ok: true; version: number } | { ok: false; reason: 'unsupported_version'; version: number }

/** An unknown version is refused and never guessed at. */
export function readPayload(version: number): ReadResult {
  if ((PAYLOAD_VERSIONS as readonly number[]).includes(version)) return { ok: true, version }
  return { ok: false, reason: 'unsupported_version', version }
}

/** Removing an old reader is a release note item, since an unsynced device may still hold it. */
export function removalIsReleaseNote(): true {
  return true
}

export interface DerivationUpgrade {
  steps: string[]
  canary: 'verifiedBeforeWrite'
  logRecords: 'parameterCounts'
  logsKey: false
}

/** The upgrade order, so an interruption at any point leaves a readable state. */
export function derivationUpgrade(): DerivationUpgrade {
  return {
    steps: ['derive', 'verifyCanary', 'writeNewRecord', 'markOldSuperseded'],
    canary: 'verifiedBeforeWrite',
    logRecords: 'parameterCounts',
    logsKey: false,
  }
}

/** An interruption before the new record leaves the old one in force; after it, both are accepted. */
export function interruptionState(completedSteps: number): {
  oldRecordInForce: boolean
  newRecordPresent: boolean
  readerAcceptsEither: true
} {
  const newRecordPresent = completedSteps >= 3
  return {
    oldRecordInForce: !newRecordPresent,
    newRecordPresent,
    readerAcceptsEither: true,
  }
}

/** Plaintext migrations run before any screen renders; a failure stops the app with support. */
export function plaintextMigrationRun(): {
  when: 'appStart'
  beforeFirstScreen: true
  failure: 'stopWithSupportLink'
} {
  return { when: 'appStart', beforeFirstScreen: true, failure: 'stopWithSupportLink' }
}

/** Payload work queues for the next unlock and the queue holds item ids only. */
export function payloadQueue(input: {
  itemIds: readonly string[]
  dismissedAt: number | null
  now: number
}): {
  pending: number
  storedFields: string[]
  reappearsAfterDays: number
  readableWhilePending: true
} {
  const dismissedRecently =
    input.dismissedAt !== null && input.now - input.dismissedAt < 7 * 24 * 60 * 60 * 1000
  return {
    pending: input.itemIds.length,
    storedFields: ['itemId'],
    reappearsAfterDays: dismissedRecently ? 7 : 0,
    readableWhilePending: true,
  }
}

/** A payload upgrade writes the new payload before the old one is deleted. */
export function payloadUpgradeOrder(): string[] {
  return ['writeNew', 'verifyNew', 'deleteOld']
}

/** A failure is recorded with the migration name and an error code and never a payload. */
export function migrationFailure(input: { name: string; code: string }): {
  name: string
  code: string
  containsPayload: false
} {
  return { name: input.name, code: input.code, containsPayload: false }
}

export const MIGRATION_FAILURE_LIMIT = 3

/** Three failures of one migration stop retrying and offer the diagnostics bundle. */
export function afterFailures(failures: number): {
  retry: boolean
  offerDiagnostics: boolean
} {
  const stop = failures >= MIGRATION_FAILURE_LIMIT
  return { retry: !stop, offerDiagnostics: stop }
}

/** A failed migration leaves the version marker intact, so the next start retries it. */
export function versionMarkerAfterFailure(): { advanced: false; retries: true } {
  return { advanced: false, retries: true }
}

/** A restore accepts any version the app still reads and refuses the rest without writing. */
export function restoreBackup(
  version: number,
  appReads: readonly number[],
): {
  accepted: boolean
  reason: 'supported' | 'unsupported_version' | 'reader_removed'
  writes: boolean
  queued: number
} {
  if (appReads.includes(version)) {
    return { accepted: true, reason: 'supported', writes: true, queued: 1 }
  }
  if (version > Math.max(...appReads)) {
    return { accepted: false, reason: 'unsupported_version', writes: false, queued: 0 }
  }
  return { accepted: false, reason: 'reader_removed', writes: false, queued: 0 }
}

/** The integrity check samples twenty items, compares stored hashes and never decrypts. */
export const INTEGRITY_SAMPLE = 20

export function integrityCheck(input: {
  sampleHashes: readonly { itemId: string; stored: string; expected: string }[]
}): {
  sampled: number
  mismatched: string[]
  decrypts: false
  blockingScreen: boolean
} {
  const mismatched = input.sampleHashes
    .filter((row) => row.stored !== row.expected)
    .map((row) => row.itemId)
  return {
    sampled: input.sampleHashes.length,
    mismatched,
    decrypts: false,
    blockingScreen: mismatched.length > 0,
  }
}

/** The check runs once after a migration, not on every start. */
export function integrityCheckRuns(input: {
  migratedVaultTable: boolean
  runsThisStart: number
}): boolean {
  return input.migratedVaultTable && input.runsThisStart === 0
}

/** A migration touching a vault table needs its metadata line and the two reviews. */
export function vaultMigrationReview(input: {
  touchesVaultTable: boolean
  metadataLine: boolean
  columnsChecked: boolean
  versionsChecked: boolean
}): { passes: boolean; missing: string[] } {
  if (!input.touchesVaultTable) return { passes: true, missing: [] }
  const missing: string[] = []
  if (!input.metadataLine) missing.push('metadataLine')
  if (!input.columnsChecked) missing.push('columnRules')
  if (!input.versionsChecked) missing.push('versionRules')
  return { passes: missing.length === 0, missing }
}

/** Every migration that mentions a vault table has an entry in this folder's list. */
export function missingMigrationEntries(
  migrationFiles: readonly string[],
  listedNames: readonly string[],
): string[] {
  return migrationFiles.filter((file) => !listedNames.includes(file))
}

export const MIN_RELEASES_BEFORE_READER_REMOVAL = 2

/** A revert is allowed while the new version has been out for fewer than two releases. */
export function revertAllowed(input: { releasesSinceBump: number; oldReaderRemoved: boolean }): {
  allowed: boolean
  keepsNewPayloadsReadable: boolean
  reason: string
} {
  if (input.oldReaderRemoved) {
    return {
      allowed: false,
      keepsNewPayloadsReadable: true,
      reason: 'oldReaderRemoved',
    }
  }
  return {
    allowed: input.releasesSinceBump < MIN_RELEASES_BEFORE_READER_REMOVAL,
    keepsNewPayloadsReadable: true,
    reason: 'retainedReader',
  }
}

/** After a revert the retained reader keeps a payload written in the new version readable. */
export function readAfterRevert(version: number): ReadResult {
  return readPayload(version)
}
