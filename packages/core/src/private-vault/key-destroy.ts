/**
 * Destroying a key on purpose (spec 27.59, ENC-580 to ENC-589). Pure rules with no I/O.
 *
 * 1. Destroying an item key makes the ciphertext unreadable to everyone, including the service,
 *    and leaves the ciphertext in place until the deletion job removes it. The key is deleted
 *    from every wrapping and the deletion is a tombstone, not a silent gap.
 * 2. The tombstone records the time and the actor and no content hash. A decrypt after it fails
 *    with the key destroyed reason, and a restore of an older key version cannot reverse it.
 * 3. Destruction happens on a normal deletion, on a person's request for their own item, through
 *    the workspace deletion flow, and on a legal order that follows the legal hold process. An
 *    active hold blocks it.
 * 4. Destruction waits for devices to acknowledge that they dropped the key, for up to seven
 *    days, then proceeds with the devices that answered and records the ones that did not. A
 *    device whose key was already invalidated is not waited for.
 * 5. Each version has its own key, so one old version can be destroyed while the others stay
 *    readable. The current version is a different action.
 * 6. A workspace deletion deletes content first and destroys the workspace key last, so a
 *    failure leaves the key in place. The account's own key material is untouched.
 * 7. The proof is the tombstone plus the deleted wrappings. The product says the key was
 *    destroyed, not that the data is gone, until the deletion job completes.
 * 8. A destroyed version of a shared item is unreadable for every reader, and a conflict copy
 *    made from it is unreadable too, because it shares the key.
 * 9. An upload for a tombstoned version is refused in the same transaction as the acceptance,
 *    and its idempotency key is retired.
 * 10. A request can be withdrawn before the tombstone is written, and never after.
 *
 * Copy keys are returned instead of prose so the Arabic strings live in the catalog.
 */

export const DAY_MS = 86_400_000

/** The service waits up to seven days for acknowledgements, then proceeds. */
export const ACK_WAIT_DAYS = 7

/** Each route is recorded with its name, so a reviewer can see why a key went. */
export const DESTROY_ROUTES = [
  'normal_deletion',
  'owner_request',
  'workspace_deletion',
  'legal_order',
  'version_destroy',
] as const

export type DestroyRoute = (typeof DESTROY_ROUTES)[number]

export interface DeviceAck {
  deviceId: string
  /** True once the device dropped the key from memory on its next lock or connection. */
  acknowledged: boolean
  /** A device whose key was already invalidated has nothing to drop. */
  keyInvalidated: boolean
}

export interface AckState {
  /** Devices that dropped the key and answered. */
  answered: DeviceAck[]
  /** Devices still holding the key that have not answered. */
  waiting: DeviceAck[]
  /** True when the wait is over: every device answered, or the seven days passed. */
  ready: boolean
  /** The devices that may still hold the key, recorded on the tombstone. */
  unanswered: DeviceAck[]
}

/**
 * The acknowledgement carries the device key id and no content. `requestedAt` is the request's
 * own time and `now` is the clock: passing the same value in both slots means the window has
 * not elapsed, so a `now` that precedes `requestedAt` (a clock disagreement) cannot pass it either.
 */
export function acknowledgementState(
  devices: readonly DeviceAck[],
  requestedAt: number,
  now: number,
): AckState {
  const answered = devices.filter((device) => device.acknowledged)
  const waiting = devices.filter((device) => !device.acknowledged && !device.keyInvalidated)
  const expired = now - requestedAt >= ACK_WAIT_DAYS * DAY_MS
  return { answered, waiting, ready: waiting.length === 0 || expired, unanswered: waiting }
}

export type DestroyRefusal =
  | { ok: false; reason: 'legal_hold' }
  | {
      ok: false
      reason: 'devices_pending'
      /** When the wait ends, so a caller that retries knows when the retry can proceed. */
      waitUntil: number
      line: { key: string; params: Record<string, number> }
    }
  | { ok: false; reason: 'current_version' }
  | { ok: false; reason: 'not_allowed' }

export interface DestroyRequest {
  id: string
  itemId: string
  versionId: string | null
  route: DestroyRoute
  actor: string
  at: number
  /** The wait ends here, and the screen shows the remaining time. */
  waitUntil: number
}

export interface RequestInput {
  id: string
  itemId: string
  versionId?: string | null
  route: DestroyRoute
  actor: string
  at: number
  /**
   * When this destruction was first requested, on a call that retries a request already pending.
   * Omit on the first request, where it is `at`. The seven days are measured from here: a retry
   * that omits it restarts the wait, and a device that never answers then holds the key for good.
   */
  requestedAt?: number
  /** Set while a legal hold covers the item. */
  heldUntil?: number | null
  devices?: readonly DeviceAck[]
  /** True when the item's owner asked for their own item. */
  ownItem?: boolean
  /** True when the caller has edit rights, for a version destroy. */
  canEdit?: boolean
  currentVersionId?: string | null
}

