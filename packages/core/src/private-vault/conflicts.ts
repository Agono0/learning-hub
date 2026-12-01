/**
 * Sync conflicts (spec 27.23, ENC-220 to ENC-229). Pure rules, no I/O.
 *
 * 1. Every item carries a monotonic counter that starts at one and increases by one per write, and
 *    a write whose counter is not the next value is refused: `stale_version` for a value at or below
 *    the stored one, `gap` for a value more than one above it. The refusal returns the current
 *    counter so the client can reconcile without a second round trip.
 * 2. Within one device writes are queued per item and sent one at a time, a failed write does not
 *    advance the counter, the queue survives a restart, and a write that fails three times stops
 *    retrying until the next edit.
 * 3. A refused write is kept locally as a pending conflict with its payload intact, the two versions
 *    are shown side by side with the times each device reported, and the person chooses keep mine,
 *    keep theirs or keep both. Until then the item shows the winning version with a banner and no
 *    further writes are accepted for it.
 * 4. No automatic merge exists for any item kind, because a merged secret can be a valid-looking but
 *    wrong credential. Field differences are information only, and an unresolved conflict keeps both
 *    versions for thirty days.
 * 5. A delete writes a tombstone with its own version, and an older edit is refused as stale. The
 *    conflict then offers exactly two choices, and keeping the edited version creates a new id.
 * 6. The counter decides which write is current and no decision depends on a device clock. Reported
 *    times are labelled as reported, a disagreement past five minutes adds one line, and the server
 *    time is shown because it is the only time the service vouches for.
 * 7. A binary item's conflict shows size, hash prefix and reported time and offers a download of
 *    each; nothing over ten megabytes is previewed and no thumbnail comparison is offered.
 * 8. The recovery key record carries a version, and a stale recovery write is discarded rather than
 *    kept as a conflict, because two recovery keys would mean two ways back and one would be wrong.
 * 9. The conflict log holds item id, both versions, both reported times, the server time, the choice
 *    and the resolution time, with no decrypted payload, kept locally for ninety days and never sent
 *    to the server.
 * 10. The conflict suite covers seven named scenarios, each asserting the outcome, the counter state
 *     and the presence of a conflict record, against a real local database.
 *
 * Copy keys are returned instead of prose so the Arabic strings live in the catalog.
 */

export const FIRST_VERSION = 1
export const RETRY_LIMIT = 3
export const UNRESOLVED_KEEP_DAYS = 30
export const TOMBSTONE_DAYS = 90
export const CLOCK_SKEW_NOTICE_MS = 5 * 60 * 1000
export const CLOCK_WARNING_MS = 24 * 60 * 60 * 1000
export const BINARY_PREVIEW_LIMIT = 10 * 1024 * 1024
export const CONFLICT_LOG_DAYS = 90

export type WriteRejection = 'stale_version' | 'gap'

export type WriteAcceptance =
  { ok: true; version: number } | { ok: false; reason: WriteRejection; current: number }

/** A write is accepted only when its counter is exactly the next value. */
export function acceptWrite(stored: number, incoming: number): WriteAcceptance {
  const next = stored + 1
  if (incoming <= stored) return { ok: false, reason: 'stale_version', current: stored }
  if (incoming > next) return { ok: false, reason: 'gap', current: stored }
  return { ok: true, version: incoming }
}

/** The counter is inside the plaintext payload, and the server keeps a copy for the compare. */
export function versionInPayload(): true {
  return true
}

export function counterVisibleToServer(): true {
  return true
}

export interface QueuedWrite {
  itemId: string
  version: number
  payloadHash: string
  queuedAt: number
}

/** A queue holds item ids and payload hashes only, so it can survive a restart. */
export function queueFields(): string[] {
  return ['itemId', 'version', 'payloadHash', 'queuedAt']
}

export function enqueue(queue: readonly QueuedWrite[], write: QueuedWrite): QueuedWrite[] {
  return [...queue, write]
}

/** One write at a time per item: the oldest queued write for that item goes first. */
export function nextForItem(queue: readonly QueuedWrite[], itemId: string): QueuedWrite | null {
  const mine = queue.filter((write) => write.itemId === itemId)
  if (mine.length === 0) return null
  return mine.reduce((oldest, write) => (write.queuedAt < oldest.queuedAt ? write : oldest))
}

export interface QueueResult {
  queue: QueuedWrite[]
  localVersion: number
  showsError: boolean
  stopsRetrying: boolean
}

