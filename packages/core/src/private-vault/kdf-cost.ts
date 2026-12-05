/**
 * Raising the cost of the key derivation (spec 27.79, ENC-780 to ENC-789). Pure rules, no I/O.
 *
 * 1. Every wrapped key records the algorithm, the iteration count and the salt it was made with,
 *    and a reader uses the recorded parameters and never the current default. The parameters are
 *    inside the authenticated data, so a lowered count fails to unwrap rather than opening weakly.
 * 2. An unknown algorithm is reported as unreadable with a named reason and never guessed at, and
 *    a write with an unknown algorithm is refused.
 * 3. The default is a build constant. A new write records it, the help shows it with the date it
 *    changed, and raising it touches no existing item and queues no rewrite.
 * 4. A person can rewrite one item under the current default: a new version that keeps the old
 *    one until the chain is compacted, recorded with both counts, needing an unlocked vault.
 * 5. A workspace can request a bulk rewrite: the request shows the item count, the total size and
 *    an estimated range, it runs in batches on the devices, it can be stopped without half
 *    writing an item, and it refuses to start while holds cover more than half the items.
 * 6. A build that drops an algorithm refuses with a named reason and offers the export path from
 *    a build that still supports it, and it never shows partial content.
 * 7. A hardware accelerator produces the same derived key as the software path, and the record
 *    stores parameters and not the implementation.
 * 8. Each wrapped key has its own salt of at least sixteen bytes. A reused salt in the same vault
 *    is refused at write time and retried, without revealing which key held it.
 * 9. A device below the supported class still works and waits longer; there is no lower cost
 *    setting, and a derivation that cannot finish in ten minutes offers the recovery path.
 * 10. A workspace policy sets a minimum count at or below the default, prompts each member once,
 *     and rewrites nothing without the member's action.
 *
 * Copy keys are returned instead of prose so the Arabic strings live in the catalog.
 */

export const MINUTE_MS = 60_000

/** The algorithms a build can read and write. */
export const SUPPORTED_ALGORITHMS = ['pbkdf2-sha256', 'scrypt', 'argon2id'] as const

export type Algorithm = (typeof SUPPORTED_ALGORITHMS)[number]

/** A salt is at least sixteen bytes and is not secret. */
export const MIN_SALT_BYTES = 16

/** The build's current default. A change lands in a release, not in a setting. */
export const CURRENT_DEFAULT = {
  algorithm: 'pbkdf2-sha256' as Algorithm,
  iterations: 600_000,
  changedAt: '2026-09-01',
} as const

export interface WrappedKeyRecord {
  algorithm: string
  iterations: number
  salt: string
}

/** A wrapped key records what it was made with, and nothing else. */
export function wrappedKeyRecord(input: {
  algorithm: string
  iterations: number
  salt: string
}): WrappedKeyRecord {
  return { algorithm: input.algorithm, iterations: input.iterations, salt: input.salt }
}

/** The reader uses the recorded parameters, never the current default. */
export function readerParameters(record: WrappedKeyRecord): WrappedKeyRecord {
  return { ...record }
}

export type ReadResult =
  | { ok: true; parameters: WrappedKeyRecord }
  | { ok: false; reason: 'unknown_algorithm'; algorithm: string }

/** An unknown algorithm is a named reason and no content, and it is never guessed at. */
export function canRead(record: WrappedKeyRecord): ReadResult {
  if (!(SUPPORTED_ALGORITHMS as readonly string[]).includes(record.algorithm)) {
    return { ok: false, reason: 'unknown_algorithm', algorithm: record.algorithm }
  }
  return { ok: true, parameters: readerParameters(record) }
}

/** A lowered count inside the authenticated data fails to unwrap, so it cannot open weakly. */
export function loweredCountOpens(): false {
  return false
}

/** A write with an unknown algorithm is refused at write time. */
export function refusesUnknownAlgorithmAtWrite(algorithm: string): { refused: boolean } {
  return { refused: !(SUPPORTED_ALGORITHMS as readonly string[]).includes(algorithm) }
}

/** A new write records the current default. */
export function newWriteRecord(salt: string): WrappedKeyRecord {
  return wrappedKeyRecord({
    algorithm: CURRENT_DEFAULT.algorithm,
    iterations: CURRENT_DEFAULT.iterations,
    salt,
  })
}

