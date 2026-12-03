/**
 * A group secret: one item whose value is wrapped once per member (spec 27.94, ENC-940 to ENC-949).
 *
 * The value is encrypted under a per item key, and that key is wrapped for each member's public key, so
 * each member opens the item with their own key and no shared passphrase exists. Adding a member wraps
 * the key once more; removing one deletes their wrap and re-encrypts the value under a new per item key,
 * because a copy they already had cannot be recalled.
 *
 * A rotation in the vault is only half the work: the credential itself has to change at its own service,
 * and the item says so rather than implying more than it does.
 *
 * Pure rules only. The crypto, the storage and the screens are the caller's job.
 */

export class GroupSecretError extends Error {
  constructor(public readonly code: GroupSecretErrorCode) {
    super(code)
    this.name = 'GroupSecretError'
  }
}

export type GroupSecretErrorCode =
  'needs_manage' | 'not_a_member' | 'last_member' | 'same_member_twice' | 'stale_key_version'

export interface MemberWrap {
  memberId: string
  /** The account key version the wrap was made for (ENC-942 rule 1). */
  keyVersion: number
}

export interface GroupSecretState {
  itemId: string
  /** Bumped by a rotation, because the value is re-encrypted under a new per item key (ENC-940 rule 4). */
  keyGeneration: number
  /** One wrap per member, and the member list is the audience (ENC-940 rule 2). */
  wraps: MemberWrap[]
  lastRotatedAt: number
  /** The one time suggestion that a single member item would be simpler (ENC-945 rule 6). */
  plainSuggestionShown: boolean
}

export interface GroupRevealEvent {
  kind: 'reveal' | 'copy'
  memberId: string
  at: number
}

// ---------------------------------------------------------------------------------------------
// The item and its audience (ENC-940)
// ---------------------------------------------------------------------------------------------

export function createGroupSecret(input: {
  itemId: string
  members: readonly { memberId: string; keyVersion: number }[]
  now: number
}): GroupSecretState {
  const seen = new Set<string>()
  for (const m of input.members) {
    if (seen.has(m.memberId)) throw new GroupSecretError('same_member_twice')
    seen.add(m.memberId)
  }
  return {
    itemId: input.itemId,
    keyGeneration: 1,
    wraps: input.members.map((m) => ({ memberId: m.memberId, keyVersion: m.keyVersion })),
    lastRotatedAt: input.now,
    plainSuggestionShown: input.members.length === 1,
  }
}

/** A member's own wrap is the only one their device holds, so nobody opens another member's copy (ENC-940 rule 5). */
export function canOpen(state: GroupSecretState, memberId: string, keyVersion: number): boolean {
  const wrap = state.wraps.find((w) => w.memberId === memberId)
  return Boolean(wrap && wrap.keyVersion === keyVersion)
}

/** The item shows who is in the audience, because a shared credential's holders must be known (ENC-940 rule 6). */
export function audience(state: GroupSecretState): string[] {
  return state.wraps.map((w) => w.memberId).sort()
}

// ---------------------------------------------------------------------------------------------
// Adding a member (ENC-941)
// ---------------------------------------------------------------------------------------------

export interface AddMemberResult {
  state: GroupSecretState
  ok: boolean
  reason: 'ok' | 'needs_manage' | 'same_member_twice'
  /** A plain add wraps the key once more and does not re-encrypt the value (ENC-941 rule 4). */
  valueReEncrypted: false
  record: { kind: 'member_added'; memberId: string; at: number } | null
}

export function addMember(
  state: GroupSecretState,
  input: { actorHasManage: boolean; memberId: string; keyVersion: number; at: number },
): AddMemberResult {
  if (!input.actorHasManage) {
    return { state, ok: false, reason: 'needs_manage', valueReEncrypted: false, record: null }
  }
  if (state.wraps.some((w) => w.memberId === input.memberId)) {
    return { state, ok: false, reason: 'same_member_twice', valueReEncrypted: false, record: null }
  }
  return {
    state: {
      ...state,
      wraps: [...state.wraps, { memberId: input.memberId, keyVersion: input.keyVersion }],
    },
    ok: true,
    reason: 'ok',
    valueReEncrypted: false,
    record: { kind: 'member_added', memberId: input.memberId, at: input.at },
  }
}

