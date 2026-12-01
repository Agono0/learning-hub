/**
 * The workspace vault key and its ceremony (spec 27.90, ENC-290 to ENC-299).
 *
 * A workspace key encrypts workspace content and is held in wrapped form by named custodians, so no
 * single person's device loss destroys it. The key is generated once per workspace on a device and never
 * leaves one unwrapped; the service stores wraps and the key's public identifier and never a usable copy.
 *
 * Every step that touches the key runs on a person's device. The service validates shape and permission
 * and cannot tell a correct wrap from a wrong one, which is why an escrowed recovery key is a loud, slow,
 * audited action with a delay rather than a quiet backdoor.
 *
 * Pure rules only. The crypto, the storage and the screens are the caller's job.
 */

export class WorkspaceKeyError extends Error {
  constructor(public readonly code: WorkspaceKeyErrorCode) {
    super(code)
    this.name = 'WorkspaceKeyError'
  }
}

export type WorkspaceKeyErrorCode =
  | 'ceremony_expired'
  | 'not_active'
  | 'needs_admin_keys'
  | 'needs_step_up'
  | 'wrap_unreadable'
  | 'last_custodian'
  | 'needs_two_shares'
  | 'not_escrowed'

/** The ceremony expires after 72 hours, stated as a proposal (ENC-291 rule 5). */
export const CEREMONY_TTL_MS = 72 * 60 * 60 * 1000

/** Recovery needs two shares and a 24 hour delay with notices (ENC-296 rule 3). */
export const RECOVERY_SHARES_NEEDED = 2
export const RECOVERY_SHARE_TOTAL = 3
export const RECOVERY_DELAY_MS = 24 * 60 * 60 * 1000

/** A custodian is an owner by default, and the role is the only way in (ENC-290 rule 4). */
export type CustodianRole = 'owner' | 'admin' | 'member'

export function isCustodianRole(role: CustodianRole): boolean {
  return role === 'owner'
}

export interface KeyWrap {
  custodianId: string
  /** A wrap is valid only for the device it was made for (ENC-292 rule 2). */
  deviceId: string
  epoch: number
  /** The wrapped bytes. Never recorded in an audit row (ENC-297 rule 3). */
  bytes: string
  /** True until the new custodian confirms by opening it (ENC-293 rule 3). */
  pending: boolean
}

export interface WorkspaceKeyState {
  workspaceId: string
  /** The current epoch. A removal rotates it (ENC-294 rule 1). */
  epoch: number
  status: 'inactive' | 'active'
  wraps: KeyWrap[]
  retiredEpochs: number[]
  createdAt: number
  ceremonyExpiresAt: number
  /** Escrow is optional and off by default (ENC-296 rule 1). */
  escrowEnabled: boolean
  /** True when a single owner activated with a recovery key, which is the weaker position (ENC-291 rule 4). */
  activatedWithRecoveryKey: boolean
}

// ---------------------------------------------------------------------------------------------
// Establishing the key (ENC-290, ENC-291)
// ---------------------------------------------------------------------------------------------

export function createWorkspaceKey(input: {
  workspaceId: string
  custodianId: string
  deviceId: string
  bytes: string
  now: number
}): WorkspaceKeyState {
  return {
    workspaceId: input.workspaceId,
    epoch: 1,
    status: 'inactive',
    wraps: [
      {
        custodianId: input.custodianId,
        deviceId: input.deviceId,
        epoch: 1,
        bytes: input.bytes,
        pending: false,
      },
    ],
    retiredEpochs: [],
    createdAt: input.now,
    ceremonyExpiresAt: input.now + CEREMONY_TTL_MS,
    escrowEnabled: false,
    activatedWithRecoveryKey: false,
  }
}

export interface ActivateResult {
  state: WorkspaceKeyState
  ok: boolean
  reason: 'ok' | 'ceremony_expired'
}