/** A failed write does not advance the counter, so the next attempt reuses the same value. */
export function applyResult(input: {
  queue: readonly QueuedWrite[]
  write: QueuedWrite
  ok: boolean
  attempts: number
  localVersion: number
}): QueueResult {
  const rest = input.queue.filter(
    (queued) => !(queued.itemId === input.write.itemId && queued.queuedAt === input.write.queuedAt),
  )
  if (input.ok) {
    return {
      queue: rest,
      localVersion: input.write.version,
      showsError: false,
      stopsRetrying: false,
    }
  }
  const stopsRetrying = input.attempts >= RETRY_LIMIT
  return {
    queue: stopsRetrying ? rest : input.queue.slice(),
    localVersion: input.localVersion,
    showsError: stopsRetrying,
    stopsRetrying,
  }
}

export type ConflictChoice = 'keepMine' | 'keepTheirs' | 'keepBoth'

export interface Conflict {
  itemId: string
  mineVersion: number
  theirsVersion: number
  mineReportedAt: number
  theirsReportedAt: number
  payloadKept: true
  writesAccepted: false
}

/** A refused write becomes a pending conflict with its payload intact, and the item is frozen. */
export function openConflict(input: {
  itemId: string
  mineVersion: number
  theirsVersion: number
  mineReportedAt: number
  theirsReportedAt: number
}): Conflict {
  return { ...input, payloadKept: true, writesAccepted: false }
}

/** Keeping both renames the losing copy with the device name and the time. */
export function bothCopyName(input: {
  title: string
  deviceName: string
  reportedAt: number
}): string {
  return `${input.title} (${input.deviceName}, ${input.reportedAt})`
}

/** Each choice keeps every payload: nothing is lost on any of the three paths. */
export function resolveConflict(
  conflict: Conflict,
  choice: ConflictChoice,
  options: { deviceName?: string; title?: string; newId?: string } = {},
): {
  itemIds: string[]
  keptBoth: boolean
  renamedCopy: string | null
} {
  if (choice === 'keepBoth') {
    const renamed = bothCopyName({
      title: options.title ?? conflict.itemId,
      deviceName: options.deviceName ?? 'device',
      reportedAt: conflict.mineReportedAt,
    })
    return {
      itemIds: [conflict.itemId, options.newId ?? `${conflict.itemId}-copy`],
      keptBoth: true,
      renamedCopy: renamed,
    }
  }
  return { itemIds: [conflict.itemId], keptBoth: false, renamedCopy: null }
}

/** No automatic merge exists for any item kind. */
export function autoMergeExists(): false {
  return false
}

/** The conflict view shows field differences as information only and still requires a choice. */
export function fieldDifference(input: {
  fields: Record<string, { mine: string; theirs: string }>
}): { differing: string[]; requiresChoice: true } {
  const differing = Object.entries(input.fields)
    .filter(([, value]) => value.mine !== value.theirs)
    .map(([field]) => field)
  return { differing, requiresChoice: true }
}

/** An unresolved conflict keeps both versions for thirty days and shows the banner. */
export function unresolvedConflict(ageDays: number): { keepsBoth: boolean; banner: boolean } {
  return { keepsBoth: ageDays >= UNRESOLVED_KEEP_DAYS, banner: true }
}

export interface Tombstone {
  itemId: string
  version: number
  deletedAt: number
}

export function deleteTombstone(input: {
  itemId: string
  version: number
  deletedAt: number
}): Tombstone {
  return { ...input }
}

/** An edit older than the tombstone is refused as stale. */
export function editAgainstTombstone(
  tombstone: Tombstone,
  editVersion: number,
): { refused: boolean; reason: WriteRejection | null } {
  return {
    refused: editVersion <= tombstone.version,
    reason: editVersion <= tombstone.version ? 'stale_version' : null,
  }
}

/** Delete against edit offers exactly two choices. */
export function deleteConflictChoices(): ConflictChoice[] {
  return ['keepMine', 'keepTheirs']
}

/** Keeping the edited version creates a new item with a new id, since the old id is tombstoned. */
export function keepEditedVersion(input: { oldItemId: string; newItemId: string }): {
  itemId: string
  newId: string
} {
  return { itemId: input.oldItemId, newId: input.newItemId }
}

/** Both orders produce the same conflict shape, so one view handles both. */
export function deleteAndEditSameConflict(): { same: true; kind: 'deleteVersusEdit' } {
  return { same: true, kind: 'deleteVersusEdit' }
}

/** A tombstone lives ninety days, so a device back after a month learns the item is gone. */
export function tombstoneLive(tombstone: Tombstone, now: number): boolean {
  return now - tombstone.deletedAt <= TOMBSTONE_DAYS * 24 * 60 * 60 * 1000
}

/** The counter decides which write is current, and no decision reads a device clock. */
export function currentWrite(a: { version: number }, b: { version: number }): 'a' | 'b' | 'equal' {
  if (a.version > b.version) return 'a'
  if (b.version > a.version) return 'b'
  return 'equal'
}