// ---------------------------------------------------------------------------------------------
// A member whose key changes (ENC-942)
// ---------------------------------------------------------------------------------------------

export function isStaleWrap(wrap: MemberWrap, currentKeyVersion: number): boolean {
  return wrap.keyVersion !== currentKeyVersion
}

export interface RewrapResult {
  state: GroupSecretState
  ok: boolean
  reason: 'ok' | 'not_a_member'
  record: { kind: 'rewrapped'; memberId: string; keyVersion: number; at: number } | null
}

/** On unlock with a new key the device rewraps the item and drops the old wrap (ENC-942 rules 2 and 6). */
export function rewrapForMember(
  state: GroupSecretState,
  input: { memberId: string; newKeyVersion: number; at: number },
): RewrapResult {
  if (!state.wraps.some((w) => w.memberId === input.memberId)) {
    return { state, ok: false, reason: 'not_a_member', record: null }
  }
  return {
    state: {
      ...state,
      wraps: state.wraps.map((w) =>
        w.memberId === input.memberId
          ? { memberId: w.memberId, keyVersion: input.newKeyVersion }
          : w,
      ),
    },
    ok: true,
    reason: 'ok',
    record: {
      kind: 'rewrapped',
      memberId: input.memberId,
      keyVersion: input.newKeyVersion,
      at: input.at,
    },
  }
}

/** A wrap for an old key version is refused, and a manage holder has to rewrap (ENC-942 rules 4 and 5). */
export function staleWrapDecision(
  state: GroupSecretState,
  memberId: string,
  currentKeyVersion: number,
): {
  open: boolean
  asksForRewrap: boolean
} {
  const wrap = state.wraps.find((w) => w.memberId === memberId)
  if (!wrap) return { open: false, asksForRewrap: false }
  const stale = isStaleWrap(wrap, currentKeyVersion)
  return { open: !stale, asksForRewrap: stale }
}

/** The stated dead end: a key change can lock a person out until a manage holder rewraps (ENC-942 rule 7). */
export const REWRAP_DEAD_END_LINE = 'vault.group_secret.asks_a_manager_to_rewrap'

// ---------------------------------------------------------------------------------------------
// Removing a member (ENC-943, ENC-948)
// ---------------------------------------------------------------------------------------------

export interface RemoveMemberResult {
  state: GroupSecretState
  ok: boolean
  reason: 'ok' | 'not_a_member' | 'last_member'
  /** The value is re-encrypted under a new per item key (ENC-943 rule 1). */
  rotated: boolean
  line: string | null
  /** Members whose key version is stale cannot be wrapped for and are named (ENC-943 rule 5). */
  needsRewrap: string[]
}

export function removeMember(
  state: GroupSecretState,
  input: { memberId: string; at: number; currentKeyVersions?: Record<string, number> },
): RemoveMemberResult {
  if (!state.wraps.some((w) => w.memberId === input.memberId)) {
    return { state, ok: false, reason: 'not_a_member', rotated: false, line: null, needsRewrap: [] }
  }
  const left = state.wraps.filter((w) => w.memberId !== input.memberId)
  if (left.length === 0) {
    return { state, ok: false, reason: 'last_member', rotated: false, line: null, needsRewrap: [] }
  }
  const versions = input.currentKeyVersions ?? {}
  const needsRewrap = left
    .filter((w) => versions[w.memberId] !== undefined && versions[w.memberId] !== w.keyVersion)
    .map((w) => w.memberId)
  return {
    state: {
      ...state,
      keyGeneration: state.keyGeneration + 1,
      wraps: left,
      lastRotatedAt: input.at,
    },
    ok: true,
    reason: 'ok',
    rotated: true,
    line: 'vault.group_secret.rotated',
    needsRewrap,
  }
}

/** Removing the last member is refused, since an item with no wrap opens for nobody (ENC-945 rule 4). */
export function remedyForLastMember(): 'delete_the_item' {
  return 'delete_the_item'
}

/** The old value is not kept, because a kept old value would defeat the rotation (ENC-943 rule 6). */
export function oldValueKept(): false {
  return false
}

/** A member who leaves the workspace loses their wrap at once and the rotation runs without them (ENC-948). */
export interface LeaveResult extends RemoveMemberResult {
  /** A leaver who was the only manage holder leaves the item without a rotator, so the workspace admin gets the grant (ENC-948 rule 4). */
  adminGetsManage: boolean
}