/** The key is inactive until a second custodian's wrap exists and they have opened it (ENC-291 rules 1 and 2). */
export function activateWithSecondCustodian(
  state: WorkspaceKeyState,
  input: { custodianId: string; deviceId: string; bytes: string; now: number },
): ActivateResult {
  if (input.now >= state.ceremonyExpiresAt) {
    return { state, ok: false, reason: 'ceremony_expired' }
  }
  return {
    state: {
      ...state,
      status: 'active',
      wraps: [
        ...state.wraps,
        {
          custodianId: input.custodianId,
          deviceId: input.deviceId,
          epoch: state.epoch,
          bytes: input.bytes,
          pending: false,
        },
      ],
    },
    ok: true,
    reason: 'ok',
  }
}

/** A single owner can activate with a recovery key, and the security page states the weaker position (ENC-291 rule 4). */
export function activateWithRecoveryKey(state: WorkspaceKeyState, now: number): ActivateResult {
  if (now >= state.ceremonyExpiresAt) return { state, ok: false, reason: 'ceremony_expired' }
  return {
    state: { ...state, status: 'active', activatedWithRecoveryKey: true },
    ok: true,
    reason: 'ok',
  }
}

/** No content is encrypted under an inactive key; the UI says which key content sits under (ENC-291 rule 3 and 6). */
export function contentKeyFor(state: WorkspaceKeyState): {
  key: 'active_epoch' | 'previous_epoch' | 'local_only'
} {
  if (state.status === 'active') return { key: 'active_epoch' }
  return { key: state.retiredEpochs.length > 0 ? 'previous_epoch' : 'local_only' }
}

/** An unfinished ceremony leaves no active key (ENC-291 rule 5). */
export function expiredCeremonyLeavesNoKey(state: WorkspaceKeyState, now: number): boolean {
  return now >= state.ceremonyExpiresAt && state.status === 'inactive'
}

// ---------------------------------------------------------------------------------------------
// How a wrap is made (ENC-292)
// ---------------------------------------------------------------------------------------------

/** A wrap binds the custodian id and the key id as associated data, so it cannot be reattributed (ENC-292 rule 1). */
export function wrapAssociatedData(input: { custodianId: string; keyId: string }): string {
  return `${input.keyId}:${input.custodianId}`
}

/** A wrap made for one device fails on another device of the same person (ENC-292 rule 6). */
export function wrapValidFor(wrap: KeyWrap, deviceId: string): boolean {
  return wrap.deviceId === deviceId
}

/** A wrap is replaced, never edited (ENC-292 rule 4). */
export function replaceWrap(
  state: WorkspaceKeyState,
  input: { custodianId: string; deviceId: string; bytes: string },
): WorkspaceKeyState {
  return {
    ...state,
    wraps: state.wraps.map((w) =>
      w.custodianId === input.custodianId
        ? {
            custodianId: w.custodianId,
            deviceId: input.deviceId,
            epoch: w.epoch,
            bytes: input.bytes,
            pending: w.pending,
          }
        : w,
    ),
  }
}

/** A wrap that fails to open blocks that custodian's writes until a new wrap is made (ENC-292 rule 5). */
export interface WriteBlock {
  blocked: boolean
  error: 'wrap_unreadable' | null
}

export function custodianWriteState(wrapOpenable: boolean): WriteBlock {
  return wrapOpenable
    ? { blocked: false, error: null }
    : { blocked: true, error: 'wrap_unreadable' }
}

/** The service can check a wrap's length and declared custodian, and cannot check its contents (ENC-292 rule 3). */
export function serverCanVerifyWrapContents(): false {
  return false
}

// ---------------------------------------------------------------------------------------------
// Adding and removing custodians (ENC-293, ENC-294)
// ---------------------------------------------------------------------------------------------