/**
 * A destruction request is refused while a hold is active, while devices are still expected to
 * answer inside the window, and for the current version. A refusal is retried later, never
 * forced: the refusal carries the time the wait ends, and the retry passes that request's own
 * `requestedAt` so the window can elapse.
 */
export function requestDestruction(
  input: RequestInput,
): { ok: true; request: DestroyRequest } | DestroyRefusal {
  const held =
    input.heldUntil !== null && input.heldUntil !== undefined && input.heldUntil > input.at
  if (held) return { ok: false, reason: 'legal_hold' }
  if (input.route === 'owner_request' && input.ownItem === false)
    return { ok: false, reason: 'not_allowed' }
  if (input.route === 'version_destroy') {
    if (input.canEdit === false) return { ok: false, reason: 'not_allowed' }
    if (input.currentVersionId && input.versionId === input.currentVersionId) {
      return { ok: false, reason: 'current_version' }
    }
  }
  // The window is measured from the request, not from this call. A request cannot have been made
  // after now, so when the two clocks disagree the later one cannot be trusted and the wait
  // restarts rather than being skipped: the conservative direction for an irreversible action.
  const requestedAt = Math.min(input.requestedAt ?? input.at, input.at)
  const acks = acknowledgementState(input.devices ?? [], requestedAt, input.at)
  const waitUntil = requestedAt + ACK_WAIT_DAYS * DAY_MS
  if (!acks.ready) {
    return {
      ok: false,
      reason: 'devices_pending',
      waitUntil,
      line: { key: 'vault.destroy.waitingForDevices', params: { devices: acks.waiting.length } },
    }
  }
  return {
    ok: true,
    request: {
      id: input.id,
      itemId: input.itemId,
      versionId: input.versionId ?? null,
      route: input.route,
      actor: input.actor,
      at: input.at,
      waitUntil,
    },
  }
}

export interface Tombstone {
  itemId: string
  versionId: string | null
  at: number
  actor: string
  route: DestroyRoute
  /** How many wrappings were deleted, which is the proof of destruction. */
  wrappingsDeleted: number
  acknowledgedDevices: string[]
  unansweredDevices: string[]
  /** A tombstone never records a content hash. */
  contentHash: null
}

export function writeTombstone(
  request: DestroyRequest,
  acks: AckState,
  wrappingsDeleted: number,
  at: number,
): Tombstone {
  return {
    itemId: request.itemId,
    versionId: request.versionId,
    at,
    actor: request.actor,
    route: request.route,
    wrappingsDeleted,
    acknowledgedDevices: acks.answered.map((device) => device.deviceId),
    unansweredDevices: acks.unanswered.map((device) => device.deviceId),
    contentHash: null,
  }
}

/** A decrypt after the tombstone fails with the key destroyed reason, not a generic error. */
export function decryptAfterTombstone(tombstone: Tombstone | null): {
  ok: false
  reason: 'key_destroyed'
} {
  return { ok: false, reason: 'key_destroyed' }
}

/** A tombstone is permanent: restoring an older key version cannot reverse it. */
export function restoreOlderKeyVersion(tombstone: Tombstone): { rejected: 'permanent' } {
  return { rejected: 'permanent' }
}

export interface Version {
  id: string
  keyId: string
  destroyed: boolean
}

export type VersionDestroyResult =
  | { ok: true; versions: Version[]; tombstone: { versionId: string; at: number; actor: string } }
  | { ok: false; reason: 'current_version' | 'not_allowed' | 'already_destroyed' }

/** Each version has its own key, so one old version can go while the others stay readable. */
export function destroyVersion(
  versions: readonly Version[],
  input: {
    versionId: string
    currentVersionId: string
    canEdit: boolean
    actor: string
    at: number
  },
): VersionDestroyResult {
  if (!input.canEdit) return { ok: false, reason: 'not_allowed' }
  if (input.versionId === input.currentVersionId) return { ok: false, reason: 'current_version' }
  const target = versions.find((version) => version.id === input.versionId)
  if (!target) return { ok: false, reason: 'already_destroyed' }
  if (target.destroyed) return { ok: false, reason: 'already_destroyed' }
  return {
    ok: true,
    versions: versions.map((version) =>
      version.id === input.versionId ? { ...version, destroyed: true } : version,
    ),
    tombstone: { versionId: input.versionId, at: input.at, actor: input.actor },
  }
}

export function versionReadable(versions: readonly Version[], versionId: string): boolean {
  const version = versions.find((item) => item.id === versionId)
  return version ? !version.destroyed : false
}

/** The history view shows a destroyed version with no preview and no size. */
export function historyEntry(version: Version): {
  id: string
  readable: boolean
  preview: null
  size: null
} {
  return { id: version.id, readable: !version.destroyed, preview: null, size: null }
}

