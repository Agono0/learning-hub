/**
 * Workspace principals repository (spec 11 PRM-101, PRM-102, PRM-107,
 * PRM-108).
 *
 * A principal is the `workspace_members` row: the thing grants, invites and
 * audit entries point at. This repo owns the writes that change a principal's
 * identity or state, and it keeps three invariants:
 *
 * - the row's id never changes (PRM-101 rule 3). An email change edits the
 *   address in place and audits the old and new token, so every invite,
 *   grant and audit row that already names the id still points at the same
 *   person;
 * - every write that changes access bumps `workspaces.access_revision`
 *   (PRM-102 rule 2), which invalidates every cached effective role in the
 *   workspace in one step;
 * - a state change keeps the row (PRM-108): suspending keeps grants so a
 *   restore returns the same access, deleting keeps the history and the id a
 *   re-invite reuses.
 *
 * The decisions live in `@learning-hub/core/workspace`; this file reads rows,
 * asks core, and writes the outcome with its audit entry in ONE transaction.
 */
import { and, eq, isNull } from 'drizzle-orm'
import {
  decidePrincipalMerge,
  emailAuditToken,
  normalizeEmail,
  normalizeHandle,
  principalStateAccess,
  principalStateOf,
  validateHandle,
  type PrincipalGrant,
  type PrincipalState,
} from '@learning-hub/core/workspace'
import { getDb, type LearningHubDB } from '../index'
import { ValidationError } from '../review-service'
import {
  pageShareGrants,
  workspaceAuditLog,
  workspaceInvites,
  workspaceMembers,
  workspaces,
} from '../schema'
import { EmailTakenError, HandleTakenError, MergeRefusedError } from './principal-errors'

export {
  EmailTakenError,
  HandleTakenError,
  MergeRefusedError,
  LimitReachedError,
} from './principal-errors'
import { ownerCount, requireCapability, requireMember, writeAudit } from './workspace-admin'

/** The workspace revision a cached role is checked against (PRM-102 rule 2). */
export function accessRevision(workspaceId: string, opts: { db?: LearningHubDB } = {}): number {
  const db = opts.db ?? getDb()
  const row = db
    .select({ revision: workspaces.accessRevision })
    .from(workspaces)
    .where(eq(workspaces.id, workspaceId))
    .get()
  return row?.revision ?? 0
}

/** Bump the revision inside the caller's transaction. Every access write calls this. */
function bumpAccessRevision(tx: LearningHubDB, workspaceId: string): void {
  const current = tx
    .select({ revision: workspaces.accessRevision })
    .from(workspaces)
    .where(eq(workspaces.id, workspaceId))
    .get()
  tx.update(workspaces)
    .set({ accessRevision: (current?.revision ?? 0) + 1 })
    .where(eq(workspaces.id, workspaceId))
    .run()
}

export interface PrincipalEntry {
  id: string
  email: string
  displayName: string
  handle: string | null
  role: string
  state: PrincipalState
  /** PRM-108: whether the state removes access; the UI renders the state, not the role. */
  canRead: boolean
  /** PRM-108 rule 4: a deleted or suspended row is not offered in a picker. */
  selectable: boolean
  /** PRM-106: whether the row occupies a seat today. */
  countsAsSeat: boolean
  emailVerifiedAt: string | null
  deactivatedAt: string | null
  removedAt: string | null
  pendingInvite: { id: string; email: string; role: string; invitedAt: string } | null
}

/**
 * The member list with the principal columns (PRM-108 rule 4: removed rows
 * are hidden by default and shown behind `Show removed`).
 */