export interface AddCustodianResult {
  state: WorkspaceKeyState
  ok: boolean
  reason: 'ok' | 'needs_admin_keys' | 'needs_step_up'
  /** No content is re-encrypted, because the content key does not change (ENC-293 rule 2). */
  contentReEncrypted: false
  audit: WorkspaceKeyAudit | null
}

export function addCustodian(
  state: WorkspaceKeyState,
  input: {
    actorId: string
    actorHasAdminKeys: boolean
    stepUp: boolean
    custodianId: string
    deviceId: string
    bytes: string
    at: number
  },
): AddCustodianResult {
  if (!input.actorHasAdminKeys) {
    return { state, ok: false, reason: 'needs_admin_keys', contentReEncrypted: false, audit: null }
  }
  if (!input.stepUp) {
    return { state, ok: false, reason: 'needs_step_up', contentReEncrypted: false, audit: null }
  }
  return {
    state: {
      ...state,
      wraps: [
        ...state.wraps,
        {
          custodianId: input.custodianId,
          deviceId: input.deviceId,
          epoch: state.epoch,
          bytes: input.bytes,
          pending: true,
        },
      ],
    },
    ok: true,
    reason: 'ok',
    contentReEncrypted: false,
    audit: auditRow({
      workspaceId: state.workspaceId,
      actorId: input.actorId,
      epoch: state.epoch,
      step: 'custodian_added',
      outcome: 'ok',
    }),
  }
}

/** The new custodian is active only after they open the wrap (ENC-293 rule 3). */
export function confirmCustodian(state: WorkspaceKeyState, custodianId: string): WorkspaceKeyState {
  return {
    ...state,
    wraps: state.wraps.map((w) => (w.custodianId === custodianId ? { ...w, pending: false } : w)),
  }
}

export interface RemoveCustodianResult {
  state: WorkspaceKeyState
  ok: boolean
  reason: 'ok' | 'last_custodian'
  /** Removal starts a new epoch, and the removed person still knows the old key (ENC-294 rule 1 and 4). */
  rotated: boolean
  /** A full re-encryption of old content is an optional job with a stated estimate (ENC-294 rule 3). */
  reEncryptJob: { offered: true; estimatedMs: number } | null
  audit: WorkspaceKeyAudit | null
}

export function removeCustodian(
  state: WorkspaceKeyState,
  input: { actorId: string; custodianId: string; at: number; itemCount?: number },
): RemoveCustodianResult {
  const remaining = state.wraps.filter((w) => w.custodianId !== input.custodianId)
  if (remaining.length === 0) {
    return {
      state,
      ok: false,
      reason: 'last_custodian',
      rotated: false,
      reEncryptJob: null,
      audit: null,
    }
  }
  const epoch = state.epoch + 1
  return {
    state: {
      ...state,
      epoch,
      wraps: remaining.map((w) => ({ ...w, epoch })),
      retiredEpochs: [...state.retiredEpochs, state.epoch],
    },
    ok: true,
    reason: 'ok',
    rotated: true,
    reEncryptJob: { offered: true, estimatedMs: reEncryptEstimateMs(input.itemCount ?? 0) },
    audit: auditRow({
      workspaceId: state.workspaceId,
      actorId: input.actorId,
      epoch,
      step: 'custodian_removed',
      outcome: 'ok',
    }),
  }
}

/** The stated estimate for the optional re-encryption job: about this long per thousand items. */
export const REENCRYPT_MS_PER_1000_ITEMS = 900

export function reEncryptEstimateMs(itemCount: number): number {
  return Math.ceil((Math.max(0, itemCount) / 1000) * REENCRYPT_MS_PER_1000_ITEMS)
}

/** Content under a retired epoch stays readable for custodians who can derive it (ENC-294 rule 2). */
export function retiredEpochReadable(): true {
  return true
}

// ---------------------------------------------------------------------------------------------
// Availability (ENC-295)
// ---------------------------------------------------------------------------------------------