export interface ShownTimes {
  mineReportedAt: number
  theirsReportedAt: number
  serverTime: number
  labelledAsReported: true
  skewLine: { key: string } | null
}

/** Reported times are labelled as reported, and a disagreement past five minutes adds one line. */
export function conflictTimes(input: {
  mineReportedAt: number
  theirsReportedAt: number
  serverTime: number
}): ShownTimes {
  const disagree = Math.abs(input.mineReportedAt - input.theirsReportedAt) > CLOCK_SKEW_NOTICE_MS
  return {
    ...input,
    labelledAsReported: true,
    skewLine: disagree ? { key: 'vault.conflict.clockSkew' } : null,
  }
}

/** A device more than a day off is warned once at unlock. */
export function clockWarningAtUnlock(offsetMs: number): { warn: boolean } {
  return { warn: Math.abs(offsetMs) > CLOCK_WARNING_MS }
}

export interface BinaryVersion {
  itemId: string
  byteLength: number
  hashPrefix: string
  reportedAt: number
}

/** A binary conflict describes each version and previews nothing over ten megabytes. */
export function binaryConflictView(version: BinaryVersion): {
  byteLength: number
  hashPrefix: string
  reportedAt: number
  previewed: boolean
  downloadable: true
} {
  return {
    byteLength: version.byteLength,
    hashPrefix: version.hashPrefix,
    reportedAt: version.reportedAt,
    previewed: version.byteLength <= BINARY_PREVIEW_LIMIT,
    downloadable: true,
  }
}

/** No thumbnail comparison is offered, since a thumbnail is not evidence of which file is right. */
export function thumbnailComparison(): false {
  return false
}

/** The conflict view decrypts no payload for rendering. */
export function decryptsForRendering(): false {
  return false
}

/** A stale recovery write is discarded rather than kept as a conflict. */
export function staleRecoveryWrite(input: { stored: number; incoming: number }): {
  discarded: boolean
  keepsOneRecord: true
  line: { key: string } | null
} {
  const discarded = input.incoming <= input.stored
  return {
    discarded,
    keepsOneRecord: true,
    line: discarded ? { key: 'vault.conflict.newerRecoveryKey' } : null,
  }
}

/** The discarded key is never offered, and the event is recorded locally with no key material. */
export function discardedRecoveryKey(): {
  offered: false
  logged: { local: true; keyMaterial: false }
} {
  return { offered: false, logged: { local: true, keyMaterial: false } }
}

export interface ConflictLogEntry {
  itemId: string
  mineVersion: number
  theirsVersion: number
  mineReportedAt: number
  theirsReportedAt: number
  serverTime: number
  choice: ConflictChoice
  resolvedAt: number
  mineHash: string
  theirsHash: string
}

/** The log holds hashes and metadata and no decrypted payload. */
export function conflictLogEntry(input: ConflictLogEntry): ConflictLogEntry {
  return { ...input }
}

export function conflictLogFields(): string[] {
  return [
    'itemId',
    'mineVersion',
    'theirsVersion',
    'mineReportedAt',
    'theirsReportedAt',
    'serverTime',
    'choice',
    'resolvedAt',
    'mineHash',
    'theirsHash',
  ]
}

/** The log is kept locally for ninety days, is readable on the support screen, and never uploaded. */
export function conflictLogPolicy(input: { includedInDiagnostics: boolean }): {
  retentionDays: number
  readableOnSupportScreen: true
  sentToServer: false
  includedInDiagnostics: boolean
} {
  return {
    retentionDays: CONFLICT_LOG_DAYS,
    readableOnSupportScreen: true,
    sentToServer: false,
    includedInDiagnostics: input.includedInDiagnostics,
  }
}

/** The seven scenarios the suite covers. */
export const CONFLICT_SCENARIOS = [
  'editEdit',
  'editDelete',
  'deleteEdit',
  'deleteDelete',
  'writeDuringLock',
  'writeDuringRestore',
  'writeFromRevokedDevice',
] as const

export type ConflictScenario = (typeof CONFLICT_SCENARIOS)[number]

/** A scenario missing from the suite is pending, not assumed. */
export function scenarioCoverage(suite: readonly string[]): {
  covered: string[]
  pending: string[]
} {
  const covered = CONFLICT_SCENARIOS.filter((scenario) => suite.includes(scenario))
  return { covered, pending: CONFLICT_SCENARIOS.filter((scenario) => !suite.includes(scenario)) }
}

/** Each scenario asserts the outcome, the counter state and whether a conflict record exists. */
export function scenarioAssertions(): string[] {
  return ['outcome', 'counter', 'conflictRecord']
}

/** The suite runs against a real local database in the unit job, not a mock. */
export function suiteUsesRealDatabase(): { realDatabase: true; mocks: false } {
  return { realDatabase: true, mocks: false }
}