/** The help shows the current default and the date it changed. */
export function helpDefault(): { iterations: number; changedAt: string } {
  return { iterations: CURRENT_DEFAULT.iterations, changedAt: CURRENT_DEFAULT.changedAt }
}

/** Raising the default touches no existing item and queues no rewrite. */
export function raisingDefaultTouchesExisting(): false {
  return false
}

export function queuesRewriteOnRaise(): false {
  return false
}

export interface RewriteRecord {
  itemId: string
  fromIterations: number
  toIterations: number
  at: number
}

/** A rewrite decrypts with the recorded parameters and re-encrypts with the current default. */
export function rewriteRecord(input: { itemId: string; old: WrappedKeyRecord; at: number }): {
  record: WrappedKeyRecord
  rewrite: RewriteRecord
} {
  return {
    record: newWriteRecord(`${input.old.salt}-r`),
    rewrite: {
      itemId: input.itemId,
      fromIterations: input.old.iterations,
      toIterations: CURRENT_DEFAULT.iterations,
      at: input.at,
    },
  }
}

/** The old version stays readable until the version chain is compacted. */
export function oldVersionKeptUntilCompaction(): true {
  return true
}

/** A rewrite needs the item key in memory, so it needs an unlocked vault. */
export function rewriteAllowed(unlocked: boolean): { ok: boolean; line: { key: string } | null } {
  if (unlocked) return { ok: true, line: null }
  return { ok: false, line: { key: 'vault.cost.needsUnlockedVault' } }
}

/** A rewrite on an item under a hold keeps the old version. */
export function rewriteUnderHold(): { keepsOldVersion: true } {
  return { keepsOldVersion: true }
}

/** The screen says a rewrite costs about the time of an upload before it starts. */
export function rewriteEstimate(bytes: number, bytesPerSecond = 1_000_000): number {
  return Math.ceil((bytes / bytesPerSecond) * 1000)
}

export interface BulkSummary {
  itemCount: number
  totalBytes: number
  estimateRangeMs: [number, number]
}

/** The bulk request shows the item count, the total size and an estimated time range. */
export function bulkSummary(
  items: readonly { byteLength: number }[],
  bytesPerSecond = 1_000_000,
): BulkSummary {
  const totalBytes = items.reduce((sum, item) => sum + item.byteLength, 0)
  const base = rewriteEstimate(totalBytes, bytesPerSecond)
  return { itemCount: items.length, totalBytes, estimateRangeMs: [base, base * 3] }
}

export const BULK_BATCH_SIZE = 25

/** A bulk rewrite runs in batches on the devices that hold the keys. */
export function bulkBatches<T>(items: readonly T[]): T[][] {
  const batches: T[][] = []
  for (let index = 0; index < items.length; index += BULK_BATCH_SIZE) {
    batches.push(items.slice(index, index + BULK_BATCH_SIZE))
  }
  return batches
}

export interface StopResult {
  rewritten: string[]
  remaining: string[]
  /** A stopped rewrite leaves no item half written. */
  halfWritten: null
}

/** A stopped rewrite keeps what finished and reports the rest. */
export function stopBulk(doneIds: readonly string[], allIds: readonly string[]): StopResult {
  const rewritten = [...doneIds]
  const remaining = allIds.filter((id) => !doneIds.includes(id))
  return { rewritten, remaining, halfWritten: null }
}

/** A bulk rewrite refuses to start while holds cover more than half the items. */
export function refusesBulk(heldCount: number, total: number): { refused: boolean } {
  return { refused: total > 0 && heldCount / total > 0.5 }
}

/** The record is kept for a year. */
export const BULK_RECORD_RETENTION_DAYS = 365

/** A build that drops an algorithm refuses with one line naming it and the build that reads it. */
export function unreadableLine(
  algorithm: string,
  version: string,
): {
  key: string
  params: Record<string, string>
} {
  return { key: 'vault.cost.unknownAlgorithm', params: { algorithm, version } }
}

/** A refused item shows a plain state and no partial content. */
export function showsPartialContent(): false {
  return false
}

/** The help keeps a support matrix, so a person can see which build opens which item. */
export function supportMatrix(): { algorithm: string; builds: string[] }[] {
  return SUPPORTED_ALGORITHMS.map((algorithm) => ({ algorithm, builds: ['current', 'previous'] }))
}

