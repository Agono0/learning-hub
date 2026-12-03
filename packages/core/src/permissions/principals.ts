/**
 * Workspace principals (PRM-101, PRM-108, spec 11).
 *
 * A principal is one person inside one workspace: the row in
 * `workspace_members` that grants, invites and audit events point at. This
 * module owns the three decisions the spec asks for and nothing that needs a
 * database:
 *
 * - the identity binding (PRM-101): a normalized email, a validated handle,
 *   and the rule that an email change keeps the row's id so history never
 *   rewrites itself;
 * - the merge (PRM-101 rule 4 and 5): two rows that turn out to be one person
 *   merge only on an explicit admin action, and only when their grants do not
 *   collide on the same page;
 * - the state (PRM-108): pending, active, suspended, deleted, and what each
 *   one still allows. The UI renders the state instead of a role whenever the
 *   state removes access, so nobody believes a pending invitee can read.
 *
 * The stored `state` column predates this spec (ADX-001) and spells the
 * pending state `invited` and the deleted state as `removed_at` set; the
 * mapping in {@link principalStateOf} is the one place those spellings are
 * reconciled with the spec's vocabulary.
 */

import type { BuiltinRole } from '../workspace/capabilities'

/** PRM-101 rule 2: 3 to 32 characters, letters, digits and underscore. */
export const HANDLE_MIN_LENGTH = 3
export const HANDLE_MAX_LENGTH = 32
const HANDLE_PATTERN = /^[A-Za-z0-9_]{3,32}$/

/** PRM-101 rule 6: the stored address is lowercase and trimmed, always. */
export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase()
}

/**
 * PRM-101 rule 2: handles are case-insensitive, so they are stored lowercase.
 * A stored handle therefore never needs a case-insensitive comparison at read
 * time and the plain unique index is the rule.
 */
export function normalizeHandle(handle: string): string {
  return handle.trim().toLowerCase()
}

/**
 * The refusal reason for a handle, or null when it is allowed. Messages are
 * written for the person typing, not for a log.
 */
export function validateHandle(handle: string): string | null {
  const value = handle.trim()
  if (value.length === 0) return 'Choose a handle'
  if (value.length < HANDLE_MIN_LENGTH) {
    return `A handle needs at least ${HANDLE_MIN_LENGTH} characters`
  }
  if (value.length > HANDLE_MAX_LENGTH) {
    return `A handle can be at most ${HANDLE_MAX_LENGTH} characters`
  }
  if (!HANDLE_PATTERN.test(value)) {
    return 'Use only letters, digits and underscore in a handle'
  }
  return null
}

/** PRM-108: the four states a principal row is always in. */
export const PRINCIPAL_STATES = ['pending', 'active', 'suspended', 'deleted'] as const
export type PrincipalState = (typeof PRINCIPAL_STATES)[number]

/** The stored column spellings (ADX-001) this module reads. */
export interface StoredPrincipalState {
  state: 'active' | 'invited' | 'suspended' | 'deleted'
  removedAt?: string | null
}

/**
 * PRM-108: every row has a state. A removed row is a deleted principal even
 * when the column still says 'active', because removal sets `removed_at` and
 * the column is written later by the same transaction.
 */
export function principalStateOf(row: StoredPrincipalState): PrincipalState {
  if (row.removedAt) return 'deleted'
  if (row.state === 'invited') return 'pending'
  return row.state
}

export interface StateAccess {
  /** Whether the principal can read workspace content at all. */
  canRead: boolean
  /** PRM-108 rule 3: a suspension keeps grants so a restore returns the same access. */
  keepsGrants: boolean
  /** PRM-108 rule 4: a deleted row is not offered in a picker or share dialog. */
  selectable: boolean
  /** Whether the row occupies a seat (PRM-106 counts active members only). */
  countsAsSeat: boolean
}

const STATE_ACCESS: Readonly<Record<PrincipalState, StateAccess>> = {
  pending: { canRead: false, keepsGrants: true, selectable: true, countsAsSeat: false },
  active: { canRead: true, keepsGrants: true, selectable: true, countsAsSeat: true },
  suspended: { canRead: false, keepsGrants: true, selectable: false, countsAsSeat: false },
  deleted: { canRead: false, keepsGrants: false, selectable: false, countsAsSeat: false },
}

/** PRM-108: the access map, one row per state, the single source for UI and server. */
export function principalStateAccess(state: PrincipalState): StateAccess {
  return STATE_ACCESS[state]
}

/** A grant held by a principal, as far as a merge cares about it. */
export interface PrincipalGrant {
  /** The page the grant is on; null for a workspace-wide grant. */
  pageId: string | null
  role: BuiltinRole
}

export interface PrincipalMergeInput {
  /** The actor's role in the workspace; only an admin or owner may merge (rule 4). */
  actorRole: BuiltinRole
  from: { id: string; displayName: string; grants: readonly PrincipalGrant[] }
  into: { id: string; displayName: string; grants: readonly PrincipalGrant[] }
  /** How many grants the move will touch, for the confirmation the admin saw. */
  listedGrantCount: number
}

export type PrincipalMergeDecision =
  | { ok: true; movedGrants: readonly PrincipalGrant[] }
  | {
      ok: false
      reason: 'not_admin' | 'same_principal' | 'grant_conflict' | 'stale_grant_list'
      /** The page ids the two principals both hold a grant on (rule 5). */
      conflictingPages?: readonly string[]
    }

/**
 * Decide a principal merge (PRM-101 rules 4 and 5).
 *
 * The admin confirms against a list of grants, so a list that no longer
 * matches the rows (a grant appeared or vanished since the dialog opened) is
 * refused rather than merged blind: the confirmation the person gave was for
 * a different set.
 */
export function decidePrincipalMerge(input: PrincipalMergeInput): PrincipalMergeDecision {
  if (input.actorRole !== 'admin' && input.actorRole !== 'owner') {
    return { ok: false, reason: 'not_admin' }
  }
  if (input.from.id === input.into.id) return { ok: false, reason: 'same_principal' }
  const actualCount = input.from.grants.length + input.into.grants.length
  if (actualCount !== input.listedGrantCount) return { ok: false, reason: 'stale_grant_list' }
  const intoPages = new Set(
    input.into.grants.map((g) => g.pageId).filter((id): id is string => id !== null),
  )
  const conflictingPages = [
    ...new Set(
      input.from.grants
        .map((g) => g.pageId)
        .filter((id): id is string => id !== null && intoPages.has(id)),
    ),
  ].sort()
  if (conflictingPages.length > 0) {
    return { ok: false, reason: 'grant_conflict', conflictingPages }
  }
  return { ok: true, movedGrants: input.from.grants }
}

/**
 * PRM-101 rule 3: the audit entry for an email change carries hashes, never
 * the addresses themselves, so an audit export cannot be used as an address
 * list. Non-cryptographic on purpose: this is a stable comparison token, not
 * a secret, and it must be computed the same way in every service.
 */
export function emailAuditToken(email: string): string {
  const normalized = normalizeEmail(email)
  let hash = 0x811c9dc5
  for (let i = 0; i < normalized.length; i += 1) {
    hash ^= normalized.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193) >>> 0
  }
  return `e_${hash.toString(16).padStart(8, '0')}`
}