export function listPrincipals(
  workspaceId: string,
  opts: { db?: LearningHubDB; includeRemoved?: boolean } = {},
): PrincipalEntry[] {
  const db = opts.db ?? getDb()
  const rows = db
    .select()
    .from(workspaceMembers)
    .where(eq(workspaceMembers.workspaceId, workspaceId))
    .all()
    .filter((row) => opts.includeRemoved === true || !row.removedAt)
  const invites = db
    .select()
    .from(workspaceInvites)
    .where(
      and(
        eq(workspaceInvites.workspaceId, workspaceId),
        isNull(workspaceInvites.acceptedAt),
        isNull(workspaceInvites.revokedAt),
      ),
    )
    .all()
  const entries = rows.map((row) => {
    const state = principalStateOf(row)
    const access = principalStateAccess(state)
    return {
      id: row.id,
      email: row.email,
      displayName: row.displayName,
      handle: row.handle ?? null,
      role: row.role,
      state,
      canRead: access.canRead,
      selectable: access.selectable,
      countsAsSeat: access.countsAsSeat,
      emailVerifiedAt: row.emailVerifiedAt ?? null,
      deactivatedAt: row.deactivatedAt ?? null,
      removedAt: row.removedAt ?? null,
      pendingInvite:
        invites
          .filter((i) => i.email === row.email)
          .map((i) => ({ id: i.id, email: i.email, role: i.role, invitedAt: i.createdAt }))[0] ??
        null,
    }
  })
  // PRM-108 rule 1: an invite that has not been accepted is a principal row
  // too, rendered as Pending. It carries no access and no seat, and its id is
  // the invite id so a client never confuses it with a member row.
  const knownEmails = new Set(rows.map((row) => row.email))
  const pendingOnly: PrincipalEntry[] = invites
    .filter((invite) => !knownEmails.has(invite.email))
    .map((invite) => ({
      id: `invite:${invite.id}`,
      email: invite.email,
      displayName: invite.email,
      handle: null,
      role: invite.role,
      state: 'pending' as const,
      canRead: false,
      selectable: true,
      countsAsSeat: false,
      emailVerifiedAt: null,
      deactivatedAt: null,
      removedAt: null,
      pendingInvite: {
        id: invite.id,
        email: invite.email,
        role: invite.role,
        invitedAt: invite.createdAt,
      },
    }))
  return [...entries, ...pendingOnly]
}

/**
 * Set a member's handle (PRM-101 rule 2). Stored lowercase, so the unique
 * index on (workspace_id, handle) is the case-insensitive rule and a taken
 * handle comes back as {@link HandleTakenError} rather than a database error.
 */
export function setMemberHandle(
  input: { workspaceId: string; actorId: string; memberId: string; handle: string },
  opts: { db?: LearningHubDB; now?: string } = {},
) {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return db.transaction((tx) => {
    const handle = normalizeHandle(input.handle)
    const invalid = validateHandle(handle)
    if (invalid) throw new ValidationError(invalid)
    const actor = requireMember(tx as unknown as LearningHubDB, input.workspaceId, input.actorId)
    const target = requireMember(tx as unknown as LearningHubDB, input.workspaceId, input.memberId)
    // A person edits their own handle; an admin may edit anyone's.
    const isSelf = actor.id === target.id
    if (!isSelf) {
      requireCapability(
        tx as unknown as LearningHubDB,
        input.workspaceId,
        input.actorId,
        'members.role',
      )
    }
    const taken = tx
      .select({ id: workspaceMembers.id })
      .from(workspaceMembers)
      .where(
        and(
          eq(workspaceMembers.workspaceId, input.workspaceId),
          eq(workspaceMembers.handle, handle),
        ),
      )
      .all()
      .filter((row) => row.id !== input.memberId)
    if (taken.length > 0) throw new HandleTakenError(handle)
    const previous = target.handle ?? null
    tx.update(workspaceMembers).set({ handle }).where(eq(workspaceMembers.id, input.memberId)).run()
    writeAudit(tx as unknown as LearningHubDB, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'principal.handle.changed',
      target: input.memberId,
      oldValue: { handle: previous },
      newValue: { handle },
      at: now,
    })
    return { memberId: input.memberId, handle, previous }
  })
}

/**
 * Change a principal's address (PRM-101 rule 3): the id stays, the address
 * becomes unverified again, and the audit entry carries tokens, never the
 * addresses (PRM-101 acceptance: "audit events store principal ids, not
 * emails").
 */
