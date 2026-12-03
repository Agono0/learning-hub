/**
 * An item two people must open (spec 27.97, ENC-960 to ENC-969).
 *
 * The item's key is split two of two, each part wrapped for one holder, so neither part alone yields
 * anything. The two holders open the item together in a session that names both: the first holder opens
 * it and reads out a six digit code, the second enters it, and the parts meet on one device and never on
 * the server. There is no override when a holder is unavailable, no queued part for someone who is
 * offline, and no way to copy the value once it is open.
 *
 * The rules are pure, so the session, the storage and the screens are the caller's job and the
 * behaviour can be tested in node.
 */

export class DualControlError extends Error {
  constructor(public readonly code: DualControlErrorCode) {
    super(code)
    this.name = 'DualControlError'
  }
}

export type DualControlErrorCode =
  'need_two_holders' | 'same_holder_twice' | 'not_a_holder' | 'wrong_code' | 'session_ended'

// ---------------------------------------------------------------------------------------------
// The split (ENC-960)
// ---------------------------------------------------------------------------------------------

export const DUAL_CONTROL_PARTS = 2
export const DUAL_CONTROL_THRESHOLD = 2

export interface Part {
  holderId: string
  /** The part wrapped for this holder's public key (ENC-675). */
  wrapped: string
}

export interface SplitPlan {
  threshold: 2
  parts: Part[]
}

/** Two people named on the item, and the same person twice is refused (ENC-960 rule 4). */
export function planSplit(input: {
  holderIds: readonly string[]
  wrap: (holderId: string) => string
}): SplitPlan {
  const holders = [...input.holderIds]
  if (holders.length !== DUAL_CONTROL_PARTS) throw new DualControlError('need_two_holders')
  if (new Set(holders).size !== holders.length) throw new DualControlError('same_holder_twice')
  return {
    threshold: 2,
    parts: holders.map((holderId) => ({ holderId, wrapped: input.wrap(holderId) })),
  }
}

/** One part alone opens nothing, because neither part is the key (ENC-960 rule 3). */
export function onePartOpens(partCount: number): boolean {
  return partCount >= DUAL_CONTROL_THRESHOLD
}

/** The split happens on one device at creation, and the parts go to the holders' rows (ENC-960 rule 5). */
export function splitLocation(): 'one_device' {
  return 'one_device'
}

/** The item says it needs two holders and names them, since a holder must know they are one (ENC-960 rule 6). */
export const NEEDS_TWO_HOLDERS_LINE = 'vault.dual_control.needs_two_holders'

// ---------------------------------------------------------------------------------------------
// The session (ENC-961)
// ---------------------------------------------------------------------------------------------

/** Five minutes, our number (ENC-961 rule 4). */
export const DUAL_SESSION_MS = 5 * 60_000
/** Six digits, shown to the first holder so the two people must be in contact (ENC-961 rule 5). */
export const DUAL_CODE_DIGITS = 6
/** Three failed codes end the session (ENC-961 rule 6). */
export const DUAL_CODE_TRIES = 3

export type DualSessionStatus = 'open' | 'unlocked' | 'ended'

export interface DualSession {
  status: DualSessionStatus
  code: string
  openedBy: string
  openedAt: number
  expiresAt: number
  failedCodes: number
}

export function openDualSession(input: {
  openedBy: string
  now: number
  code: (digits: number) => string
}): DualSession {
  const code = input.code(DUAL_CODE_DIGITS)
  if (!new RegExp(`^[0-9]{${DUAL_CODE_DIGITS}}$`).test(code))
    throw new DualControlError('wrong_code')
  return {
    status: 'open',
    code,
    openedBy: input.openedBy,
    openedAt: input.now,
    expiresAt: input.now + DUAL_SESSION_MS,
    failedCodes: 0,
  }
}

export interface CodeResult {
  session: DualSession
  ok: boolean
  reason: 'ok' | 'wrong_code' | 'session_ended'
}

/** The second holder's part is released only inside the session and only with the code (ENC-961 rules 1, 2 and 6). */
export function submitDualCode(
  session: DualSession,
  input: { code: string; holderId: string; now: number },
): CodeResult {
  if (session.status !== 'open' || input.now >= session.expiresAt) {
    return { session: { ...session, status: 'ended' }, ok: false, reason: 'session_ended' }
  }
  if (input.holderId === session.openedBy) {
    return { session, ok: false, reason: 'wrong_code' }
  }
  if (input.code !== session.code) {
    const failedCodes = session.failedCodes + 1
    const ended = failedCodes >= DUAL_CODE_TRIES
    return {
      session: { ...session, failedCodes, status: ended ? 'ended' : 'open' },
      ok: false,
      reason: ended ? 'session_ended' : 'wrong_code',
    }
  }
  return { session: { ...session, status: 'unlocked' }, ok: true, reason: 'ok' }
}