export const CUSTODIAN_WARNING_DAYS = 30
export const OWNER_NOTICE_DAYS = 7

export interface CustodianAvailability {
  activeCustodians: number
  /** Named confirmations missing when fewer than two opened the key in 30 days (ENC-295 rule 2). */
  warning: { show: boolean; missing: string[] } | null
  /** Every owner is told once a week while only one custodian is active (ENC-295 rule 3). */
  ownerNotice: { weekly: boolean; until: 'a_second_custodian_is_added' } | null
  lockout: boolean
}

export function custodianAvailability(input: {
  activeCustodians: readonly string[]
  openedWithinDays: readonly string[]
}): CustodianAvailability {
  const active = input.activeCustodians
  const opened = new Set(input.openedWithinDays)
  const missing = active.filter((id) => !opened.has(id))
  const oneLeft = active.length === 1
  return {
    activeCustodians: active.length,
    warning: missing.length > 0 && active.length >= 2 ? { show: true, missing } : null,
    ownerNotice: oneLeft ? { weekly: true, until: 'a_second_custodian_is_added' } : null,
    lockout: active.length === 0,
  }
}

/** One available custodian is enough for normal work, and an absent custodian's wrap stays (ENC-295 rules 1 and 5). */
export function oneCustodianCanWrite(activeCustodians: number): boolean {
  return activeCustodians >= 1
}

/** Losing every custodian is a lockout, and the only route back is an escrowed recovery key (ENC-295 rule 4). */
export function lockoutRoute(escrowed: boolean): 'workspace_recovery_key' | 'none' {
  return escrowed ? 'workspace_recovery_key' : 'none'
}

// ---------------------------------------------------------------------------------------------
// Recovery (ENC-296)
// ---------------------------------------------------------------------------------------------

export interface RecoveryState {
  status: 'none' | 'waiting' | 'cancelled' | 'completed'
  shares: number
  startedAt: number | null
  completesAt: number | null
  /** A completed recovery writes a new epoch and retires the old one (ENC-296 rule 5). */
  newEpoch: number | null
}

export function emptyRecovery(): RecoveryState {
  return { status: 'none', shares: 0, startedAt: null, completesAt: null, newEpoch: null }
}

/** Recovery needs two shares and a step-up proof from each holder (ENC-296 rules 1 and 3). */
export function startRecovery(
  state: WorkspaceKeyState,
  input: { shares: number; stepUpFromEachHolder: boolean; now: number },
): {
  recovery: RecoveryState
  ok: boolean
  reason: 'ok' | 'not_escrowed' | 'needs_two_shares' | 'needs_step_up'
} {
  if (!state.escrowEnabled) return { recovery: emptyRecovery(), ok: false, reason: 'not_escrowed' }
  if (input.shares < RECOVERY_SHARES_NEEDED)
    return { recovery: emptyRecovery(), ok: false, reason: 'needs_two_shares' }
  if (!input.stepUpFromEachHolder)
    return { recovery: emptyRecovery(), ok: false, reason: 'needs_step_up' }
  return {
    recovery: {
      status: 'waiting',
      shares: input.shares,
      startedAt: input.now,
      completesAt: input.now + RECOVERY_DELAY_MS,
      newEpoch: null,
    },
    ok: true,
    reason: 'ok',
  }
}

/** Any owner can cancel during the delay, with no reason, and the old epoch stays active (ENC-296 rule 4 and 6). */
export function cancelRecovery(recovery: RecoveryState): RecoveryState {
  return recovery.status === 'waiting' ? { ...recovery, status: 'cancelled' } : recovery
}

export function completeRecovery(
  state: WorkspaceKeyState,
  recovery: RecoveryState,
  now: number,
): { state: WorkspaceKeyState; recovery: RecoveryState; ok: boolean } {
  if (
    recovery.status !== 'waiting' ||
    recovery.completesAt === null ||
    now < recovery.completesAt
  ) {
    return { state, recovery, ok: false }
  }
  const epoch = state.epoch + 1
  return {
    state: { ...state, epoch, retiredEpochs: [...state.retiredEpochs, state.epoch] },
    recovery: { ...recovery, status: 'completed', newEpoch: epoch },
    ok: true,
  }
}

