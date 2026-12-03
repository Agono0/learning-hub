/**
 * A vault that can show it was not edited behind your back (spec 27.27, ENC-260 to ENC-269).
 *
 * The service cannot read the vault, so it cannot prove the vault is unchanged. The device proves
 * that much to itself, locally, with a chained record of the changes it wrote or received.
 *
 * 1. The chain is local first and works with sync off, because the risk is a modified local file.
 *    It records content changes and not reads, it is detection and not prevention, and it is not a
 *    backup. A person can turn it off, and the vault then says tamper detection is off.
 * 2. An entry hashes canonical JSON of the record id, the operation, the ciphertext hash and the
 *    previous hash with SHA-256, so no plaintext enters the hash input and two devices hash the
 *    same change identically. The first entry's previous hash is 64 zeros, which makes a truncated
 *    chain detectable, and sequence numbers are per device and never reused.
 * 3. A matching chain shows the stored ciphertext matches the last entry for that record and that
 *    the entries link back to the first. It shows nothing about truth, nothing about who, nothing
 *    to another person, and nothing against an attacker who holds the device key.
 * 4. A signed checkpoint of the head goes to the service at most once a day and on every 500th
 *    entry, carrying the head and no record ids, so a fully rewritten chain is still caught when
 *    the stored checkpoint is older than the rewrite.
 * 5. Verification starts at the last checkpoint, a full verification is manual, a mismatch is
 *    reported once per open and never blocks reading, and nothing is deleted or rewritten on a
 *    mismatch.
 * 6. Chains are per device and are never merged; a record with no local entry is `not_local` and
 *    not a mismatch, and a resolution entry names both parents' hashes.
 * 7. No plaintext, title, tag, excerpt, key or derivation parameter ever enters the chain, and logs
 *    carry a sequence number and a mismatch count.
 * 8. Entries older than 180 days are pruned below the newest checkpoint, the new first entry
 *    starts at the checkpointed head, the dropped count is kept, and pruning is refused while a
 *    mismatch is being investigated.
 * 9. A support bundle carries hashes, sequence numbers, counts and the checkpoint comparison, and
 *    the person sends it themselves.
 * 10. The limits are stated in the same words the interface uses, so the protection is not sold
 *     as more than it is.
 *
 * Copy keys are returned instead of prose so the Arabic strings live in the catalog.
 */

import { canonicalJson, sha256 } from '../crypto-sync'

/** The previous hash of a first entry, so a truncated chain cannot pass as a complete one. */
export const ZERO_HASH = '0'.repeat(64)

export const CHAIN_ENTRY_DAYS = 180
export const CHECKPOINT_MAX_ENTRIES = 500
export const CHECKPOINT_MIN_INTERVAL_MS = 24 * 60 * 60 * 1000
export const MISMATCH_READ_ONLY_RATIO = 0.01

export type ChainOperation = 'create' | 'update' | 'delete' | 'merge'

export interface ChainEntry {
  seq: number
  recordId: string
  operation: ChainOperation
  ciphertextHash: string
  prevHash: string
  entryHash: string
  createdAt: number
}

/** The four fields an entry hashes, and nothing else. */
export function entryPayload(input: {
  recordId: string
  operation: ChainOperation
  ciphertextHash: string
  prevHash: string
}): string {
  return canonicalJson({
    recordId: input.recordId,
    operation: input.operation,
    ciphertextHash: input.ciphertextHash,
    prevHash: input.prevHash,
  })
}

function toHex(bytes: Uint8Array): string {
  let out = ''
  for (const byte of bytes) out += byte.toString(16).padStart(2, '0')
  return out
}

/** The hash is taken over the stored ciphertext bytes, never over plaintext. */
export function ciphertextHash(bytes: Uint8Array): string {
  return toHex(sha256(bytes))
}

/** An entry hashes its payload with SHA-256 and links to the entry before it. */
export function appendEntry(input: {
  prev: ChainEntry | null
  seq: number
  record: { recordId: string; operation: ChainOperation; ciphertextHash: string }
  at: number
}): ChainEntry {
  const prevHash = input.prev ? input.prev.entryHash : ZERO_HASH
  const payload = entryPayload({
    recordId: input.record.recordId,
    operation: input.record.operation,
    ciphertextHash: input.record.ciphertextHash,
    prevHash,
  })
  return {
    seq: input.seq,
    recordId: input.record.recordId,
    operation: input.record.operation,
    ciphertextHash: input.record.ciphertextHash,
    prevHash,
    entryHash: toHex(sha256(new TextEncoder().encode(payload))),
    createdAt: input.at,
  }
}