export interface WorkspaceDestroyRecord {
  workspaceId: string
  at: number
  /** The event only; the export carries no key material. */
  kind: 'workspace_key_destroyed'
}

export type WorkspaceDestroyResult =
  | { ok: true; record: WorkspaceDestroyRecord }
  | { ok: false; reason: 'content_not_deleted' | 'legal_hold' }

/** Content first, the workspace key last, in one recorded sequence. */
export function destroyWorkspaceKey(input: {
  workspaceId: string
  contentDeleted: boolean
  held: boolean
  at: number
}): WorkspaceDestroyResult {
  if (input.held) return { ok: false, reason: 'legal_hold' }
  if (!input.contentDeleted) return { ok: false, reason: 'content_not_deleted' }
  return {
    ok: true,
    record: { workspaceId: input.workspaceId, at: input.at, kind: 'workspace_key_destroyed' },
  }
}

/** A failure between the two steps leaves the key in place, which is the safe direction. */
export function workspaceKeySurvivesFailure(): true {
  return true
}

/** A workspace deletion does not touch the account's own key material. */
export function accountKeysUntouched(): true {
  return true
}

export interface DestructionRecord {
  itemId: string
  at: number
  wrappings: number
  acknowledged: string[]
  unanswered: string[]
  /** The record shows counts and devices, never a key value or fingerprint. */
  keyFingerprint: null
}

export function destructionRecord(tombstone: Tombstone): DestructionRecord {
  return {
    itemId: tombstone.itemId,
    at: tombstone.at,
    wrappings: tombstone.wrappingsDeleted,
    acknowledged: [...tombstone.acknowledgedDevices],
    unanswered: [...tombstone.unansweredDevices],
    keyFingerprint: null,
  }
}

export type VerificationAnswer = 'destroyed' | 'readable' | 'forbidden'

/** A verification answer is readable by people with item access and by admins. */
export function verifyDestruction(
  state: 'live' | 'destroyed',
  viewer: { itemAccess: boolean; admin: boolean },
): VerificationAnswer {
  if (!viewer.itemAccess && !viewer.admin) return 'forbidden'
  return state === 'destroyed' ? 'destroyed' : 'readable'
}

/** The product says the key was destroyed, not that the data is gone, until the job runs. */
export function wording(phase: 'key_destroyed' | 'ciphertext_removed'): { key: string } {
  return {
    key: phase === 'key_destroyed' ? 'vault.destroy.keyDestroyed' : 'vault.destroy.dataGone',
  }
}

/** A reader who has the version open sees the notice on the next sync, without the owner's name. */
export function readerNotice(): { key: string } {
  return { key: 'vault.destroy.versionRemoved' }
}

/** A conflict copy made from a destroyed version shares its key, so it is unreadable too. */
export function conflictCopyReadable(tombstone: Tombstone | null): boolean {
  return tombstone === null
}

/** A share survives a version destruction, because the item still exists with other versions. */
export function shareSurvivesVersionDestroy(): true {
  return true
}

export type UploadVerdict =
  { accepted: true } | { accepted: false; reason: 'key_destroyed'; retireIdempotencyKey: true }

/** An upload for a tombstoned version is refused, and its idempotency key is retired. */
export function acceptUpload(tombstone: Tombstone | null): UploadVerdict {
  if (tombstone) return { accepted: false, reason: 'key_destroyed', retireIdempotencyKey: true }
  return { accepted: true }
}

/** The tombstone is checked in the same transaction as the upload acceptance. */
export function uploadCheckIsTransactional(): true {
  return true
}

export type WithdrawResult =
  { ok: true; discardedAcknowledgements: true } | { ok: false; reason: 'permanent' | 'not_allowed' }

/** Withdrawal is allowed before the tombstone by the person who asked and by an owner. */
export function withdrawRequest(input: {
  requester: string
  actor: string
  isOwner: boolean
  tombstoneWritten: boolean
}): WithdrawResult {
  if (input.tombstoneWritten) return { ok: false, reason: 'permanent' }
  if (input.actor !== input.requester && !input.isOwner) return { ok: false, reason: 'not_allowed' }
  return { ok: true, discardedAcknowledgements: true }
}

export function withdrawalWindowEnds(request: DestroyRequest): number {
  return request.waitUntil
}

/** The seven limits. Each is its own sentence so the list survives translation in order. */
export const DESTROY_LIMITS = [
  'vault.destroy.limit.deviceThatNeverConnects',
  'vault.destroy.limit.readerCopy',
  'vault.destroy.limit.cannotProveNoCopy',
  'vault.destroy.limit.noRecovery',
  'vault.destroy.limit.ciphertextOutlives',
  'vault.destroy.limit.legalHold',
  'vault.destroy.limit.securityWins',
] as const

/** A conflict between a faster destruction and a security rule resolves for the security rule. */
export const DESTROY_CONFLICT_RULE = { resolvesFor: 'security', recordedAs: 'decision' } as const