export function changePrincipalEmail(
  input: { workspaceId: string; actorId: string; memberId: string; email: string },
  opts: { db?: LearningHubDB; now?: string } = {},
) {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return db.transaction((tx) => {
    const email = normalizeEmail(input.email)
    if (!email.includes('@') || email.length < 3)
      throw new ValidationError('Enter an email address')
    const actor = requireMember(tx as unknown as LearningHubDB, input.workspaceId, input.actorId)
    const target = requireMember(tx as unknown as LearningHubDB, input.workspaceId, input.memberId)
    if (actor.id !== target.id) {
      requireCapability(
        tx as unknown as LearningHubDB,
        input.workspaceId,
        input.actorId,
        'members.role',
      )
    }
    const clash = tx
      .select({ id: workspaceMembers.id })
      .from(workspaceMembers)
      .where(
        and(eq(workspaceMembers.workspaceId, input.workspaceId), eq(workspaceMembers.email, email)),
      )
      .all()
      .filter((row) => row.id !== input.memberId)
    if (clash.length > 0) throw new EmailTakenError(email)
    tx.update(workspaceMembers)
      .set({ email, emailVerifiedAt: null })
      .where(eq(workspaceMembers.id, input.memberId))
      .run()
    bumpAccessRevision(tx as unknown as LearningHubDB, input.workspaceId)
    writeAudit(tx as unknown as LearningHubDB, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'principal.email.changed',
      target: input.memberId,
      oldValue: { email: emailAuditToken(target.email) },
      newValue: { email: emailAuditToken(email) },
      at: now,
    })
    return { memberId: input.memberId, email }
  })
}

/**
 * Suspend a principal (PRM-108 rule 3): all access denied, grants kept so a
 * restore returns the same access. The next request is refused, not the one
 * after the cache window (PRM-102 rule 4).
 */
export function suspendPrincipal(
  input: { workspaceId: string; actorId: string; memberId: string },
  opts: { db?: LearningHubDB; now?: string } = {},
) {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return db.transaction((tx) => {
    requireCapability(
      tx as unknown as LearningHubDB,
      input.workspaceId,
      input.actorId,
      'members.remove',
    )
    const target = requireMember(tx as unknown as LearningHubDB, input.workspaceId, input.memberId)
    if (
      target.role === 'owner' &&
      ownerCount(tx as unknown as LearningHubDB, input.workspaceId) <= 1
    ) {
      throw new ValidationError('this is the last owner; transfer ownership first')
    }
    if (principalStateOf(target) === 'suspended')
      return { memberId: input.memberId, state: 'suspended' as const }
    tx.update(workspaceMembers)
      .set({ state: 'suspended', deactivatedAt: now })
      .where(eq(workspaceMembers.id, input.memberId))
      .run()
    bumpAccessRevision(tx as unknown as LearningHubDB, input.workspaceId)
    writeAudit(tx as unknown as LearningHubDB, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'principal.suspended',
      target: input.memberId,
      oldValue: { state: principalStateOf(target) },
      newValue: { state: 'suspended' },
      at: now,
    })
    return { memberId: input.memberId, state: 'suspended' as const }
  })
}

/**
 * Restore a suspended principal (PRM-108 rule 6): back to active with the
 * grants it already had, because a suspension never removed any.
 */
export function restorePrincipal(
  input: { workspaceId: string; actorId: string; memberId: string },
  opts: { db?: LearningHubDB; now?: string } = {},
) {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return db.transaction((tx) => {
    requireCapability(
      tx as unknown as LearningHubDB,
      input.workspaceId,
      input.actorId,
      'members.remove',
    )
    const target = requireMember(tx as unknown as LearningHubDB, input.workspaceId, input.memberId)
    if (principalStateOf(target) === 'deleted') {
      throw new ValidationError('a deleted account is restored by inviting it again')
    }
    tx.update(workspaceMembers)
      .set({ state: 'active', deactivatedAt: null })
      .where(eq(workspaceMembers.id, input.memberId))
      .run()
    bumpAccessRevision(tx as unknown as LearningHubDB, input.workspaceId)
    writeAudit(tx as unknown as LearningHubDB, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'principal.restored',
      target: input.memberId,
      oldValue: { state: principalStateOf(target) },
      newValue: { state: 'active' },
      at: now,
    })
    return { memberId: input.memberId, state: 'active' as const }
  })
}