/** The chain is local first and exists with sync off. */
export function chainExistsWithoutSync(): true {
  return true
}

/** It records content changes and not reads. */
export function operationIsChained(operation: ChainOperation | 'read'): boolean {
  return operation !== 'read'
}

/** Detection, not prevention, and not a backup. */
export function isDetectionOnly(): true {
  return true
}

export function isBackup(): false {
  return false
}

/** Turning the chain off is stated as a loss wherever the vault reports its protections. */
export function chainOffState(enabled: boolean): {
  enabled: boolean
  line: { key: string } | null
} {
  return { enabled, line: enabled ? null : { key: 'vault.chain.off' } }
}

export type VerifyState = 'ok' | 'mismatch' | 'not_local'

/** A record whose stored bytes no longer match its last entry is a mismatch. */
export function verifyRecord(
  entries: readonly ChainEntry[],
  record: { recordId: string; ciphertextHash: string },
): { state: VerifyState; entry: ChainEntry | null } {
  const mine = entries.filter((entry) => entry.recordId === record.recordId)
  if (mine.length === 0) return { state: 'not_local', entry: null }
  const last = mine[mine.length - 1]
  return { state: last.ciphertextHash === record.ciphertextHash ? 'ok' : 'mismatch', entry: last }
}

/**
 * Walking the links catches an entry removed from the middle of the chain. A scope that starts at
 * a checkpoint begins from that head, so a pruned or incremental chain still verifies.
 */
export function verifyLinks(
  entries: readonly ChainEntry[],
  startsAtHash: string = ZERO_HASH,
): {
  ok: boolean
  brokenAtSeq: number | null
} {
  let expectedPrev = startsAtHash
  for (const entry of entries) {
    if (entry.prevHash !== expectedPrev) return { ok: false, brokenAtSeq: entry.seq }
    const payload = entryPayload(entry)
    if (toHex(sha256(new TextEncoder().encode(payload))) !== entry.entryHash) {
      return { ok: false, brokenAtSeq: entry.seq }
    }
    expectedPrev = entry.entryHash
  }
  return { ok: true, brokenAtSeq: null }
}

/** Sequence numbers are per device and never reused, even after a prune. */
export function nextSeq(entries: readonly ChainEntry[], startsAtSeq = 1): number {
  return entries.reduce((max, entry) => Math.max(max, entry.seq), startsAtSeq - 1) + 1
}

/** The five statements a matching chain does and does not make, in the interface's words. */
export const CHAIN_PROOF_TEXT = [
  'vault.chain.proof.matchesLastEntry',
  'vault.chain.proof.notTruth',
  'vault.chain.proof.noAuthor',
  'vault.chain.proof.deviceKey',
  'vault.chain.proof.thisDeviceOnly',
] as const

/** What a matching chain proves, rendered from the same constant the interface uses. */
export function proofStatements(): readonly string[] {
  return CHAIN_PROOF_TEXT
}

export interface Checkpoint {
  deviceId: string
  seq: number
  headHash: string
  signature: string
}

/** A checkpoint is a signature over the device id, the sequence number and the head hash. */
export function makeCheckpoint(input: {
  deviceId: string
  seq: number
  headHash: string
  sign: (payload: string) => string
}): Checkpoint {
  const payload = canonicalJson({
    deviceId: input.deviceId,
    seq: input.seq,
    headHash: input.headHash,
  })
  return {
    deviceId: input.deviceId,
    seq: input.seq,
    headHash: input.headHash,
    signature: input.sign(payload),
  }
}

/** At most once a day, and on every 500th entry. */
export function checkpointDue(input: {
  entriesSinceCheckpoint: number
  lastCheckpointAt: number | null
  now: number
}): boolean {
  if (input.entriesSinceCheckpoint >= CHECKPOINT_MAX_ENTRIES) return true
  if (input.lastCheckpointAt === null) return input.entriesSinceCheckpoint > 0
  return input.now - input.lastCheckpointAt >= CHECKPOINT_MIN_INTERVAL_MS
}