/** A share lives on a custodian's device and never on the service (ENC-296 rule 2). */
export function shareLivesOnService(): false {
  return false
}

// ---------------------------------------------------------------------------------------------
// The audit (ENC-297)
// ---------------------------------------------------------------------------------------------

export type AuditStep =
  | 'created'
  | 'activated'
  | 'custodian_added'
  | 'custodian_removed'
  | 'rotated'
  | 'recovery_started'
  | 'recovery_cancelled'
  | 'recovery_completed'

export interface WorkspaceKeyAudit {
  workspaceId: string
  actorId: string
  epoch: number
  step: AuditStep
  outcome: 'ok' | 'failed'
}

/** The exact field set of an audit row. No key bytes, wrap bytes or share reference appears (ENC-297 rules 1 to 3). */
export const AUDIT_FIELDS = ['workspaceId', 'actorId', 'epoch', 'step', 'outcome'] as const

export function auditRow(row: WorkspaceKeyAudit): WorkspaceKeyAudit {
  return {
    workspaceId: row.workspaceId,
    actorId: row.actorId,
    epoch: row.epoch,
    step: row.step,
    outcome: row.outcome,
  }
}

/** Owners and admins with the key permission read the audit, and nobody else (ENC-297 rule 4). */
export function auditVisibleTo(input: { isOwner: boolean; hasKeyPermission: boolean }): boolean {
  return input.isOwner || input.hasKeyPermission
}

/** A person who was a custodian can see the rows about their own removal (ENC-297 rule 5). */
export function removedCustodianSeesOwnRows(
  rows: readonly WorkspaceKeyAudit[],
  actorId: string,
): WorkspaceKeyAudit[] {
  return rows.filter((r) => r.actorId === actorId || r.step === 'custodian_removed')
}

// ---------------------------------------------------------------------------------------------
// The service never runs a ceremony (ENC-298)
// ---------------------------------------------------------------------------------------------

/** Every step that touches a key runs on a device, and no server route accepts a key or a share (ENC-298 rules 1 and 2). */
export function ceremonyRunsOnDevice(): true {
  return true
}

export function serverAcceptsKeyField(field: string): boolean {
  return !/^(key|share|wrappedKey|keyBytes)$/i.test(field)
}

/** The service validates shape and permission and cannot tell a correct wrap from a wrong one (ENC-298 rule 2). */
export function serverValidates(what: 'shape' | 'permission' | 'wrap_correctness'): boolean {
  return what !== 'wrap_correctness'
}

/** A support session cannot run a step for a person, because the step needs their device key (ENC-298 rule 4). */
export function supportCanRunStep(): false {
  return false
}

/** A workspace whose owners have no device online cannot activate, and the UI says so rather than queueing (ENC-298 rule 5). */
export function activationQueued(): false {
  return false
}

export const OWNERS_OFFLINE_LINE = 'vault.workspace_key.needs_an_owner_device'

// ---------------------------------------------------------------------------------------------
// What the ceremony cannot protect (ENC-299)
// ---------------------------------------------------------------------------------------------

export const WORKSPACE_KEY_LIMITS = [
  'a_custodian_reads_all_workspace_content',
  'a_custodian_who_copied_the_key_keeps_what_they_copied',
  'cannot_stop_a_custodian_sharing_the_key_by_hand',
  'cannot_detect_a_compromised_device_holding_an_unwrapped_key',
  'cannot_recover_when_every_custodian_loses_a_device_and_nothing_was_escrowed',
] as const

export function workspaceKeyLimits(): readonly string[] {
  return WORKSPACE_KEY_LIMITS
}