/** The page grants a principal holds, in the shape the merge decision reads. */
function grantsOf(tx: LearningHubDB, principalId: string): PrincipalGrant[] {
  return tx
    .select({ pageId: pageShareGrants.pageId, level: pageShareGrants.level })
    .from(pageShareGrants)
    .where(eq(pageShareGrants.principalId, principalId))
    .all()
    .map((row) => ({
      pageId: row.pageId,
      role:
        row.level === 'comment'
          ? ('commenter' as const)
          : row.level === 'view'
            ? ('viewer' as const)
            : ('editor' as const),
    }))
}

/**
 * Merge two principals (PRM-101 rules 4 and 5). The admin confirms against a
 * grant list, so the list's size is checked before anything moves; grants on
 * a page the other principal already holds a grant on refuse the merge
 * rather than picking a winner. The merged row becomes `deleted` — the
 * history keeps both ids, and every grant now names the surviving one.
 */
export function mergePrincipals(
  input: {
    workspaceId: string
    actorId: string
    fromId: string
    intoId: string
    /** How many grants the admin saw in the confirmation dialog. */
    listedGrantCount: number
  },
  opts: { db?: LearningHubDB; now?: string } = {},
) {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return db.transaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const actor = requireMember(handle, input.workspaceId, input.actorId)
    const from = requireMember(handle, input.workspaceId, input.fromId)
    const into = requireMember(handle, input.workspaceId, input.intoId)
    const decision = decidePrincipalMerge({
      actorRole: actor.role as never,
      from: { id: from.id, displayName: from.displayName, grants: grantsOf(handle, from.id) },
      into: { id: into.id, displayName: into.displayName, grants: grantsOf(handle, into.id) },
      listedGrantCount: input.listedGrantCount,
    })
    if (!decision.ok) {
      throw new MergeRefusedError(decision.reason, decision.conflictingPages ?? [])
    }
    const moved = decision.movedGrants
    for (const grant of moved) {
      if (grant.pageId === null) continue
      tx.update(pageShareGrants)
        .set({ principalId: into.id })
        .where(
          and(eq(pageShareGrants.pageId, grant.pageId), eq(pageShareGrants.principalId, from.id)),
        )
        .run()
    }
    tx.update(workspaceMembers)
      .set({ state: 'deleted', removedAt: now, deactivatedAt: now })
      .where(eq(workspaceMembers.id, from.id))
      .run()
    bumpAccessRevision(handle, input.workspaceId)
    writeAudit(handle, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'principal.merged',
      target: into.id,
      oldValue: { mergedFrom: from.id, displayName: from.displayName },
      newValue: { grantsMoved: moved.length },
      at: now,
    })
    return { intoId: into.id, fromId: from.id, grantsMoved: moved.length }
  })
}

/**
 * The audit rows for a workspace, newest first — used by the `Show removed`
 * toggle, which reads the history rather than a second member list
 * (PRM-104 rule 3).
 */
export function listRemovedPrincipals(
  workspaceId: string,
  opts: { db?: LearningHubDB } = {},
): PrincipalEntry[] {
  return listPrincipals(workspaceId, { ...opts, includeRemoved: true }).filter(
    (row) => row.state === 'deleted',
  )
}

/** Exported for tests: the audit rows a principal change wrote. */
export function principalAuditRows(workspaceId: string, opts: { db?: LearningHubDB } = {}) {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(workspaceAuditLog)
    .where(eq(workspaceAuditLog.workspaceId, workspaceId))
    .all()
}