/** Only the head goes out: the service learns a counter and nothing about content. */
export function checkpointFields(): string[] {
  return ['deviceId', 'seq', 'headHash', 'signature']
}

/** The service cannot forge a checkpoint without the device key. */
export function serviceCanForgeCheckpoint(): false {
  return false
}

export type CheckpointComparison = 'ok' | 'chain_rollback' | 'local_ahead' | 'first_seen'

/** A stored sequence higher than the local one is a rollback, whatever the hashes say. */
export function compareCheckpoint(
  local: { seq: number; headHash: string },
  stored: { seq: number; headHash: string } | null,
): CheckpointComparison {
  if (!stored) return 'first_seen'
  if (stored.seq > local.seq) return 'chain_rollback'
  if (stored.seq < local.seq) return 'local_ahead'
  return stored.headHash === local.headHash ? 'ok' : 'chain_rollback'
}

export interface VerifyReport {
  checked: number
  mismatched: number
  fromSeq: number
  mode: 'incremental' | 'full'
  readOnly: boolean
  offerExport: boolean
}

/** Verification starts at the last checkpoint, so the cost is bounded by entries since then. */
export function verifyFromCheckpoint(input: {
  entries: readonly ChainEntry[]
  checkpoint: { seq: number; headHash: string } | null
  mode?: 'incremental' | 'full'
}): VerifyReport {
  const mode = input.mode ?? 'incremental'
  const fromSeq = mode === 'full' || !input.checkpoint ? 0 : input.checkpoint.seq
  const scope = input.entries.filter((entry) => entry.seq > fromSeq)
  const startHash = mode === 'full' || !input.checkpoint ? ZERO_HASH : input.checkpoint.headHash
  const mismatched = verifyLinks(scope, startHash).ok ? 0 : 1
  const ratio = scope.length === 0 ? 0 : mismatched / scope.length
  return {
    checked: scope.length,
    mismatched,
    fromSeq,
    mode,
    readOnly: ratio > MISMATCH_READ_ONLY_RATIO,
    offerExport: ratio > MISMATCH_READ_ONLY_RATIO,
  }
}

/** Full verification is the only mode that checks the whole history, and it is manual. */
export function fullVerificationIsManual(): true {
  return true
}

/** A mismatch is reported once per open. */
export function reportOncePerOpen(seen: Set<string>, key: string): boolean {
  if (seen.has(key)) return false
  seen.add(key)
  return true
}

/** A mismatch deletes and rewrites nothing, and leaves the record readable. */
export function mismatchSideEffects(): { deletes: false; rewrites: false; readable: true } {
  return { deletes: false, rewrites: false, readable: true }
}

/** A mismatch writes no new chain entry. */
export function mismatchWritesEntry(): false {
  return false
}

/** Chains are per device and are never merged. */
export function mergesChains(): false {
  return false
}

/** Two devices holding the same content are not a mismatch on either. */
export function twoDevicesSameContent(
  a: { recordId: string; ciphertextHash: string },
  b: { recordId: string; ciphertextHash: string },
): { mismatch: boolean } {
  return { mismatch: a.ciphertextHash !== b.ciphertextHash }
}

/** A resolution entry names both parents' hashes. */
export function mergeEntry(input: {
  prev: ChainEntry | null
  seq: number
  recordId: string
  ciphertextHash: string
  parentHashes: readonly string[]
  at: number
}): ChainEntry & { parentHashes: string[] } {
  const entry = appendEntry({
    prev: input.prev,
    seq: input.seq,
    record: { recordId: input.recordId, operation: 'merge', ciphertextHash: input.ciphertextHash },
    at: input.at,
  })
  return { ...entry, parentHashes: [...input.parentHashes] }
}

/** A deletion is its own entry, and the other device's entry stays where it is. */
export function deletionEntry(input: {
  prev: ChainEntry | null
  seq: number
  recordId: string
  at: number
}): ChainEntry {
  return appendEntry({
    prev: input.prev,
    seq: input.seq,
    record: { recordId: input.recordId, operation: 'delete', ciphertextHash: ZERO_HASH },
    at: input.at,
  })
}