/** Either holder can end the session (ENC-961 rule 4). */
export function endDualSession(session: DualSession): DualSession {
  return session.status === 'ended' ? session : { ...session, status: 'ended' }
}

/** The parts meet on one device and never on the server (ENC-961 rule 3). */
export function partsMeetOnServer(): false {
  return false
}

export function partsMeetOnDevice(): 'device' {
  return 'device'
}

/** A holder on a slow link can join late inside the window, and a session that expired restarts (ENC-966 rule 4). */
export function lateJoinAllowed(session: DualSession, now: number): boolean {
  return session.status === 'open' && now < session.expiresAt
}

// ---------------------------------------------------------------------------------------------
// An unavailable holder (ENC-962, ENC-963)
// ---------------------------------------------------------------------------------------------

/** No override action exists on a dual control item (ENC-962 rules 1 and 3). */
export function overrideAction(): null {
  return null
}

/** The stated alternative is the workspace recovery path with its own custodians (ENC-962 rule 2). */
export const UNAVAILABLE_ALTERNATIVE = 'workspace_recovery_path'

export const HOLDER_UNAVAILABLE_LINE = 'vault.dual_control.holder_unavailable'

export interface ReplacementRequest {
  ownerId: string
  remainingHolderId: string
  newHolderId: string
  /** Who is asking. */
  requestedBy: string
  /** Who has confirmed. A replacement needs both remaining parties (ENC-962 rule 5). */
  confirmedBy: readonly string[]
}

export interface ReplacementResult {
  ok: boolean
  reason: 'ok' | 'needs_both_parties' | 'not_a_party' | 'same_holder_twice'
  /** A replacement resplits the key, so the old parts are useless (ENC-962 rule 4). */
  resplit: boolean
  parts: Part[]
  record: { at: number; names: string[] } | null
}

/**
 * Replace a holder. The owner and the remaining holder must both confirm, because one party changing
 * the holders alone would defeat the design, and the new split makes the old parts useless.
 */
export function replaceHolder(
  request: ReplacementRequest,
  input: { now: number; wrap: (holderId: string) => string },
): ReplacementResult {
  const parties = new Set([request.ownerId, request.remainingHolderId])
  if (!parties.has(request.requestedBy)) {
    return { ok: false, reason: 'not_a_party', resplit: false, parts: [], record: null }
  }
  if (
    request.newHolderId === request.remainingHolderId ||
    request.newHolderId === request.ownerId
  ) {
    return { ok: false, reason: 'same_holder_twice', resplit: false, parts: [], record: null }
  }
  const confirmed = new Set(request.confirmedBy)
  if (![...parties].every((id) => confirmed.has(id))) {
    return { ok: false, reason: 'needs_both_parties', resplit: false, parts: [], record: null }
  }
  const parts = [request.remainingHolderId, request.newHolderId].map((holderId) => ({
    holderId,
    wrapped: input.wrap(holderId),
  }))
  return {
    ok: true,
    reason: 'ok',
    resplit: true,
    parts,
    record: { at: input.now, names: [request.remainingHolderId, request.newHolderId] },
  }
}

/** A holder's removal from the workspace deletes their part, and the item waits for a replacement (ENC-963). */
export interface RemovalResult {
  parts: Part[]
  openable: false
  line: string
  notifyHolderId: string | null
}

export function onHolderRemoved(parts: readonly Part[], removedHolderId: string): RemovalResult {
  const left = parts.filter((p) => p.holderId !== removedHolderId)
  return {
    parts: left,
    openable: false,
    line: 'vault.dual_control.holder_removed',
    notifyHolderId: left[0]?.holderId ?? null,
  }
}

/** The remaining part is not usable alone (ENC-963 rule 6). */
export function remainingPartUsableAlone(): false {
  return false
}

// ---------------------------------------------------------------------------------------------
// Copying and reading (ENC-964)
// ---------------------------------------------------------------------------------------------

export interface CopyDecision {
  allowed: boolean
  reason: 'two_person_open'
}

/** A copy is refused and the refusal names the reason (ENC-964 rules 1 and 3). */
export function copyDecision(): CopyDecision {
  return { allowed: false, reason: 'two_person_open' }
}

/** Reading on screen is allowed, since the person opened it with a second holder (ENC-964 rule 2). */
export function readAllowed(): true {
  return true
}

/** No export of a dual control item exists (ENC-964 rule 5). */
export function exportOffered(): false {
  return false
}