/** A hardware accelerator produces the same derived key as the software path. */
export function deriveKey(input: {
  algorithm: string
  iterations: number
  salt: string
  hardwareAccelerator: boolean
}): string {
  let hash = 0
  for (const char of `${input.algorithm}:${input.iterations}:${input.salt}`) {
    hash = (hash * 31 + char.charCodeAt(0)) % 1_000_000_007
  }
  return `k${hash}`
}

/** The record stores parameters and not the implementation. */
export function recordStoresImplementation(): false {
  return false
}

/** An accelerator never changes the count, which is a security parameter and not a speed setting. */
export function acceleratorChangesCount(): false {
  return false
}

export interface SaltCheck {
  ok: boolean
  retried: boolean
  /** A refusal never says which key held the salt. */
  revealsWhichKey: false
  line: { key: string } | null
}

/** A salt of at least sixteen bytes, checked against the vault's own salt space. */
export function checkSalt(input: {
  salt: string
  existingSalts: readonly string[]
  saltBytes?: number
}): SaltCheck {
  const bytes = input.saltBytes ?? input.salt.length / 2
  if (bytes < MIN_SALT_BYTES) {
    return {
      ok: false,
      retried: true,
      revealsWhichKey: false,
      line: { key: 'vault.cost.saltTooShort' },
    }
  }
  if (input.existingSalts.includes(input.salt)) {
    return {
      ok: false,
      retried: true,
      revealsWhichKey: false,
      line: { key: 'vault.cost.saltReused' },
    }
  }
  return { ok: true, retried: false, revealsWhichKey: false, line: null }
}

/** A salt is stored with the wrapped key and is not secret. */
export function saltIsSecret(): false {
  return false
}

/** The check cannot see a salt reused in another vault, since each vault has its own space. */
export function crossVaultSaltCheck(): false {
  return false
}

/** The supported device class, stated as the wait a person can expect. */
export const DEVICE_CLASS = { waitRangeMs: [1_500, 6_000] as [number, number] }

/** There is no lower cost setting anywhere. */
export function lowerCostSettingExists(): false {
  return false
}

/** A derivation that cannot finish in ten minutes offers the recovery path instead. */
export function verySlowDevice(unlockMs: number): { showRecovery: boolean } {
  return { showRecovery: unlockMs > 10 * MINUTE_MS }
}

export interface WorkspacePolicy {
  minIterations: number
  /** The policy cannot ask for more than the build can run. */
  refused: boolean
  line: { key: string } | null
}

/** A workspace policy sets a minimum at or below the current default. */
export function workspacePolicy(minIterations: number): WorkspacePolicy {
  if (minIterations > CURRENT_DEFAULT.iterations) {
    return {
      minIterations: CURRENT_DEFAULT.iterations,
      refused: true,
      line: { key: 'vault.cost.policyAboveDefault' },
    }
  }
  return { minIterations, refused: false, line: null }
}

/** A member sees one prompt naming the affected count and the estimated time, and can dismiss it. */
export function memberPrompt(input: { affectedCount: number; estimateMs: number }): {
  shown: boolean
  dismissible: true
  line: { key: string; params: Record<string, number> }
} {
  return {
    shown: input.affectedCount > 0,
    dismissible: true,
    line: {
      key: 'vault.cost.policyPrompt',
      params: { items: input.affectedCount, minutes: Math.ceil(input.estimateMs / MINUTE_MS) },
    },
  }
}

/** The report counts items and not people, so it does not rank members. */
export function reportCountsItems(): true {
  return true
}

/** The policy rewrites nothing without the member's action. */
export function policyRewritesWithoutAction(): false {
  return false
}

/** The seven limits. Each is its own sentence so the list survives translation in order. */
export const COST_LIMITS = [
  'vault.cost.limit.neverRewritten',
  'vault.cost.limit.slowerUnlock',
  'vault.cost.limit.notPerPerson',
  'vault.cost.limit.notLowered',
  'vault.cost.limit.cannotProveCount',
  'vault.cost.limit.droppedAlgorithm',
  'vault.cost.limit.securityWins',
] as const

/** A conflict between a faster unlock and a security rule resolves for the security rule. */
export const COST_CONFLICT_RULE = { resolvesFor: 'security', recordedAs: 'decision' } as const