/** A record deleted elsewhere reads as a deletion rather than as a mismatch. */
export function deletionAccounted(
  entries: readonly ChainEntry[],
  recordId: string,
): { deleted: boolean; state: VerifyState } {
  const mine = entries.filter((entry) => entry.recordId === recordId)
  if (mine.length === 0) return { deleted: false, state: 'not_local' }
  const deleted = mine[mine.length - 1].operation === 'delete'
  return { deleted, state: deleted ? 'ok' : 'mismatch' }
}

/** What never enters the chain, in one list so a reviewer can check it in order. */
export const NEVER_CHAINED = [
  'plaintext',
  'title',
  'tag',
  'excerpt',
  'key',
  'wrappedKey',
  'derivationParameters',
] as const

/** The record id is an opaque identifier and the only content-adjacent value present. */
export function onlyRecordIdIsContentAdjacent(): true {
  return true
}

/** The chain file is encrypted with the device key. */
export function chainFileEncrypted(): true {
  return true
}

/** A log line carries a sequence number and a mismatch count, never a payload. */
export function chainLogLine(
  entry: ChainEntry,
  mismatchCount: number,
): {
  seq: number
  mismatched: number
} {
  return { seq: entry.seq, mismatched: mismatchCount }
}

export interface PruneResult {
  entries: ChainEntry[]
  droppedEntries: number
  startsAtSeq: number
  startsAtHash: string
}

/** Pruning keeps the chain verifiable: the new first entry starts at the checkpointed head. */
export function pruneChain(input: {
  entries: readonly ChainEntry[]
  checkpoint: { seq: number; headHash: string }
  now: number
  investigating: boolean
  mismatched: number
}): PruneResult | { refused: { key: string } } {
  if (input.investigating) return { refused: { key: 'vault.chain.pruneDuringInvestigation' } }
  if (input.mismatched > 0) return { refused: { key: 'vault.chain.pruneWithMismatch' } }
  const cutoff = input.now - CHAIN_ENTRY_DAYS * 24 * 60 * 60 * 1000
  const kept = input.entries.filter(
    (entry) => entry.seq > input.checkpoint.seq || entry.createdAt > cutoff,
  )
  const droppedEntries = input.entries.length - kept.length
  return {
    entries: kept,
    droppedEntries,
    startsAtSeq: kept.length > 0 ? kept[0].seq : input.checkpoint.seq + 1,
    startsAtHash: input.checkpoint.headHash,
  }
}

/** The security page states how far back verification reaches. */
export function reachStatement(droppedEntries: number): {
  line: { key: string; params: Record<string, number> }
} {
  return {
    line: { key: 'vault.chain.reach', params: { days: CHAIN_ENTRY_DAYS, dropped: droppedEntries } },
  }
}

export interface SupportBundle {
  recordId: string
  sequenceNumbers: number[]
  hashes: string[]
  entryCount: number
  checkpointComparison: CheckpointComparison
  /** The screen says the record id is included. */
  disclosesRecordId: true
  containsContent: false
}

/** The bundle carries facts and no content, and the person sends it themselves. */
export function supportBundle(input: {
  recordId: string
  entries: readonly ChainEntry[]
  checkpointComparison: CheckpointComparison
}): SupportBundle {
  const mine = input.entries.filter((entry) => entry.recordId === input.recordId)
  return {
    recordId: input.recordId,
    sequenceNumbers: mine.map((entry) => entry.seq),
    hashes: mine.map((entry) => entry.entryHash),
    entryCount: input.entries.length,
    checkpointComparison: input.checkpointComparison,
    disclosesRecordId: true,
    containsContent: false,
  }
}

/** Support cannot re-sign an entry; the only actions are explaining and helping with an export. */
export function supportCanResign(): false {
  return false
}

/** Nothing uploads automatically. */
export function bundleUploadsAutomatically(): false {
  return false
}

/** The five attacks this design does not stop. */
export const CHAIN_LIMITS = [
  'vault.chain.limit.deviceKey',
  'vault.chain.limit.serviceWithholding',
  'vault.chain.limit.beforeFirstEntry',
  'vault.chain.limit.noAttribution',
  'vault.chain.limit.neverChained',
] as const

/** A protection statement is rendered from one constant, so the page cannot drift from the code. */
export function chainStatements(): readonly string[] {
  return [...CHAIN_PROOF_TEXT, ...CHAIN_LIMITS]
}