export function memberLeavesWorkspace(
  state: GroupSecretState,
  input: { memberId: string; at: number; wasOnlyManageHolder: boolean },
): LeaveResult {
  const removal = removeMember(state, { memberId: input.memberId, at: input.at })
  return { ...removal, adminGetsManage: removal.ok && input.wasOnlyManageHolder }
}

// ---------------------------------------------------------------------------------------------
// Rotation age (ENC-944)
// ---------------------------------------------------------------------------------------------

/** The reminder appears at ninety days, which is our number (ENC-944 rule 2). */
export const ROTATION_REMINDER_DAYS = 90

export function rotationAgeDays(state: GroupSecretState, now: number): number {
  return Math.floor(Math.max(0, now - state.lastRotatedAt) / 86_400_000)
}

export interface RotationReminder {
  show: boolean
  ageDays: number
  /** Who can rotate: anyone with the manage grant (ENC-944 rule 3). */
  rotators: 'anyone_with_manage'
}

/** The product never rotates on a schedule, because the credential must change at its own service (ENC-944 rules 5 and 7). */
export function rotationReminder(state: GroupSecretState, now: number): RotationReminder {
  const ageDays = rotationAgeDays(state, now)
  return { show: ageDays >= ROTATION_REMINDER_DAYS, ageDays, rotators: 'anyone_with_manage' }
}

export function rotatesOnSchedule(): false {
  return false
}

// ---------------------------------------------------------------------------------------------
// One member, folders, reveals (ENC-945, ENC-946, ENC-947)
// ---------------------------------------------------------------------------------------------

export interface PlainSuggestion {
  show: boolean
  line: string | null
}

/** A group of one works, and the item suggests a plain item once and not again (ENC-945 rules 1, 2 and 6). */
export function plainItemSuggestion(state: GroupSecretState): PlainSuggestion {
  const single = state.wraps.length === 1
  if (!single || state.plainSuggestionShown) return { show: false, line: null }
  return { show: true, line: 'vault.group_secret.suggests_a_plain_item' }
}

/** A folder share adds no member and does not make the value readable (ENC-946 rules 1, 2 and 3). */
export function folderShareAddsMembers(): false {
  return false
}

export function folderReaderSeesNameOnly(): true {
  return true
}

/** The folder's admins cannot add a member without the item's manage grant (ENC-946 rule 5). */
export function folderAdminCanAddMember(): false {
  return false
}

/** Moving the item between folders changes no member (ENC-946 rule 6). */
export function moveChangesMembers(): false {
  return false
}

/** A reveal writes one event with the person and the time and no value (ENC-947 rules 1 and 4). */
export function recordReveal(
  events: readonly GroupRevealEvent[],
  input: GroupRevealEvent,
): GroupRevealEvent[] {
  return [...events, { kind: input.kind, memberId: input.memberId, at: input.at }]
}

/** The item's own view shows the last reveal per member, to the members only (ENC-947 rule 2). */
export function lastRevealPerMember(events: readonly GroupRevealEvent[]): Record<string, number> {
  const out: Record<string, number> = {}
  for (const e of events) {
    if (e.kind !== 'reveal') continue
    out[e.memberId] = Math.max(out[e.memberId] ?? 0, e.at)
  }
  return out
}

/** The record survives a member's removal and goes with the item (ENC-947 rule 5). */
export function recordSurvivesRemoval(
  events: readonly GroupRevealEvent[],
): readonly GroupRevealEvent[] {
  return events
}

/** What a group secret cannot promise (ENC-949). */
export const GROUP_SECRET_LIMITS = [
  'cannot_recall_a_value_a_member_saw_or_copied',
  'cannot_change_the_credential_at_its_own_service',
  'cannot_stop_a_member_using_the_value_outside_the_vault',
  'cannot_open_for_a_stale_key_version_until_a_rewrap',
  'cannot_rotate_on_a_schedule_without_a_person',
  'cannot_keep_the_item_name_from_folder_readers',
  'a_security_rule_beats_a_convenient_shared_item',
] as const

export function groupSecretLimits(): readonly string[] {
  return GROUP_SECRET_LIMITS
}