/** The reveal ends with the session (ENC-964 rule 4). */
export function revealEndsWithSession(): true {
  return true
}

/** The refusal shows once per open and does not nag on every attempt (ENC-964 rule 6). */
export function refusalShownOncePerOpen(): true {
  return true
}

// ---------------------------------------------------------------------------------------------
// A folder, and an archived workspace (ENC-965, ENC-968)
// ---------------------------------------------------------------------------------------------

/** A folder reader sees the item and the holder names, so they know why it will not open (ENC-965 rules 1 and 2). */
export function folderReaderSeesHolders(): true {
  return true
}

/** A folder reader cannot open the value without both holders (ENC-965 rule 3). */
export function folderReaderCanOpen(): false {
  return false
}

/** A holder needs no access to the folder, and can release a part from their own vault (ENC-965 rules 4 and 5). */
export function holderNeedsFolderAccess(): false {
  return false
}

export function holderCanReleaseWithoutFolder(): true {
  return true
}

/** Moving the item between folders does not change its holders (ENC-965 rule 6). */
export function moveChangesHolders(): false {
  return false
}

/** The open works in an archived workspace, because it writes no workspace content (ENC-968 rules 1 and 2). */
export function archivedOpenAllowed(): true {
  return true
}

/** A holder replacement is a write, so it is refused while archived (ENC-968 rule 4). */
export function archivedReplacementAllowed(): false {
  return false
}

/** A delete is refused while archived (ENC-968 rule 5). */
export function archivedDeleteAllowed(): false {
  return false
}

export const ARCHIVED_REPLACEMENT_LINE = 'vault.dual_control.replacement_waits_for_unarchive'

// ---------------------------------------------------------------------------------------------
// Creation and deleting (ENC-966, ENC-967)
// ---------------------------------------------------------------------------------------------

/** The creation screen says both holders must be online at once, before the item exists (ENC-966 rules 1 and 6). */
export const CREATION_REQUIREMENT_LINE = 'vault.dual_control.both_holders_online'

/** A part is never queued for a holder who is offline, since a stored part sits on a server (ENC-966 rule 5). */
export function queuePartForLater(): false {
  return false
}

export interface DeleteConfirmation {
  holderId: string
  at: number
}

export interface DeleteResult {
  ok: boolean
  reason: 'ok' | 'no_manage' | 'needs_both_holders' | 'holder_refused'
  /** Both names and the time each confirmed (ENC-967 rule 5). */
  confirmations: DeleteConfirmation[]
  tombstones: boolean
}

/**
 * A delete needs the manage grant and both holders' confirmation; the owner counts only if they are a
 * holder, and one holder alone cannot delete the item (ENC-967 rules 1 and 3).
 */
export function confirmDelete(input: {
  hasManage: boolean
  holders: readonly string[]
  confirmations: readonly DeleteConfirmation[]
  ownerId: string
  refusedBy?: string | null
}): DeleteResult {
  if (!input.hasManage) {
    return { ok: false, reason: 'no_manage', confirmations: [], tombstones: false }
  }
  if (input.refusedBy) {
    return {
      ok: false,
      reason: 'holder_refused',
      confirmations: [...input.confirmations],
      tombstones: false,
    }
  }
  const given = new Set(input.confirmations.map((c) => c.holderId))
  const both =
    input.holders.length === DUAL_CONTROL_PARTS && input.holders.every((h) => given.has(h))
  const ownerCounts = !input.holders.includes(input.ownerId) || given.has(input.ownerId)
  if (!both || !ownerCounts) {
    return {
      ok: false,
      reason: 'needs_both_holders',
      confirmations: [...input.confirmations],
      tombstones: false,
    }
  }
  return {
    ok: true,
    reason: 'ok',
    confirmations: [...input.confirmations].sort((a, b) => a.holderId.localeCompare(b.holderId)),
    tombstones: true,
  }
}

/** The trash keeps the item thirty days, and a restore needs both holders again (ENC-967 rule 4). */
export function trashDays(): 30 {
  return 30
}

export function restoreNeedsBothHolders(): true {
  return true
}

/** What a two person open cannot promise (ENC-969). */
export const DUAL_CONTROL_LIMITS = [
  'cannot_stop_one_person_holding_two_accounts',
  'cannot_stop_a_holder_photographing_or_retyping_the_value',
  'cannot_recover_a_lost_part_without_a_replacement',
  'cannot_queue_a_part_for_an_offline_holder',
  'cannot_replace_or_delete_while_archived',
  'cannot_tell_that_two_holders_are_one_person_or_under_pressure',
  'a_security_rule_beats_a_convenient_open',
] as const

export function dualControlLimits(): readonly string[] {
  return DUAL_CONTROL_LIMITS
}
