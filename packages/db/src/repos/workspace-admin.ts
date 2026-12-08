/**
 * Workspace tenancy and admin repository (bundle 9 slice 9g, spec
 * 15.4/15.12/15.14).
 *
 * Owns the tenant registry and every table the admin surface needs. The
 * decision rules stay in `@learning-hub/core/workspace`; this repo reads
 * rows, asks core, and writes the outcome — with the action and its audit
 * entry in ONE transaction, so the two can never drift apart (ADX-001
 * rule 10).
 *
 * Invariants kept here:
 * - a workspace never exists with zero owners (WCR-001 rule 1): creation
 *   writes the owner member in the creation transaction, and every role
 *   change, removal and transfer re-checks the owner count inside its own;
 * - a slug is unique across the service AND across live redirects (WCR-002
 *   rules 2 and 8): the availability check reads both tables, and creation
 *   reserves the slug inside the transaction so a race cannot create two;
 * - an invite token is stored only as a hash (INV-001 rule 8): the minted
 *   token is returned to the caller exactly once, for the email link;
 * - seat-affecting actions (accept, revoke, domain join) go through the one
 *   seat counter in core (ENT-004 rule 1), never a local re-count.
 */
import { and, asc, desc, eq, gt, isNotNull, isNull, lte, ne } from 'drizzle-orm'
import { bumpWorkspaceAccessRevision } from './workspace-access'
import { bumpEpoch, deleteWrapsForCustodian, rewrapOthersToEpoch } from './workspace-vault-epochs'
import { normalizeDomain } from '@learning-hub/core/admin/domains'
import {
  decideCustomRoleCreate,
  decideDomainJoin,
  decideDomainRegister,
  decideEmptyWorkspaceDelete,
  decideInviteAccept,
  decideInviteCreate,
  decideInviteExtend,
  decideInviteList,
  decideInviteResend,
  decideInviteRevoke,
  decideJoinSwitch,
  decideMemberRemoval,
  decideOwnershipTransfer,
  decideRoleChange,
  decideSelfDemotion,
  decideSetEndDate,
  decideSettingWrite,
  decideSlugChange,
  decideWorkspaceDeleteConfirm,
  decideWorkspaceDeleteSchedule,
  isWorkspaceEmpty,
  planWorkspaceCreation,
  normalizeHandle,
  validateHandle,
  resolveRoleCapabilities,
  roleCan,
  workspaceCreatedResponse,
  INVITE_TOKEN_PREFIX,
  type InviteListRow,
  type WorkspaceAuditAction,
} from '@learning-hub/core/workspace'
import { planReassignment, reassignmentSummary } from '@learning-hub/core/access/index'
import { countSeats, type SeatSubject } from '@learning-hub/core/plans'
import { limitsForPlan } from '@learning-hub/core/workspace'
import {
  canStartDeletion,
  type LegalHold,
  type Suspension,
  type SuspensionReason,
} from '@learning-hub/core/workspace/suspension'
import { checkGrantCeiling } from '@learning-hub/core/access/index'
import { sha256Hex } from '@learning-hub/core/crypto-sync'
import { getDb, type LearningHubDB } from '../client'
import {
  RateLimitedError,
  assertInviteSeat,
  evaluateInviteRateLimit,
  inviteHourWindow,
} from './invites'
import { ValidationError, refusalCodeFor } from '../review-service'
import { HandleTakenError } from './principal-errors'
import { getOwnerActorId } from './owner-auth'
import { liveMemberRow } from './seat-liveness'
import { appendAuditEvent, loadMemberCapabilities } from './workspace-audit-trail'
import {
  inviteMailEvents,
  limitWarningLedger,
  pageShareGrants,
  workspaceAuditLog,
  workspaceDeletions,
  workspaceDomains,
  workspaceInvites,
  workspaceLegalHolds,
  workspaceMembers,
  workspacePages,
  workspaceRoles,
  workspaceSettings,
  workspaceSlugRedirects,
  workspaceSuspensions,
  workspaceTerms,
  workspaceTermsAcceptances,
  workspaces,
  accessGrants,
} from '../schema'
import { revokeMemberSessions } from './member-sessions'
import { withTransaction } from '../transaction'

/** id helper: url-safe, unguessable enough for registry rows. */
function newId(): string {
  return crypto.randomUUID().replace(/-/g, '')
}

/** Mint an invite token and its stored hash (INV-001 rule 8: only the hash persists). */
function mintInviteToken(): { token: string; tokenHash: string } {
  const token = `${INVITE_TOKEN_PREFIX}${crypto.randomUUID().replace(/-/g, '')}${crypto.randomUUID().replace(/-/g, '')}`
  return { token, tokenHash: sha256Hex(token) }
}

function hashInviteToken(token: string): string {
  return sha256Hex(token)
}

/** Write one audit entry. Always called inside the change's transaction. */
export function writeAudit(
  tx: LearningHubDB,
  entry: {
    workspaceId: string
    actor: string
    action: WorkspaceAuditAction
    target: string
    oldValue?: unknown
    newValue?: unknown
    at?: string
  },
): void {
  appendAuditEvent(tx, {
    workspaceId: entry.workspaceId,
    actor: entry.actor,
    action: entry.action,
    target: entry.target,
    oldValue: entry.oldValue ?? null,
    newValue: entry.newValue ?? null,
    at: entry.at,
    // A system actor names the job it ran as (PRM-044 rule 4); the action is the job's name here.
    surfaceDetail: entry.actor === 'system' ? entry.action : undefined,
  })
}

/** Active owner count inside a transaction (the last-owner guards read this). */
function adminCountExcept(tx: LearningHubDB, workspaceId: string, exceptId: string): number {
  return tx
    .select({ id: workspaceMembers.id })
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, workspaceId),
        eq(workspaceMembers.role, 'admin'),
        eq(workspaceMembers.state, 'active'),
        isNull(workspaceMembers.removedAt),
        ne(workspaceMembers.id, exceptId),
      ),
    )
    .all().length
}

export function ownerCount(tx: LearningHubDB, workspaceId: string): number {
  return tx
    .select({ id: workspaceMembers.id })
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, workspaceId),
        eq(workspaceMembers.role, 'owner'),
        eq(workspaceMembers.state, 'active'),
        isNull(workspaceMembers.removedAt),
      ),
    )
    .all().length
}

/** Active admin count inside a transaction (PRM-104 rule 5: the last admin stays). */
export function adminCount(tx: LearningHubDB, workspaceId: string): number {
  return tx
    .select({ id: workspaceMembers.id })
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, workspaceId),
        eq(workspaceMembers.role, 'admin'),
        eq(workspaceMembers.state, 'active'),
        isNull(workspaceMembers.removedAt),
      ),
    )
    .all().length
}

function getMember(tx: LearningHubDB, workspaceId: string, memberId: string) {
  return tx
    .select()
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.id, memberId)))
    .get()
}

export function requireMember(tx: LearningHubDB, workspaceId: string, memberId: string) {
  const member = getMember(tx as unknown as LearningHubDB, workspaceId, memberId)
  if (!member) throw new ValidationError(`no member ${memberId} in workspace ${workspaceId}`)
  return member
}

/**
 * Capability gate: the actor must hold the capability through their role.
 *
 * The actor is resolved by `actor_id`, which is the column the product writes the person into: a
 * workspace the product creates gives the creator's row `id: newId()` and keeps the creator in
 * `actor_id` (`createWorkspace` below). `getMember` matches the row id, so resolving through it
 * found no row for the creator of a product-created workspace and every gate refused with
 * `no member <actorId>`. `memberRowForActor` is the same read `principalActive` makes, and it skips
 * a removed row so a dead row cannot shadow a live one. The row id still answers, for the callers
 * that hold a member id rather than an actor id, such as a key pinned to a member.
 */
export function requireCapability(
  tx: LearningHubDB,
  workspaceId: string,
  actorId: string,
  capability: Parameters<typeof roleCan>[1],
) {
  const actor =
    memberRowForActor(workspaceId, actorId, { db: tx as unknown as LearningHubDB }) ??
    getMember(tx as unknown as LearningHubDB, workspaceId, actorId)
  if (!actor) throw new ValidationError(`no member ${actorId} in workspace ${workspaceId}`)
  if (actor.state !== 'active')
    throw new ValidationError('a suspended or removed member cannot act')
  // The capability read takes a member row id, so it is given the row just resolved: passing the
  // actor id here would ask about a member id that does not exist and answer with no capabilities.
  // Built-in and custom roles resolve the same way (ADX-002): a custom role id is not a base role.
  const held = loadMemberCapabilities(workspaceId, actor.id, { db: tx }).capabilities
  if (!held.includes(capability)) {
    throw new ValidationError(`your role does not include "${capability}"`)
  }
  return actor
}

/**
 * PRM-102 rule 2: every write that changes who may do what bumps the workspace's access revision,
 * inside the same transaction as the write. A reader therefore cannot see the new role next to the
 * old revision and go on serving a cached answer for up to a minute.
 */
function bumpAccess(tx: unknown, workspaceId: string): void {
  bumpWorkspaceAccessRevision(workspaceId, { db: tx as LearningHubDB })
}

// ─── Creation (WCR-001/002/003) ─────────────────────────────────────────────

/**
 * Create a workspace in one transaction (WCR-001 rule 3): workspace row,
 * owner member, settings snapshot from the first-run defaults, slug
 * reservation and the audit entry — or nothing at all on any failure
 * (rule 10's test counts rows before and after a forced failure).
 */
export function createWorkspace(
  input: {
    name: string
    slug?: string
    creatorId: string
    creatorEmail: string
    creatorLanguage: string
  },
  opts: { db?: LearningHubDB; now?: string } = {},
) {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const windowStart = new Date(Date.parse(now) - 24 * 60 * 60 * 1000).toISOString()
  const recent = db
    .select({ createdAt: workspaces.createdAt })
    .from(workspaces)
    .where(and(eq(workspaces.createdBy, input.creatorId), gt(workspaces.createdAt, windowStart)))
    .all()
  const plan = planWorkspaceCreation({
    name: input.name,
    slug: input.slug,
    creator: { id: input.creatorId, language: input.creatorLanguage },
    now,
    recentCreationsByCreator: recent,
  })
  if (!plan.ok) throw new ValidationError(plan.reason)
  if (!isSlugAvailable(plan.slug, now, db)) {
    throw new ValidationError(`the slug "${plan.slug}" is taken; choose another`)
  }
  return withTransaction((tx) => {
    const workspaceId = newId()
    tx.insert(workspaces)
      .values({
        id: workspaceId,
        name: plan.name,
        slug: plan.slug,
        planId: plan.defaults.planId,
        createdBy: input.creatorId,
        createdWith: plan.defaults as unknown as Record<string, unknown>,
        createdAt: now,
      })
      .run()
    // Exactly one owner, in the same transaction (rule 1): the workspace
    // cannot exist for even one request with zero owners.
    tx.insert(workspaceMembers)
      .values({
        id: newId(),
        workspaceId,
        email: input.creatorEmail,
        displayName: input.creatorEmail,
        role: 'owner',
        state: 'active',
        joinedAt: now,
        actorId: input.creatorId,
        updatedAt: Date.now(),
      })
      .run()
    // The defaults land as settings rows, so a later default change provably
    // affects new workspaces only (WCR-003 rule 7).
    tx.insert(workspaceSettings)
      .values(
        Object.entries(plan.defaults)
          .filter(([key]) => key !== 'planId')
          .map(([key, value]) => ({
            workspaceId,
            key,
            value,
            updatedAt: now,
            updatedBy: input.creatorId,
          })),
      )
      .run()
    writeAudit(tx as unknown as LearningHubDB, {
      workspaceId,
      actor: input.creatorId,
      action: 'workspace.created',
      target: workspaceId,
      newValue: { name: plan.name, slug: plan.slug },
      at: now,
    })
    return workspaceCreatedResponse({ workspaceId, slug: plan.slug })
  }, db)
}

/**
 * A slug is available only when no workspace holds it AND no live redirect
 * keeps it for an old link (WCR-002 rules 2 and 8).
 */
export function isSlugAvailable(
  slug: string,
  now: string = new Date().toISOString(),
  db: LearningHubDB = getDb(),
): boolean {
  const held = db
    .select({ id: workspaces.id })
    .from(workspaces)
    .where(eq(workspaces.slug, slug))
    .get()
  if (held) return false
  const redirect = db
    .select({ oldSlug: workspaceSlugRedirects.oldSlug })
    .from(workspaceSlugRedirects)
    .where(and(eq(workspaceSlugRedirects.oldSlug, slug), gt(workspaceSlugRedirects.until, now)))
    .get()
  return !redirect
}

/** Change a slug (WCR-002 rules 5, 6, 8): one free change in the window, then a live redirect from the old one. */
export function changeWorkspaceSlug(
  input: { workspaceId: string; newSlug: string; actorId: string },
  opts: { db?: LearningHubDB; now?: string } = {},
) {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    requireCapability(
      tx as unknown as LearningHubDB,
      input.workspaceId,
      input.actorId,
      'settings.workspace',
    )
    const ws = tx.select().from(workspaces).where(eq(workspaces.id, input.workspaceId)).get()
    if (!ws) throw new ValidationError(`no workspace ${input.workspaceId}`)
    // A suspended or held workspace cannot be renamed: the name is part of what the hold preserves.
    assertSlugChangeMayProceed(tx as unknown as LearningHubDB, input.workspaceId)
    const decision = decideSlugChange({
      createdAt: ws.createdAt,
      priorChanges: ws.slugChangeCount,
      now,
    })
    if (!decision.allowed) throw new ValidationError(decision.reason ?? 'slug change refused')
    if (!isSlugAvailable(input.newSlug, now, tx as unknown as LearningHubDB)) {
      throw new ValidationError(`the slug "${input.newSlug}" is taken; choose another`)
    }
    tx.update(workspaces)
      .set({ slug: input.newSlug, slugChangeCount: ws.slugChangeCount + 1 })
      .where(eq(workspaces.id, input.workspaceId))
      .run()
    tx.insert(workspaceSlugRedirects)
      .values({ oldSlug: ws.slug, workspaceId: ws.id, until: decision.redirectUntil! })
      .run()
    writeAudit(tx as unknown as LearningHubDB, {
      workspaceId: ws.id,
      actor: input.actorId,
      action: 'workspace.slug.changed',
      target: ws.id,
      oldValue: ws.slug,
      newValue: input.newSlug,
      at: now,
    })
    return { slug: input.newSlug, redirectFrom: ws.slug, redirectUntil: decision.redirectUntil }
  }, db)
}

// ─── Members (ADX-001/003/004) ──────────────────────────────────────────────

/**
 * The account actor a member row may be assumed by: `undefined` when there is no live row in the
 * workspace (no row at all, or a row that was removed or suspended), `null` when the row has no
 * actor id (no session can act as it).
 */
export function memberActorId(
  workspaceId: string,
  memberId: string,
  opts: { db?: LearningHubDB } = {},
): string | null | undefined {
  const db = opts.db ?? getDb()
  const row = db
    .select({ actorId: workspaceMembers.actorId })
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, workspaceId),
        eq(workspaceMembers.id, memberId),
        // A removed or suspended row is not a seat a member claim may be made as (#8305).
        liveMemberRow(),
      ),
    )
    .get()
  return row === undefined ? undefined : row.actorId
}

/**
 * The member row a session acts as, or null (spec 11 PRM-102).
 *
 * `listMembers` drops `actorId` on purpose - it is a server-side link, not list content - so the
 * access route cannot find itself in that list. This is the read it needs: which row is this
 * person, with the role, the state and the `updated_at` the access cache is keyed by. A removed row
 * is not a row you can act as, so it answers null: the caller has no seat, which is rule 4's
 * "signed out on the next request" rather than a role read from a cache.
 */
export function memberRowForActor(
  workspaceId: string,
  actorId: string,
  opts: { db?: LearningHubDB } = {},
) {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, workspaceId),
        eq(workspaceMembers.actorId, actorId),
        isNull(workspaceMembers.removedAt),
      ),
    )
    .get()
  return row ?? null
}

/**
 * The workspaces a person holds a seat in, oldest membership first.
 *
 * Billing belongs to a workspace someone is a member of, and a client that guessed the id from a
 * page workspace would land on a workspace with no member row and be refused for the wrong reason.
 * This is the read the billing screen uses to find the workspace it should show: the caller's own
 * seats, never a list of workspaces.
 */
export function memberWorkspaces(
  actorId: string,
  opts: { db?: LearningHubDB } = {},
): { workspaceId: string; role: string }[] {
  const db = opts.db ?? getDb()
  // The install owner acts in every workspace the gate admits, and `principalActive` grants them one
  // whatever their own seat row says (#7089), so their scope must not disappear because a seat row
  // lapsed. Everyone else gets the one liveness rule (#8305).
  const seat =
    actorId === getOwnerActorId({ db }) ? isNull(workspaceMembers.removedAt) : liveMemberRow()
  return db
    .select({ workspaceId: workspaceMembers.workspaceId, role: workspaceMembers.role })
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.actorId, actorId), seat))
    .orderBy(asc(workspaceMembers.joinedAt))
    .all()
}

/**
 * Every live workspace, newest last, for a screen that answers to the install owner rather than to a
 * seat. `GET /api/me` falls back to this when the caller holds no seat: the owner's reach is
 * install-wide, so their own seat list is empty and the account screen still has to name something.
 */
export function listWorkspacesForAdmin(
  opts: { db?: LearningHubDB } = {},
): { id: string; name: string }[] {
  const db = opts.db ?? getDb()
  return db
    .select({ id: workspaces.id, name: workspaces.name })
    .from(workspaces)
    .orderBy(asc(workspaces.name))
    .all()
}

/** The member list (ADX-001): role, state, last activity DATE, pending invite, seat flag. */ export function listMembers(
  workspaceId: string,
  opts: { db?: LearningHubDB } = {},
) {
  const db = opts.db ?? getDb()
  const members = db
    .select()
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.workspaceId, workspaceId), isNull(workspaceMembers.removedAt)))
    .all()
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
  const subjects: SeatSubject[] = members.map((m) => ({
    id: m.id,
    role: m.role,
    guest: false,
    inviteAccepted: m.state !== 'invited',
    suspended: m.state === 'suspended',
    removed: false,
  }))
  const seatMap = new Map(countSeats(subjects).breakdown.map((row) => [row.id, row.counts]))
  return members.map(({ actorId: _actorId, ...m }) => ({
    ...m,
    countsAsSeat: seatMap.get(m.id) ?? false,
    // Project to the PendingInviteRow summary the list type promises: id,
    // email, role and invitedAt only, never the token hash or internals.
    pendingInvite:
      invites
        .filter((i) => i.email === m.email)
        .map((i) => ({ id: i.id, email: i.email, role: i.role, invitedAt: i.createdAt }))[0] ??
      null,
  }))
}

/**
 * The people a pairing can name: one row per person, keyed by the actor id a pairing stores.
 *
 * `listMembers` drops `actorId` on purpose - it is a server-side link, not list content - so the
 * admin list cannot answer this. And a pairing is between **people**, not seats: an account holding
 * two seats in one workspace is one person here, which is why this dedupes by actor rather than
 * returning a row per seat. A seat with no actor id is a seat nobody can act as, so it is not a
 * person a pairing can reach.
 */
export function pairingRoster(
  workspaceId: string,
  opts: { db?: LearningHubDB } = {},
): { actorId: string; displayName: string }[] {
  const db = opts.db ?? getDb()
  const rows = db
    .select({ actorId: workspaceMembers.actorId, displayName: workspaceMembers.displayName })
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, workspaceId),
        eq(workspaceMembers.state, 'active'),
        liveMemberRow(),
      ),
    )
    .all()
  const byActor = new Map<string, string>()
  for (const row of rows) {
    if (row.actorId === null) continue
    if (!byActor.has(row.actorId)) byActor.set(row.actorId, row.displayName)
  }
  return [...byActor.entries()]
    .map(([actorId, displayName]) => ({ actorId, displayName }))
    .sort((a, b) => a.displayName.localeCompare(b.displayName))
}

/**
 * MXP-001's sweep: end the live sessions of every member whose end date has arrived.
 *
 * The gate already refuses a lapsed member on their next request, so this is not what makes the
 * lapse hold - it is what stops a session that was already live from being presentable at all,
 * and it is idempotent: a member with no live session writes nothing. There is no job runner in
 * this tree, so it runs where a person is already looking at members (the admin members read),
 * and it is exported so a job can call it when one exists.
 *
 * The member row stays: this ends access, it does not remove anyone. Removing a member is ADX-003
 * and keeps their work under that rule; a lapse is a date passing.
 */
export function sweepLapsedMembers(opts: { db?: LearningHubDB; now?: string } = {}) {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const today = now.slice(0, 10)
  return withTransaction((tx) => {
    const due = tx
      .select()
      .from(workspaceMembers)
      .where(
        and(
          isNull(workspaceMembers.removedAt),
          isNotNull(workspaceMembers.endsAt),
          lte(workspaceMembers.endsAt, today),
        ),
      )
      .all()
    const ended: Array<{ memberId: string; workspaceId: string; sessionsEnded: number }> = []
    for (const member of due) {
      if (member.actorId === null) continue
      const sessionsEnded = revokeMemberSessions(
        { workspaceId: member.workspaceId, actorId: member.actorId },
        { db: tx as unknown as LearningHubDB, now: Date.parse(now) },
      )
      if (sessionsEnded === 0) continue
      writeAudit(tx as unknown as LearningHubDB, {
        workspaceId: member.workspaceId,
        actor: 'system',
        action: 'workspace.access.changed',
        target: member.id,
        oldValue: { endsAt: member.endsAt },
        newValue: { cause: 'end-date', sessionsEnded },
        at: now,
      })
      ended.push({ memberId: member.id, workspaceId: member.workspaceId, sessionsEnded })
    }
    return ended
  }, db)
}

/** Change a member's role (ADX-001 rules 4 and 6): never your own, never the last owner. */
export function changeMemberRole(
  input: {
    workspaceId: string
    actorId: string
    memberId: string
    newRole: string
    /** PRM-105 rule 1: an open ownership transfer freezes the owner's own role. */
    transferPending?: boolean
  },
  opts: { db?: LearningHubDB; now?: string } = {},
) {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    const actor = requireCapability(
      tx as unknown as LearningHubDB,
      input.workspaceId,
      input.actorId,
      'members.role',
    )
    const target = requireMember(tx as unknown as LearningHubDB, input.workspaceId, input.memberId)
    const decision = decideRoleChange({
      actor: { ...actor, lastActivityDate: actor.lastActivityDate, joinedAt: actor.joinedAt },
      target: { ...target, lastActivityDate: target.lastActivityDate, joinedAt: target.joinedAt },
      newRole: input.newRole,
      ownerCount: ownerCount(tx as unknown as LearningHubDB, input.workspaceId),
      otherAdminCount: adminCountExcept(
        tx as unknown as LearningHubDB,
        input.workspaceId,
        input.memberId,
      ),
    })
    if (!decision.ok) throw new ValidationError(decision.reason, refusalCodeFor(decision.reason))
    // PRM-105: lowering your OWN role has two extra guards the plain role change
    // does not carry — the last admin cannot step down, and an open ownership
    // transfer freezes the owner's role. The audit names the self case so the
    // log can tell "an admin demoted someone" from "an admin demoted themselves".
    const selfDemotion =
      input.actorId === input.memberId
        ? decideSelfDemotion({
            actorId: input.actorId,
            targetId: input.memberId,
            currentRole: target.role,
            newRole: input.newRole,
            adminCount: adminCount(tx as unknown as LearningHubDB, input.workspaceId),
            ownerCount: ownerCount(tx as unknown as LearningHubDB, input.workspaceId),
            transferPending: input.transferPending ?? false,
          })
        : null
    if (selfDemotion && !selfDemotion.ok)
      throw new ValidationError(selfDemotion.reason, refusalCodeFor(selfDemotion.reason))
    // PRM-107: nobody grants above their own role, and the owner role never
    // moves through a role change (it moves through a transfer).
    const ceiling = checkGrantCeiling({
      actorRole: actor.role as never,
      actorCapabilities: resolveRoleCapabilities({ baseRole: actor.role as never }) as string[],
      actorIsServiceToken: false,
      targetRole: input.newRole as never,
      existingRole: target.role as never,
    })
    if (!ceiling.ok) {
      writeAudit(tx as unknown as LearningHubDB, {
        workspaceId: input.workspaceId,
        actor: input.actorId,
        action: 'grant.refused',
        target: input.memberId,
        newValue: { reason: ceiling.reason, role: input.newRole },
        at: now,
      })
      throw new ValidationError(
        ceiling.reason === 'grant_ceiling'
          ? `you can grant up to ${actor.role}, not ${input.newRole}`
          : ceiling.reason === 'owner_not_grantable'
            ? 'ownership moves by transfer, not by a role change'
            : 'your role cannot change roles',
      )
    }
    tx.update(workspaceMembers)
      .set({ role: input.newRole, updatedAt: Date.now() })
      .where(eq(workspaceMembers.id, input.memberId))
      .run()
    bumpAccess(tx, input.workspaceId)
    writeAudit(tx as unknown as LearningHubDB, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: decision.audit.action,
      target: input.memberId,
      oldValue: decision.audit.oldRole,
      newValue: decision.audit.newRole,
      at: now,
    })
    return { memberId: input.memberId, role: input.newRole }
  }, db)
}

/**
 * Set, extend or shorten a member's end date (MXP-001, spec 15.107).
 *
 * The rules are core's (`decideSetEndDate`): owner only, a future calendar day, and never the last
 * owner. The date and its audit entry write in ONE transaction like every other admin act here, so
 * a change can never exist without the line that records it. Shortening warns the member; that is
 * the decision's `warnsMember`, and the panel says so before the write.
 */
export function setMemberEndDate(
  input: {
    workspaceId: string
    actorId: string
    memberId: string
    /** The new end date, `YYYY-MM-DD`. */
    endsAt: string
    /** The day the decision is made, `YYYY-MM-DD`; defaults to today in UTC. */
    today?: string
  },
  opts: { db?: LearningHubDB; now?: string } = {},
) {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    const actor = requireCapability(
      tx as unknown as LearningHubDB,
      input.workspaceId,
      input.actorId,
      'members.role',
    )
    const target = requireMember(tx as unknown as LearningHubDB, input.workspaceId, input.memberId)
    const decision = decideSetEndDate({
      actorIsOwner: actor.role === 'owner',
      targetIsOwner: target.role === 'owner',
      ownerCount: ownerCount(tx as unknown as LearningHubDB, input.workspaceId),
      targetEndsAt: target.endsAt ?? null,
      nextEndsAt: input.endsAt,
      today: input.today ?? now.slice(0, 10),
    })
    if (!decision.ok) throw new ValidationError(decision.reason)
    tx.update(workspaceMembers)
      .set({ endsAt: decision.endsAt, updatedAt: Date.now() })
      .where(eq(workspaceMembers.id, input.memberId))
      .run()
    bumpAccess(tx, input.workspaceId)
    // MXP-001: the date ends access at the gate (owner-auth `principalActive`), and the sessions
    // that were live when it was set end here, in the same transaction, so a session issued
    // before the date cannot outlive it. A member row with no actor holds no sessions.
    const sessionsEnded =
      target.actorId === null
        ? 0
        : revokeMemberSessions(
            { workspaceId: input.workspaceId, actorId: target.actorId },
            { db: tx as unknown as LearningHubDB, now: Date.parse(now) },
          )
    writeAudit(tx as unknown as LearningHubDB, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: decision.audit.action,
      target: input.memberId,
      oldValue: decision.audit.from,
      newValue: {
        to: decision.audit.to,
        change: decision.change,
        cause: decision.audit.cause,
        sessionsEnded,
      },
      at: now,
    })
    return {
      memberId: input.memberId,
      endsAt: decision.endsAt,
      change: decision.change,
      warnsMember: decision.warnsMember,
      warnings: decision.warnings,
      audit: decision.audit,
      sessionsEnded,
    }
  }, db)
}

/**
 * Remove a member (ADX-003). The branch decides where their private pages
 * go; the actual page moving belongs to the pages bundle (its tables own
 * page rows), so this slice marks the removal with its branch and records
 * the audit — page-side wiring is documented in the PR as follow-up.
 */
export function removeMember(
  input: {
    workspaceId: string
    actorId: string
    memberId: string
    branch: 'transfer' | 'archive' | 'delete' | null
    transferRecipientId?: string
    /** PRM-103: the principal that takes over the member's content. */
    reassignTo?: string
  },
  opts: { db?: LearningHubDB; now?: string } = {},
) {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    const actor = requireCapability(
      tx as unknown as LearningHubDB,
      input.workspaceId,
      input.actorId,
      'members.remove',
    )
    const target = requireMember(tx as unknown as LearningHubDB, input.workspaceId, input.memberId)
    const recipient = input.transferRecipientId
      ? getMember(tx as unknown as LearningHubDB, input.workspaceId, input.transferRecipientId)
      : undefined
    const decision = decideMemberRemoval({
      actor: { ...actor, lastActivityDate: actor.lastActivityDate, joinedAt: actor.joinedAt },
      target: { ...target, lastActivityDate: target.lastActivityDate, joinedAt: target.joinedAt },
      branch: input.branch,
      // PRM-103's target IS the transfer recipient: one principal takes over the
      // member's content, and the transfer branch needs that name to be valid.
      transferRecipientId: input.transferRecipientId ?? input.reassignTo,
      ownerCount: ownerCount(tx as unknown as LearningHubDB, input.workspaceId),
      recipientIsMember: recipient ? !recipient.removedAt : undefined,
    })
    if (!decision.ok) throw new ValidationError(decision.reason, refusalCodeFor(decision.reason))
    // PRM-104 rule 5: the last admin cannot be removed, and the owner never can.
    if (
      target.role === 'admin' &&
      adminCount(tx as unknown as LearningHubDB, input.workspaceId) <= 1
    ) {
      throw new ValidationError(
        'this is the last admin; another admin must stay to restore access',
        refusalCodeFor('this is the last admin; another admin must stay to restore access'),
      )
    }
    // PRM-103: their content moves in the SAME transaction as the removal, so a
    // failure leaves nobody's pages owned by a principal without access. The
    // target defaults to the transfer recipient when the branch is transfer.
    const reassignTarget = input.reassignTo ?? input.transferRecipientId ?? null
    const owned = tx
      .select({ id: workspacePages.id })
      .from(workspacePages)
      .where(
        and(
          eq(workspacePages.workspaceId, input.workspaceId),
          eq(workspacePages.ownerPrincipalId, input.memberId),
        ),
      )
      .all()
    // A member who owns nothing has nothing to move, so the target gate (rule 1)
    // has nothing to refuse; the dialog still requires one.
    let reassigned: Record<string, number> = { pages: 0, decks: 0, courses: 0, blocked: 0 }
    if (owned.length > 0) {
      const plan = planReassignment({
        removedPrincipalId: input.memberId,
        targetPrincipalId: reassignTarget,
        candidates: owned.map((row) => ({ kind: 'pages' as const, id: row.id })),
      })
      if (!plan.ok) throw new ValidationError(plan.reason)
      for (const move of plan.plan.moves) {
        tx.update(workspacePages)
          .set({ ownerPrincipalId: reassignTarget, updatedAt: Date.parse(now) })
          .where(eq(workspacePages.id, move.id))
          .run()
      }
      reassigned = reassignmentSummary(plan.plan)
    }
    tx.update(workspaceMembers)
      .set({
        removedAt: now,
        removalBranch: input.branch,
        state: 'deleted',
        deactivatedAt: now,
        updatedAt: Date.now(),
      })
      .where(eq(workspaceMembers.id, input.memberId))
      .run()
    // PRM-104 rule 2: pending invites for the address go in the same transaction,
    // so a removed person cannot join through a link that was already sent.
    const revokedInvites = tx
      .select({ id: workspaceInvites.id })
      .from(workspaceInvites)
      .where(
        and(
          eq(workspaceInvites.workspaceId, input.workspaceId),
          eq(workspaceInvites.email, target.email),
          isNull(workspaceInvites.acceptedAt),
          isNull(workspaceInvites.revokedAt),
        ),
      )
      .all()
    if (revokedInvites.length > 0) {
      tx.update(workspaceInvites)
        .set({ revokedAt: now })
        .where(
          and(
            eq(workspaceInvites.workspaceId, input.workspaceId),
            eq(workspaceInvites.email, target.email),
            isNull(workspaceInvites.acceptedAt),
            isNull(workspaceInvites.revokedAt),
          ),
        )
        .run()
    }
    // PRM-104 rule 2: the person's page grants go in the same transaction, so a rejoin starts
    // from no access. Their audit events stay.
    tx.delete(accessGrants)
      .where(
        and(
          eq(accessGrants.workspaceId, input.workspaceId),
          eq(accessGrants.principalKind, 'user'),
          eq(accessGrants.principalId, input.memberId),
        ),
      )
      .run()
    // PRM-102 rule 4: the removal is immediate for authentication, so the revision moves too.
    // A removed member's sessions stop being accepted at all, not one seat check at a time.
    // The count is kept: the removal route reported `sessionsRevoked: 0` for every removal because
    // it counted a second pass keyed by the member ROW id, while sessions are keyed by the account
    // actor this call uses (#8312).
    const sessionsRevoked = target.actorId
      ? revokeMemberSessions(
          { workspaceId: input.workspaceId, actorId: target.actorId },
          { db: tx as unknown as LearningHubDB, now: Date.parse(now) },
        )
      : 0
    // ENC-294: a removal revokes vault access, in this transaction. The epoch moves, the removed
    // person's key wraps are deleted, and everyone who stays is moved onto the new epoch, so nothing
    // written from here on opens with a wrap the removed person still holds. The workspace key itself
    // is not rotated here: that stays a separate, approved decision (key-rotation.ts).
    const vaultTx = { db: tx as unknown as LearningHubDB }
    const vault = bumpEpoch(
      {
        workspaceId: input.workspaceId,
        actorId: input.actorId,
        reason: 'member_removed',
        subjectId: input.memberId,
        at: now,
      },
      vaultTx,
    )
    const keyWrapsDeleted = deleteWrapsForCustodian(
      { workspaceId: input.workspaceId, custodianId: input.memberId },
      vaultTx,
    )
    const keyWrapsRewrapped = rewrapOthersToEpoch(
      { workspaceId: input.workspaceId, removedCustodianId: input.memberId, epoch: vault.epoch },
      vaultTx,
    )
    bumpAccess(tx, input.workspaceId)
    writeAudit(tx as unknown as LearningHubDB, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'member.removed',
      target: input.memberId,
      oldValue: { role: target.role, state: target.state },
      newValue: {
        branch: input.branch,
        transferRecipientId: input.transferRecipientId ?? null,
        // Rule 5: counts per content type, never every id.
        reassigned,
        reassignTo: reassignTarget,
        blocked: reassigned.blocked,
        invitesRevoked: revokedInvites.length,
        vaultEpoch: vault.epoch,
        keyWrapsDeleted,
        keyWrapsRewrapped,
      },
      at: now,
    })
    return {
      memberId: input.memberId,
      branch: input.branch,
      reassigned,
      invitesRevoked: revokedInvites.length,
      // The removed person's account id, so the caller can end the sessions that name no
      // workspace - the half `revokeMemberSessions` above does not reach (#8312).
      removedActorId: target.actorId ?? null,
      sessionsRevoked,
      vaultEpoch: vault.epoch,
      keyWrapsDeleted,
      keyWrapsRewrapped,
    }
  }, db)
}

/**
 * Transfer ownership (ADX-004): promote and demote in one transaction, then
 * VERIFY the post-state inside it (rule 10) — a failure rolls both writes
 * back and the old owner stays in place.
 */
export function transferOwnership(
  input: { workspaceId: string; actorId: string; newOwnerId: string; oldOwnerNewRole: string },
  opts: { db?: LearningHubDB; now?: string } = {},
) {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    const actor = requireCapability(
      tx as unknown as LearningHubDB,
      input.workspaceId,
      input.actorId,
      'danger.transfer-ownership',
    )
    const target = requireMember(
      tx as unknown as LearningHubDB,
      input.workspaceId,
      input.newOwnerId,
    )
    const activeCount = tx
      .select({ id: workspaceMembers.id })
      .from(workspaceMembers)
      .where(
        and(
          eq(workspaceMembers.workspaceId, input.workspaceId),
          eq(workspaceMembers.state, 'active'),
          isNull(workspaceMembers.removedAt),
        ),
      )
      .all().length
    const decision = decideOwnershipTransfer({
      actor: { ...actor, lastActivityDate: actor.lastActivityDate, joinedAt: actor.joinedAt },
      target: { ...target, lastActivityDate: target.lastActivityDate, joinedAt: target.joinedAt },
      oldOwnerNewRole: input.oldOwnerNewRole,
      activeMemberCount: activeCount,
    })
    if (!decision.ok) throw new ValidationError(decision.reason)
    tx.update(workspaceMembers)
      .set({ role: 'owner', updatedAt: Date.now() })
      .where(eq(workspaceMembers.id, input.newOwnerId))
      .run()
    tx.update(workspaceMembers)
      .set({ role: input.oldOwnerNewRole, updatedAt: Date.now() })
      .where(eq(workspaceMembers.id, input.actorId))
      .run()
    bumpAccess(tx, input.workspaceId)
    // Rule 10: verify the post-state in the same transaction; a bad state
    // throws and rolls both writes back, leaving the old owner in place.
    if (ownerCount(tx as unknown as LearningHubDB, input.workspaceId) < 1) {
      throw new ValidationError('transfer would leave the workspace without an owner; rolled back')
    }
    writeAudit(tx as unknown as LearningHubDB, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'workspace.owner.changed',
      target: input.newOwnerId,
      oldValue: { owner: decision.audit.oldOwner.id, role: input.oldOwnerNewRole },
      newValue: { owner: decision.audit.newOwner.id },
      at: now,
    })
    return { newOwnerId: input.newOwnerId, oldOwnerNewRole: input.oldOwnerNewRole }
  }, db)
}

// ─── Custom roles (ADX-002) ─────────────────────────────────────────────────

export function listCustomRoles(workspaceId: string, opts: { db?: LearningHubDB } = {}) {
  const db = opts.db ?? getDb()
  return db.select().from(workspaceRoles).where(eq(workspaceRoles.workspaceId, workspaceId)).all()
}

export function createCustomRole(
  input: {
    workspaceId: string
    actorId: string
    name: string
    baseRole: string
    capabilities: string[]
  },
  opts: { db?: LearningHubDB; now?: string } = {},
) {
  const db = opts.db ?? getDb()
  return withTransaction((tx) => {
    const actor = requireCapability(
      tx as unknown as LearningHubDB,
      input.workspaceId,
      input.actorId,
      'settings.roles',
    )
    const existing = listCustomRoles(input.workspaceId, { db: tx as unknown as LearningHubDB })
    // The creator's own effective set caps the custom role (rule 2).
    const decision = decideCustomRoleCreate({
      name: input.name,
      baseRole: input.baseRole,
      capabilities: input.capabilities,
      creatorCapabilities: [...resolveRoleCapabilities({ baseRole: actor.role as never })],
      existingNames: existing.map((r) => r.name),
    })
    if (!decision.ok) throw new ValidationError(decision.reason)
    const id = newId()
    tx.insert(workspaceRoles)
      .values({
        id,
        workspaceId: input.workspaceId,
        name: input.name.trim(),
        baseRole: input.baseRole,
        capabilities: input.capabilities,
        createdBy: input.actorId,
      })
      .run()
    writeAudit(tx as unknown as LearningHubDB, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'role.created',
      target: id,
      newValue: { name: input.name, baseRole: input.baseRole, capabilities: input.capabilities },
      at: opts.now ?? new Date().toISOString(),
    })
    return { id, name: input.name.trim() }
  }, db)
}

// ─── Settings (ADX-005) ─────────────────────────────────────────────────────

export function getWorkspaceSettings(workspaceId: string, opts: { db?: LearningHubDB } = {}) {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(workspaceSettings)
    .where(eq(workspaceSettings.workspaceId, workspaceId))
    .all()
}

/**
 * Write one setting (ADX-005): typed validation, plan gate, retention
 * shortening needs the confirmation the core decision asks for, and every
 * write is audited with old and new values (rule 2).
 */
export function setWorkspaceSetting(
  input: { workspaceId: string; actorId: string; key: string; value: unknown; confirmed?: boolean },
  opts: { db?: LearningHubDB; now?: string } = {},
) {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    const settingActor = requireCapability(
      tx as unknown as LearningHubDB,
      input.workspaceId,
      input.actorId,
      'settings.workspace',
    )
    // PRM-039 rule 1: read auditing changes what people expect, so only an owner turns it on or off.
    if (input.key === 'auditReads' && settingActor.role !== 'owner') {
      throw new ValidationError('only the workspace owner can change read auditing')
    }
    const ws = tx.select().from(workspaces).where(eq(workspaces.id, input.workspaceId)).get()
    if (!ws) throw new ValidationError(`no workspace ${input.workspaceId}`)
    const current = tx
      .select()
      .from(workspaceSettings)
      .where(
        and(
          eq(workspaceSettings.workspaceId, input.workspaceId),
          eq(workspaceSettings.key, input.key),
        ),
      )
      .get()
    const decision = decideSettingWrite({
      key: input.key,
      value: input.value,
      currentValue: current?.value,
      planId: ws.planId,
    })
    if (!decision.allowed) throw new ValidationError(decision.reason ?? 'setting write refused')
    if (decision.needsConfirmation && !input.confirmed) {
      throw new ValidationError(
        `shortening "${input.key}" deletes data at the next retention run; confirm with the named consequences`,
      )
    }
    tx.insert(workspaceSettings)
      .values({
        workspaceId: input.workspaceId,
        key: input.key,
        value: input.value,
        updatedAt: now,
        updatedBy: input.actorId,
      })
      .onConflictDoUpdate({
        target: [workspaceSettings.workspaceId, workspaceSettings.key],
        set: { value: input.value, updatedAt: now, updatedBy: input.actorId },
      })
      .run()
    writeAudit(tx as unknown as LearningHubDB, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'workspace.settings.changed',
      target: input.key,
      oldValue: current?.value ?? null,
      newValue: input.value,
      at: now,
    })
    if (input.key === 'auditReads' && input.value === true && current?.value !== true) {
      writeAudit(tx as unknown as LearningHubDB, {
        workspaceId: input.workspaceId,
        actor: input.actorId,
        action: 'audit.reads_enabled',
        target: input.workspaceId,
        oldValue: current?.value ?? false,
        newValue: true,
        at: now,
      })
    }
    return { key: input.key, value: input.value }
  }, db)
}

// ─── Workspace delete (ADX-006, WCR-004) ────────────────────────────────────

/**
 * SUS-001 rule 7 and SUS-002, asked by every path that starts or completes a delete.
 *
 * "May start" has one definition, `canStartDeletion` in `core/workspace/suspension`: no suspension
 * and no hold. The three delete paths - the one-step empty delete, the schedule, and the
 * confirmation of a schedule made earlier - read the two rows here and ask it before writing
 * anything, so a suspended workspace or one on a legal hold cannot be deleted by any entry point.
 *
 * The rows are read in this file rather than through `workspace-rules.ts`, which imports this file.
 * SUS-002 rule 5 keeps the authority reference out of the message: the operator's view carries it,
 * the owner's does not.
 *
 * One of the two states that block a delete cannot happen in this tree yet: nothing writes a hold
 * row, so the hold half of `canStartDeletion` is unreachable in production and the suspension half
 * is the only one that can fire. `LEGAL_HOLD_HAS_WRITER` in `core/workspace/suspension` is where
 * that fact is written down; the guards keep the hold arm because a row seeded by a test must still
 * be refused with the state it is in.
 *
 * The two rows are read in one place so every refusal that needs them asks the same question.
 */
function readSuspensionState(
  tx: LearningHubDB,
  workspaceId: string,
): { suspension: Suspension | null; hold: LegalHold | null } {
  const suspensionRow = tx
    .select()
    .from(workspaceSuspensions)
    .where(eq(workspaceSuspensions.workspaceId, workspaceId))
    .get()
  // A hold names one workspace or the install (#6371): the workspace's own row is the specific
  // answer, and the install's row covers a workspace that has none of its own.
  const ownHold = tx
    .select()
    .from(workspaceLegalHolds)
    .where(eq(workspaceLegalHolds.workspaceId, workspaceId))
    .get()
  const holdRow =
    ownHold ??
    tx.select().from(workspaceLegalHolds).where(isNull(workspaceLegalHolds.workspaceId)).get()
  const suspension: Suspension | null = suspensionRow
    ? {
        reason: suspensionRow.reason as SuspensionReason,
        sinceMs: suspensionRow.sinceMs,
        endsAtMs: suspensionRow.endsAtMs,
      }
    : null
  const hold: LegalHold | null = holdRow
    ? {
        authorityRef: holdRow.authorityRef,
        endsAtMs: holdRow.endsAtMs,
        openEnded: holdRow.openEnded,
        sinceMs: holdRow.sinceMs,
      }
    : null
  return { suspension, hold }
}

function assertDeletionMayStart(tx: LearningHubDB, workspaceId: string): void {
  const { suspension, hold } = readSuspensionState(tx, workspaceId)
  if (!canStartDeletion(suspension, hold)) {
    throw new ValidationError(
      hold
        ? 'a legal hold is in force, so this workspace cannot be deleted until the hold is lifted'
        : 'this workspace is suspended, so it cannot be deleted until the suspension is lifted',
    )
  }
}

/**
 * SUS-001 rule 7 for the one admin write that is not a delete: a rename.
 *
 * The question is the same one the deletion paths ask - is there a suspension or a hold - and it is
 * asked through the same `canStartDeletion`, whose definition is the state (no suspension, no hold)
 * rather than the operation, so the two cannot drift into different notions of "may this workspace
 * be touched". The sentence is not the same one: a person renaming a suspended workspace is not
 * starting a deletion and must not be told that they are. The authority reference stays out of the
 * message for the same reason it does there (SUS-002 rule 5).
 */
function assertSlugChangeMayProceed(tx: LearningHubDB, workspaceId: string): void {
  const { suspension, hold } = readSuspensionState(tx, workspaceId)
  if (canStartDeletion(suspension, hold)) return
  throw new ValidationError(
    hold
      ? 'a legal hold is in force, so this workspace cannot be renamed until the hold is lifted'
      : 'this workspace is suspended, so it cannot be renamed until the suspension is lifted',
  )
}

export function scheduleWorkspaceDelete(
  input: { workspaceId: string; actorId: string; typedName: string },
  opts: { db?: LearningHubDB; now?: string } = {},
) {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    const actor = requireMember(tx as unknown as LearningHubDB, input.workspaceId, input.actorId)
    const ws = tx.select().from(workspaces).where(eq(workspaces.id, input.workspaceId)).get()
    if (!ws) throw new ValidationError(`no workspace ${input.workspaceId}`)
    // A suspended or held workspace is not scheduled in the first place (SUS-001 rule 7, SUS-002).
    assertDeletionMayStart(tx as unknown as LearningHubDB, input.workspaceId)
    const existing = tx
      .select()
      .from(workspaceDeletions)
      .where(
        and(
          eq(workspaceDeletions.workspaceId, input.workspaceId),
          isNull(workspaceDeletions.canceledAt),
          isNull(workspaceDeletions.completedAt),
        ),
      )
      .get()
    const decision = decideWorkspaceDeleteSchedule({
      actorIsOwner: actor.role === 'owner' && actor.state === 'active',
      typedName: input.typedName,
      workspaceName: ws.name,
      now,
      alreadyScheduled: !!existing,
    })
    if (!decision.ok) throw new ValidationError(decision.reason)
    const id = newId()
    tx.insert(workspaceDeletions)
      .values({
        id,
        workspaceId: input.workspaceId,
        scheduledAt: now,
        scheduledFor: decision.scheduledFor,
        requestedBy: input.actorId,
      })
      .run()
    // The workspace goes read-only for the grace period (rule 2).
    tx.update(workspaces)
      .set({ state: 'read-only-deleting' })
      .where(eq(workspaces.id, input.workspaceId))
      .run()
    writeAudit(tx as unknown as LearningHubDB, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'workspace.delete.scheduled',
      target: input.workspaceId,
      newValue: { scheduledFor: decision.scheduledFor },
      at: now,
    })
    return { deletionId: id, scheduledFor: decision.scheduledFor }
  }, db)
}

/** Cancel during the grace period: one action, no form (rule 3). */
export function cancelWorkspaceDelete(
  input: { workspaceId: string; actorId: string },
  opts: { db?: LearningHubDB; now?: string } = {},
) {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    const actor = requireMember(tx as unknown as LearningHubDB, input.workspaceId, input.actorId)
    if (actor.role !== 'owner')
      throw new ValidationError('only an owner can cancel a workspace delete')
    const row = tx
      .select()
      .from(workspaceDeletions)
      .where(
        and(
          eq(workspaceDeletions.workspaceId, input.workspaceId),
          isNull(workspaceDeletions.canceledAt),
          isNull(workspaceDeletions.completedAt),
        ),
      )
      .get()
    if (!row) throw new ValidationError('no scheduled delete to cancel')
    tx.update(workspaceDeletions)
      .set({ canceledAt: now, canceledBy: input.actorId })
      .where(eq(workspaceDeletions.id, row.id))
      .run()
    tx.update(workspaces).set({ state: 'active' }).where(eq(workspaces.id, input.workspaceId)).run()
    writeAudit(tx as unknown as LearningHubDB, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'workspace.delete.canceled',
      target: input.workspaceId,
      at: now,
    })
    return { canceled: true }
  }, db)
}

/**
 * The second step (rule 4): due, not canceled, fresh owner confirmation.
 * Completion removes the hosted rows and keeps the deletion record with id,
 * dates and actor — no content (rule 9). Local copies are untouched.
 */
export function confirmWorkspaceDelete(
  input: { workspaceId: string; actorId: string; freshConfirmation: boolean },
  opts: { db?: LearningHubDB; now?: string } = {},
) {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    const actor = requireMember(tx as unknown as LearningHubDB, input.workspaceId, input.actorId)
    // A state that arrived during the grace period stops the completion too, not only the schedule
    // (SUS-001 rule 7, SUS-002): the suspension is read again here, in this transaction.
    assertDeletionMayStart(tx as unknown as LearningHubDB, input.workspaceId)
    const row = tx
      .select()
      .from(workspaceDeletions)
      .where(
        and(
          eq(workspaceDeletions.workspaceId, input.workspaceId),
          isNull(workspaceDeletions.canceledAt),
          isNull(workspaceDeletions.completedAt),
        ),
      )
      .get()
    if (!row) throw new ValidationError('no scheduled delete to confirm')
    const decision = decideWorkspaceDeleteConfirm({
      scheduledFor: row.scheduledFor,
      canceledAt: row.canceledAt,
      now,
      actorIsOwner: actor.role === 'owner',
      freshConfirmation: input.freshConfirmation,
    })
    if (!decision.ok) throw new ValidationError(decision.reason)
    tx.update(workspaceDeletions)
      .set({ confirmedAt: now, completedAt: now })
      .where(eq(workspaceDeletions.id, row.id))
      .run()
    tx.update(workspaces)
      .set({ deletedAt: now, state: 'active' })
      .where(eq(workspaces.id, input.workspaceId))
      .run()
    writeAudit(tx as unknown as LearningHubDB, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'workspace.delete.completed',
      target: input.workspaceId,
      at: now,
    })
    return { completed: true }
  }, db)
}

/**
 * The emptiness counts (WCR-004 rule 1). Content tables are not
 * tenant-scoped yet (the MIG-002 programme), so a workspace created through
 * this slice reads zero content; `everHadContent` comes from its audit
 * history (any content-shaped action) and tombstones.
 */
export function workspaceEmptinessCounts(workspaceId: string, opts: { db?: LearningHubDB } = {}) {
  const db = opts.db ?? getDb()
  const members = db
    .select({ id: workspaceMembers.id, role: workspaceMembers.role })
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.workspaceId, workspaceId), isNull(workspaceMembers.removedAt)))
    .all()
  const membersBeyondOwner = members.filter((m) => m.role !== 'owner').length
  const contentEvents = db
    .select({ id: workspaceAuditLog.id })
    .from(workspaceAuditLog)
    .where(
      and(
        eq(workspaceAuditLog.workspaceId, workspaceId),
        eq(workspaceAuditLog.action, 'member.content.deleted'),
      ),
    )
    .all()
  return {
    pages: 0,
    cards: 0,
    formResponses: 0,
    membersBeyondOwner,
    uploads: 0,
    exportArchives: 0,
    everHadContent: contentEvents.length > 0,
  }
}

/**
 * The one-step empty delete (WCR-004): typed name, no grace period, slug frees immediately.
 *
 * Every table whose foreign key points at `workspaces.id` and declares no ON DELETE is cleared here,
 * in this transaction, before the workspace row goes. A child left behind does not half-delete
 * anything - the transaction rolls back - it makes the workspace undeletable and the owner reads
 * `FOREIGN KEY constraint failed` and nothing they can act on. The reachable shape is an invite that
 * was sent and never accepted: `workspaceEmptinessCounts` counts members beyond the owner, not
 * pending invites, so that workspace reads as empty and takes this path.
 *
 * Two children are deliberately not cleared, and refuse the delete instead:
 * `workspace_suspensions` (SUS-001 rule 7: the delete path waits for reactivation) and
 * `workspace_legal_holds` (SUS-002: a hold freezes deletion). Each is the state that froze the
 * delete, so clearing it to let the delete through would erase the reason it existed. The decision
 * is `canStartDeletion` in `core/workspace/suspension`, asked through `assertDeletionMayStart`,
 * which the schedule and confirm steps ask too.
 */
export function deleteEmptyWorkspace(
  input: { workspaceId: string; actorId: string; typedName: string },
  opts: { db?: LearningHubDB; now?: string } = {},
) {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    const actor = requireMember(tx as unknown as LearningHubDB, input.workspaceId, input.actorId)
    const ws = tx.select().from(workspaces).where(eq(workspaces.id, input.workspaceId)).get()
    if (!ws) throw new ValidationError(`no workspace ${input.workspaceId}`)
    // SUS-001 rule 7 and SUS-002, the same guard the schedule and confirm steps ask.
    assertDeletionMayStart(tx as unknown as LearningHubDB, input.workspaceId)
    const counts = workspaceEmptinessCounts(input.workspaceId, {
      db: tx as unknown as LearningHubDB,
    })
    const decision = decideEmptyWorkspaceDelete({
      actorIsOwner: actor.role === 'owner' && actor.state === 'active',
      typedName: input.typedName,
      workspaceName: ws.name,
      counts,
    })
    if (!decision.ok) throw new ValidationError(decision.reason)
    if (!isWorkspaceEmpty(counts)) throw new ValidationError('workspace is not empty')
    tx.delete(workspaceSettings).where(eq(workspaceSettings.workspaceId, input.workspaceId)).run()
    tx.delete(workspaceMembers).where(eq(workspaceMembers.workspaceId, input.workspaceId)).run()
    tx.delete(workspaceSlugRedirects)
      .where(eq(workspaceSlugRedirects.workspaceId, input.workspaceId))
      .run()
    tx.delete(workspaceRoles).where(eq(workspaceRoles.workspaceId, input.workspaceId)).run()
    tx.delete(workspaceInvites).where(eq(workspaceInvites.workspaceId, input.workspaceId)).run()
    tx.delete(inviteMailEvents).where(eq(inviteMailEvents.workspaceId, input.workspaceId)).run()
    tx.delete(workspaceDomains).where(eq(workspaceDomains.workspaceId, input.workspaceId)).run()
    // The canceled or completed schedule, not the record of this delete: that record is the
    // append-only `workspace_audit_log` below, which carries no foreign key and outlives the
    // workspace by design (ADX-001 rule 10, ADX-006 rule 9).
    tx.delete(workspaceDeletions).where(eq(workspaceDeletions.workspaceId, input.workspaceId)).run()
    tx.delete(workspaceTermsAcceptances)
      .where(eq(workspaceTermsAcceptances.workspaceId, input.workspaceId))
      .run()
    tx.delete(workspaceTerms).where(eq(workspaceTerms.workspaceId, input.workspaceId)).run()
    tx.delete(limitWarningLedger).where(eq(limitWarningLedger.workspaceId, input.workspaceId)).run()
    tx.delete(workspaces).where(eq(workspaces.id, input.workspaceId)).run()
    writeAudit(tx as unknown as LearningHubDB, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'workspace.deleted',
      target: input.workspaceId,
      at: now,
    })
    return { deleted: true, slugFreed: ws.slug }
  }, db)
}

// ─── Invites (INV-001/002/003) ──────────────────────────────────────────────

/**
 * The member cap and the current usage (PRM-106 rule 6, "3 of 5"): active
 * members never count the owner (rule 5) and pending invites do count (rule 2).
 *
 * This is data for the screen, not a guard. The one seat limit that refuses an invite is
 * `assertInviteSeat` (repos/invites.ts), which takes the cap from the caller; `caps.members` here
 * is the workspace's own `member_limit`, the number a caller passes to it.
 */
export function memberLimitState(tx: LearningHubDB, workspaceId: string) {
  const ws = tx
    .select({
      planId: workspaces.planId,
      memberLimit: workspaces.memberLimit,
      guestLimit: workspaces.guestLimit,
    })
    .from(workspaces)
    .where(eq(workspaces.id, workspaceId))
    .get()
  const plan = limitsForPlan(ws?.planId ?? 'free')
  const caps = {
    members: ws?.memberLimit ?? plan.members,
    guests: ws?.guestLimit ?? plan.guests,
  }
  const members = tx
    .select({
      role: workspaceMembers.role,
      state: workspaceMembers.state,
      removedAt: workspaceMembers.removedAt,
    })
    .from(workspaceMembers)
    .where(eq(workspaceMembers.workspaceId, workspaceId))
    .all()
  const pendingInvites = tx
    .select({ id: workspaceInvites.id })
    .from(workspaceInvites)
    .where(
      and(
        eq(workspaceInvites.workspaceId, workspaceId),
        isNull(workspaceInvites.acceptedAt),
        isNull(workspaceInvites.revokedAt),
      ),
    )
    .all().length
  return {
    usage: {
      members: members.filter(
        (row) => row.state === 'active' && !row.removedAt && row.role !== 'owner',
      ).length,
      pendingInvites,
      guests: 0,
      caps,
    },
    caps,
  }
}

/**
 * Create an invite (INV-001). Returns the minted token ONCE for the email
 * link; only its hash persists (rule 8). The seat stays uncounted until
 * acceptance (ENT-004 rule 4).
 */
export function createInvite(
  input: { workspaceId: string; actorId: string; email: string; role: string; expiryDays?: number },
  opts: { db?: LearningHubDB; now?: string; seatLimit?: number | null } = {},
) {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const existing = db
    .select()
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, input.workspaceId),
        eq(workspaceMembers.email, input.email),
        isNull(workspaceMembers.removedAt),
      ),
    )
    .get()
  const pending = db
    .select({ id: workspaceInvites.id })
    .from(workspaceInvites)
    .where(
      and(
        eq(workspaceInvites.workspaceId, input.workspaceId),
        eq(workspaceInvites.email, input.email),
        isNull(workspaceInvites.acceptedAt),
        isNull(workspaceInvites.revokedAt),
        gt(workspaceInvites.expiresAt, now),
      ),
    )
    .get()
  const decision = decideInviteCreate({
    email: input.email,
    role: input.role,
    expiryDays: input.expiryDays,
    now,
    existingMember: existing
      ? { state: existing.state, deactivated: existing.deactivatedAt != null }
      : null,
    pendingInvite: !!pending,
  })
  if (!decision.ok) throw new ValidationError(decision.reason)
  // PRM-025: every attempt counts against the rate counters, decided or not
  // (rule 2), and PRM-029 rule 1 holds seats for live pending invites.
  const rate = evaluateInviteRateLimit(
    { workspaceId: input.workspaceId, actorId: input.actorId },
    { db, now },
  )
  if (!rate.ok) {
    // Rule 6: one denial audit per hour per principal, never one per request.
    const deniedThisHour = db
      .select({ id: workspaceAuditLog.id })
      .from(workspaceAuditLog)
      .where(
        and(
          eq(workspaceAuditLog.workspaceId, input.workspaceId),
          eq(workspaceAuditLog.actor, input.actorId),
          eq(workspaceAuditLog.action, 'denied'),
          gt(workspaceAuditLog.at, inviteHourWindow(now)),
        ),
      )
      .get()
    if (!deniedThisHour) {
      writeAudit(db, {
        workspaceId: input.workspaceId,
        actor: input.actorId,
        action: 'denied',
        target: 'invite.create',
        newValue: { reason: 'rate_limited' },
        at: now,
      })
    }
    throw new RateLimitedError(rate.retryAfterSeconds)
  }
  assertInviteSeat(
    { workspaceId: input.workspaceId, seatLimit: opts.seatLimit ?? null },
    { db, now },
  )
  return withTransaction((tx) => {
    const actor = requireCapability(
      tx as unknown as LearningHubDB,
      input.workspaceId,
      input.actorId,
      'members.invite',
    )
    // PRM-107: an invite carries a role and acceptance writes that role onto the membership, so the
    // ceiling applies here exactly as it does to a member role change. Without this, an actor could
    // mint an invite at a role it is not allowed to grant and have the acceptance path apply it.
    const ceiling = checkGrantCeiling({
      actorRole: actor.role as never,
      actorCapabilities: resolveRoleCapabilities({ baseRole: actor.role as never }) as string[],
      actorIsServiceToken: false,
      targetRole: input.role as never,
      existingRole: existing ? (existing.role as never) : null,
    })
    if (!ceiling.ok) {
      writeAudit(tx as unknown as LearningHubDB, {
        workspaceId: input.workspaceId,
        actor: input.actorId,
        action: 'grant.refused',
        target: input.email,
        newValue: { reason: ceiling.reason, role: input.role },
        at: now,
      })
      throw new ValidationError(
        ceiling.reason === 'grant_ceiling'
          ? `you can grant up to ${actor.role}, not ${input.role}`
          : ceiling.reason === 'owner_not_grantable'
            ? 'ownership moves by transfer, not by an invite'
            : 'your role cannot invite at a role',
      )
    }
    const { token, tokenHash } = mintInviteToken()
    const id = newId()
    tx.insert(workspaceInvites)
      .values({
        id,
        workspaceId: input.workspaceId,
        email: input.email.toLowerCase(),
        role: input.role,
        tokenHash,
        invitedBy: input.actorId,
        expiresAt: decision.expiresAt,
        lastSentAt: now,
      })
      .run()
    writeAudit(tx as unknown as LearningHubDB, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'invite.created',
      target: id,
      newValue: { email: input.email, role: input.role, expiresAt: decision.expiresAt },
      at: now,
    })
    return { inviteId: id, token, expiresAt: decision.expiresAt }
  }, db)
}

/** Resend (INV-003): a new token invalidates the old; fresh expiry after expiry (rule 6). */
export function resendInvite(
  input: { workspaceId: string; actorId: string; inviteId: string },
  opts: { db?: LearningHubDB; now?: string } = {},
) {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    requireCapability(
      tx as unknown as LearningHubDB,
      input.workspaceId,
      input.actorId,
      'members.invite',
    )
    const invite = tx
      .select()
      .from(workspaceInvites)
      .where(
        and(
          eq(workspaceInvites.workspaceId, input.workspaceId),
          eq(workspaceInvites.id, input.inviteId),
        ),
      )
      .get()
    if (!invite) throw new ValidationError(`no invite ${input.inviteId}`)
    const dayStart = now.slice(0, 10)
    // The workspace cap counts RESENDS, not sends. Creation stamps `lastSentAt`, so counting the
    // invites sent today counted every invite created today as a resend: twenty invites made this
    // morning blocked every resend until tomorrow, with a refusal that said the workspace had
    // resent twenty (#7822). The audit log is where a resend is recorded, one row per resend.
    const resentToday = tx
      .select({ id: workspaceAuditLog.id })
      .from(workspaceAuditLog)
      .where(
        and(
          eq(workspaceAuditLog.workspaceId, input.workspaceId),
          eq(workspaceAuditLog.action, 'invite.resent'),
          gt(workspaceAuditLog.at, dayStart),
        ),
      )
      .all().length
    const decision = decideInviteResend({
      resendCount: invite.resendCount,
      resendsTodayInWorkspace: resentToday,
      now,
      lastSentAt: invite.lastSentAt,
      revokedAt: invite.revokedAt,
      acceptedAt: invite.acceptedAt,
    })
    if (!decision.ok) throw new ValidationError(decision.reason)
    // PRM-022 rule 3: the SAME token goes out again, so the stored hash and
    // the expiry (PRM-024 rule 1) both stay as they are.
    tx.update(workspaceInvites)
      .set({
        resendCount: invite.resendCount + 1,
        lastSentAt: now,
      })
      .where(eq(workspaceInvites.id, invite.id))
      .run()
    writeAudit(tx as unknown as LearningHubDB, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'invite.resent',
      target: invite.id,
      newValue: { resendCount: invite.resendCount + 1 },
      at: now,
    })
    return { inviteId: invite.id, expiresAt: invite.expiresAt }
  }, db)
}

/** Revoke (INV-003 rule 4): the link dies immediately and the seat frees at once. */
export function revokeInvite(
  input: { workspaceId: string; actorId: string; inviteId: string },
  opts: { db?: LearningHubDB; now?: string } = {},
) {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    requireCapability(
      tx as unknown as LearningHubDB,
      input.workspaceId,
      input.actorId,
      'members.invite',
    )
    const invite = tx
      .select()
      .from(workspaceInvites)
      .where(
        and(
          eq(workspaceInvites.workspaceId, input.workspaceId),
          eq(workspaceInvites.id, input.inviteId),
        ),
      )
      .get()
    if (!invite) throw new ValidationError(`no invite ${input.inviteId}`)
    const decision = decideInviteRevoke({
      revokedAt: invite.revokedAt,
      acceptedAt: invite.acceptedAt,
    })
    if (!decision.ok) throw new ValidationError(decision.reason)
    tx.update(workspaceInvites)
      .set({ revokedAt: now })
      .where(eq(workspaceInvites.id, invite.id))
      .run()
    writeAudit(tx as unknown as LearningHubDB, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'invite.revoked',
      target: invite.id,
      at: now,
    })
    return { revoked: true, seatFreed: true }
  }, db)
}

/**
 * Accept an invite by token (INV-002). The seat counts from acceptance
 * (rule 5): the member row written here is what the seat counter sees. The
 * token is consumed in the same transaction, so a second use grants nothing
 * (INV-001 rule 2).
 */
export function acceptInvite(
  input: {
    token: string
    /**
     * Ignored. Older clients still send the address they are signed in as, and the shipped screen
     * sent null. A session carries an account and no address, so there is nothing to compare the
     * invite's address to, and the acceptance is judged on the account (#7820, #7844).
     */
    signedInEmail?: string | null
    /**
     * Ignored. Older clients still send a free string here (the shipped screen sent 'self'); who
     * accepted is now what the server knows: the verified account and the member row (#3934).
     */
    acceptedBy?: string
    /** The account accepting the invite. The seat is bound to it so a session can speak for it. */
    actorId?: string | null
  },
  opts: {
    db?: LearningHubDB
    now?: string
    seatLimit?: number | null
    /**
     * The cap, derived from the workspace the invite belongs to. Acceptance is where a seat is
     * taken, and the workspace is only known after the invite resolves, so a caller that holds the
     * plan's number for a workspace hands the derivation in and it runs inside this transaction.
     * Without it the guard sees `null` and counts nothing, which is the gap this closes (#2758).
     */
    seatLimitOf?: (workspaceId: string) => number | null
  } = {},
) {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    const invite = tx
      .select()
      .from(workspaceInvites)
      .where(eq(workspaceInvites.tokenHash, hashInviteToken(input.token)))
      .get()
    if (!invite) throw new ValidationError('this invite link is not valid')
    const ws = tx.select().from(workspaces).where(eq(workspaces.id, invite.workspaceId)).get()
    // PRM-108 rule 6: a suspended principal is not "already a member under
    // another address" for this invite; acceptance restores its own row.
    const already = tx
      .select({ id: workspaceMembers.id })
      .from(workspaceMembers)
      .where(
        and(
          eq(workspaceMembers.workspaceId, invite.workspaceId),
          eq(workspaceMembers.email, invite.email),
          isNull(workspaceMembers.removedAt),
          ne(workspaceMembers.state, 'suspended'),
        ),
      )
      .get()
    const inviter = getMember(tx as unknown as LearningHubDB, invite.workspaceId, invite.invitedBy)
    const decision = decideInviteAccept({
      invite: {
        id: invite.id,
        workspaceId: invite.workspaceId,
        email: invite.email,
        role: invite.role,
        expiresAt: invite.expiresAt,
        acceptedAt: invite.acceptedAt,
        acceptedBy: invite.acceptedBy,
        acceptedByActorId: invite.acceptedByActorId,
        revokedAt: invite.revokedAt,
        inviterName: inviter?.displayName ?? 'the inviter',
        workspaceName: ws?.name ?? 'this workspace',
        workspaceDeleted: !ws || !!ws.deletedAt,
      },
      // The account is the whole of what the server knows about the caller: it is what a repeat
      // acceptance is judged on (#7844) and what the seat is bound to.
      callerActorId: input.actorId ?? null,
      now,
      alreadyMemberUnderAnotherAddress: !!already,
    })
    if (!decision.ok) throw new ValidationError(decision.reason)
    if (decision.outcome !== 'already-accepted') {
      // PRM-029 rule 5: a seat may have been taken between invite and
      // acceptance, so the guard runs again here.
      assertInviteSeat(
        {
          workspaceId: invite.workspaceId,
          seatLimit: opts.seatLimit ?? opts.seatLimitOf?.(invite.workspaceId) ?? null,
          excludingInviteId: invite.id,
        },
        { db: tx as unknown as LearningHubDB, now },
      )
    }
    if (decision.outcome === 'already-accepted' && already) {
      // PRM-021 rule 5: the second accept from another browser returns the
      // same grant and writes nothing.
      return {
        memberId: already.id,
        workspaceId: invite.workspaceId,
        role: invite.role,
        outcome: decision.outcome,
      }
    }
    // PRM-104 rule 4: a re-invite REUSES the principal id, so the history stays
    // continuous. It also has to: the unique (workspace_id, email) index keeps
    // the removed row's address, so a second row for the same person would be
    // refused by the database anyway.
    const previous = tx
      .select()
      .from(workspaceMembers)
      .where(
        and(
          eq(workspaceMembers.workspaceId, invite.workspaceId),
          eq(workspaceMembers.email, invite.email),
        ),
      )
      .get()
    const memberId = previous?.id ?? newId()
    if (previous) {
      tx.update(workspaceMembers)
        .set({
          displayName: previous.displayName || invite.email,
          role: invite.role,
          state: 'active',
          removedAt: null,
          removalBranch: null,
          deactivatedAt: null,
          // MXP-001 rule 5: a lapsed member returns by a NEW invite, and the date belonged to the
          // access that ended. Clearing it here is what makes the rejoin a rejoin rather than a
          // seat that stays dead; a new end date comes from the end-date control, not from the old.
          endsAt: null,
          joinedAt: now,
          invitedBy: invite.invitedBy,
          // The account this seat belongs to (PRM-002 rule 5); a returning member keeps the one it had
          // when this accept names none.
          actorId: input.actorId ?? previous.actorId ?? null,
          updatedAt: Date.now(),
        })
        .where(eq(workspaceMembers.id, memberId))
        .run()
      // PRM-104 rule 4: a removed principal comes back with NO access, so the
      // grants its old row still carried go. PRM-108 rule 6 is the exception
      // that must not be broken here: a SUSPENDED principal keeps its grants,
      // so a re-invite restores the access it had.
      if (previous.removedAt) {
        tx.delete(pageShareGrants).where(eq(pageShareGrants.principalId, memberId)).run()
      }
    } else {
      tx.insert(workspaceMembers)
        .values({
          id: memberId,
          workspaceId: invite.workspaceId,
          email: invite.email,
          displayName: invite.email,
          role: invite.role,
          state: 'active',
          joinedAt: now,
          invitedBy: invite.invitedBy,
          // The account this seat belongs to. Without it the row can never be assumed by a session,
          // which is what made "member" a label with nobody behind it (PRM-002 rule 5).
          actorId: input.actorId ?? null,
          updatedAt: Date.now(),
        })
        .run()
    }
    // Who accepted is written from what the server holds, never from the request: the verified
    // account (or the one the returning seat already had), the member row, and the address the
    // invite was issued to, which is the address that member row carries.
    const acceptedActorId = input.actorId ?? previous?.actorId ?? null
    tx.update(workspaceInvites)
      .set({
        acceptedAt: now,
        acceptedBy: invite.email,
        acceptedByActorId: acceptedActorId,
        acceptedMemberId: memberId,
        // The address recorded above is the invite's, and what the acceptance proved is control of
        // the link: a session carries no address to verify it against (#7820).
        acceptedBySource: 'token',
      })
      .where(eq(workspaceInvites.id, invite.id))
      .run()
    const auditActor = acceptedActorId ?? memberId
    bumpAccess(tx, invite.workspaceId)
    writeAudit(tx as unknown as LearningHubDB, {
      workspaceId: invite.workspaceId,
      actor: auditActor,
      action: 'invite.accepted',
      target: invite.id,
      newValue: { memberId, role: invite.role, outcome: decision.outcome },
      at: now,
    })
    writeAudit(tx as unknown as LearningHubDB, {
      workspaceId: invite.workspaceId,
      actor: auditActor,
      action: 'member.joined',
      target: memberId,
      newValue: { role: invite.role, via: 'invite' },
      at: now,
    })
    return {
      memberId,
      workspaceId: invite.workspaceId,
      role: invite.role,
      outcome: decision.outcome,
    }
  }, db)
}

/**
 * Give an account a seat in a workspace under a handle, or answer with the seat it already holds
 * there (PRM-101 rule 2, PRM-002 rule 5).
 *
 * Accepting an invite addressed by handle is the moment a person becomes a member: before it the
 * invite names a handle nobody holds, after it the handle names this account. A member who already
 * holds a seat keeps the handle they chose - acceptance never rewrites it, because a handle is what
 * other people address and moving it silently would break every invite that already carries it.
 *
 * A taken handle is refused with `HandleTakenError` rather than worked around: picking a different
 * handle would create a member the invite does not name.
 */
export function ensureMemberWithHandle(
  input: {
    workspaceId: string
    actorId: string
    email: string
    displayName?: string
    handle: string
    /** The role the invite grants. A person joining by invite is a member unless it says otherwise. */
    role?: string
  },
  opts: { db?: LearningHubDB; now?: string } = {},
): { memberId: string; handle: string; created: boolean; keptHandle: boolean } {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const handle = normalizeHandle(input.handle)
  const invalid = validateHandle(handle)
  if (invalid) throw new ValidationError(invalid)
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const existing = tx
      .select()
      .from(workspaceMembers)
      .where(
        and(
          eq(workspaceMembers.workspaceId, input.workspaceId),
          eq(workspaceMembers.actorId, input.actorId),
          isNull(workspaceMembers.removedAt),
        ),
      )
      .get()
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
    if (taken.some((row) => row.id !== existing?.id)) throw new HandleTakenError(handle)
    if (existing) {
      if (existing.handle)
        return {
          memberId: existing.id,
          handle: existing.handle,
          created: false,
          keptHandle: true,
        }
      tx.update(workspaceMembers)
        .set({ handle, updatedAt: Date.now() })
        .where(eq(workspaceMembers.id, existing.id))
        .run()
      writeAudit(t, {
        workspaceId: input.workspaceId,
        actor: input.actorId,
        action: 'principal.handle.changed',
        target: existing.id,
        oldValue: null,
        newValue: { handle },
        at: now,
      })
      return { memberId: existing.id, handle, created: false, keptHandle: false }
    }
    const memberId = newId()
    const role = input.role ?? 'member'
    tx.insert(workspaceMembers)
      .values({
        id: memberId,
        workspaceId: input.workspaceId,
        email: input.email,
        displayName: input.displayName ?? input.email,
        role,
        state: 'active',
        handle,
        actorId: input.actorId,
        joinedAt: now,
        updatedAt: Date.now(),
      })
      .run()
    bumpAccess(tx, input.workspaceId)
    writeAudit(t, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'member.joined',
      target: memberId,
      newValue: { role, via: 'invite-handle', handle },
      at: now,
    })
    return { memberId, handle, created: true, keptHandle: false }
  }, db)
}

// ─── Domains (INV-004) ──────────────────────────────────────────────────────

export function registerDomain(
  input: { workspaceId: string; actorId: string; domain: string },
  opts: { db?: LearningHubDB; now?: string } = {},
) {
  const db = opts.db ?? getDb()
  return withTransaction((tx) => {
    requireCapability(
      tx as unknown as LearningHubDB,
      input.workspaceId,
      input.actorId,
      'settings.domains',
    )
    // VRY-001 rule 4: look-alike input is read as its canonical form, not refused for being
    // pasted from a browser. The check then runs on the canonical name.
    const { domain } = normalizeDomain(input.domain)
    const decision = decideDomainRegister(domain)
    if (!decision.ok) throw new ValidationError(decision.reason)
    const id = newId()
    tx.insert(workspaceDomains).values({ id, workspaceId: input.workspaceId, domain }).run()
    writeAudit(tx as unknown as LearningHubDB, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'domain.registered',
      target: id,
      newValue: { domain },
      at: opts.now ?? new Date().toISOString(),
    })
    return { domainId: id }
  }, db)
}

/**
 * Record a verification result (INV-004 rule 2). The DNS/file proof itself
 * is hosted work; this stores the outcome with its date and method so the
 * admin screen can show it and the join switch can read it.
 *
 * The capability check is the same one registerDomain and setDomainJoinEnabled
 * make (settings.domains, through requireCapability), because recording a
 * domain as verified is what lets an unverified domain start admitting people:
 * without it any signed-in principal could vouch for any workspace's domain.
 * The audit row names the member who recorded it rather than "system", since a
 * person is now the one asserting it.
 */
export function markDomainVerified(
  input: {
    workspaceId: string
    actorId: string
    domainId: string
    method: 'dns-txt' | 'well-known-file'
    ok: boolean
  },
  opts: { db?: LearningHubDB; now?: string } = {},
) {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    requireCapability(
      tx as unknown as LearningHubDB,
      input.workspaceId,
      input.actorId,
      'settings.domains',
    )
    const row = tx
      .select()
      .from(workspaceDomains)
      .where(
        and(
          eq(workspaceDomains.workspaceId, input.workspaceId),
          eq(workspaceDomains.id, input.domainId),
        ),
      )
      .get()
    if (!row) throw new ValidationError(`no domain ${input.domainId}`)
    tx.update(workspaceDomains)
      .set({
        verifiedAt: input.ok ? now : row.verifiedAt,
        method: input.method,
        verificationOk: input.ok,
      })
      .where(eq(workspaceDomains.id, input.domainId))
      .run()
    if (input.ok) {
      writeAudit(tx as unknown as LearningHubDB, {
        workspaceId: input.workspaceId,
        actor: input.actorId,
        action: 'domain.verified',
        target: input.domainId,
        newValue: { method: input.method },
        at: now,
      })
    }
    return { domainId: input.domainId, verified: input.ok }
  }, db)
}

/** The join switch (INV-004 rules 1, 2 and 6). */
export function setDomainJoinEnabled(
  input: {
    workspaceId: string
    actorId: string
    domainId: string
    enable: boolean
    defaultRole?: string
  },
  opts: { db?: LearningHubDB; now?: string } = {},
) {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    const actor = requireCapability(
      tx as unknown as LearningHubDB,
      input.workspaceId,
      input.actorId,
      'settings.domains',
    )
    const row = tx
      .select()
      .from(workspaceDomains)
      .where(
        and(
          eq(workspaceDomains.workspaceId, input.workspaceId),
          eq(workspaceDomains.id, input.domainId),
        ),
      )
      .get()
    if (!row) throw new ValidationError(`no domain ${input.domainId}`)
    const decision = decideJoinSwitch({
      enable: input.enable,
      verifiedAt: row.verifiedAt,
      defaultRole: input.defaultRole,
    })
    if (!decision.ok) throw new ValidationError(decision.reason)
    // PRM-107: the role this switch hands every verified-domain joiner is a grant, so the
    // ceiling bounds it like any other. decideJoinSwitch refuses owner and stops there, which
    // left the rest of the ladder open: an actor holding settings.domains could park the join
    // role at admin while sitting at editor, and every joiner would land above the setter.
    // Checked only when the role actually changes, so re-saving the switch is not a new grant.
    if (input.defaultRole && input.defaultRole !== row.defaultRole) {
      const ceiling = checkGrantCeiling({
        actorRole: actor.role as never,
        actorCapabilities: resolveRoleCapabilities({ baseRole: actor.role as never }) as string[],
        actorIsServiceToken: false,
        targetRole: input.defaultRole as never,
        existingRole: (row.defaultRole as never) ?? null,
      })
      if (!ceiling.ok) {
        writeAudit(tx as unknown as LearningHubDB, {
          workspaceId: input.workspaceId,
          actor: input.actorId,
          action: 'grant.refused',
          target: input.domainId,
          newValue: { reason: ceiling.reason, role: input.defaultRole },
          at: now,
        })
        throw new ValidationError(
          ceiling.reason === 'grant_ceiling'
            ? `you can grant up to ${actor.role}, not ${input.defaultRole}`
            : ceiling.reason === 'owner_not_grantable'
              ? 'ownership moves by transfer, not by a domain join'
              : 'your role cannot set the join role',
        )
      }
    }
    tx.update(workspaceDomains)
      .set({ joinEnabled: input.enable, defaultRole: input.defaultRole ?? row.defaultRole })
      .where(eq(workspaceDomains.id, input.domainId))
      .run()
    writeAudit(tx as unknown as LearningHubDB, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: decision.audit.action,
      target: input.domainId,
      newValue: { defaultRole: input.defaultRole ?? row.defaultRole },
      at: now,
    })
    return { domainId: input.domainId, joinEnabled: input.enable }
  }, db)
}

/**
 * Join via a verified domain (INV-004 rules 4 and 5): the seat limit stops
 * the join with a stated reason, and the seat counter reads the member row
 * written here, exactly like an invite acceptance.
 */
export function joinViaDomain(
  input: {
    workspaceId: string
    email: string
    confirmedByJoiner: boolean
    /** The account the seat belongs to. The route resolves it from the caller it verified. */
    actorId?: string | null
  },
  opts: { db?: LearningHubDB; now?: string; seatLimit?: number | null } = {},
) {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    const domainRow = tx
      .select()
      .from(workspaceDomains)
      .where(eq(workspaceDomains.workspaceId, input.workspaceId))
      .all()
      .find((d) => input.email.toLowerCase().endsWith(`@${d.domain}`))
    if (!domainRow) throw new ValidationError('no join rule covers this address')
    const members = tx
      .select()
      .from(workspaceMembers)
      .where(
        and(
          eq(workspaceMembers.workspaceId, input.workspaceId),
          isNull(workspaceMembers.removedAt),
        ),
      )
      .all()
    const seatsUsed = countSeats(
      members.map((m) => ({
        id: m.id,
        role: m.role,
        guest: false,
        inviteAccepted: m.state !== 'invited',
        suspended: m.state === 'suspended',
        removed: false,
      })),
    ).count
    const already = members.some((m) => m.email === input.email.toLowerCase())
    const decision = decideDomainJoin({
      email: input.email,
      domain: {
        domain: domainRow.domain,
        joinEnabled: domainRow.joinEnabled,
        verifiedAt: domainRow.verifiedAt,
        verificationOk: domainRow.verificationOk,
        defaultRole: domainRow.defaultRole ?? '',
      },
      confirmedByJoiner: input.confirmedByJoiner,
      seatsUsed,
      seatLimit: opts.seatLimit ?? null,
      alreadyMember: already,
    })
    if (!decision.ok) throw new ValidationError(decision.reason)
    const memberId = newId()
    tx.insert(workspaceMembers)
      .values({
        id: memberId,
        workspaceId: input.workspaceId,
        email: input.email.toLowerCase(),
        displayName: input.email.toLowerCase(),
        role: decision.role,
        state: 'active',
        joinedAt: now,
        // The seat names the account that took it, exactly as an accepted invite does: a member row
        // with no actor is a label with nobody behind it, so the session that joined could not act
        // on the seat it had just taken. The route only reaches here with an address it has already
        // matched to the caller, so the actor it passes is the owner of that address.
        actorId: input.actorId ?? null,
        updatedAt: Date.now(),
      })
      .run()
    bumpAccess(tx, input.workspaceId)
    writeAudit(tx as unknown as LearningHubDB, {
      workspaceId: input.workspaceId,
      actor: input.email,
      action: 'member.joined',
      target: memberId,
      newValue: { role: decision.role, via: 'domain', domain: domainRow.domain },
      at: now,
    })
    return { memberId, workspaceId: input.workspaceId, role: decision.role }
  }, db)
}

// ─── Audit read (the admin surface's log) ───────────────────────────────────

export function listWorkspaceAudit(
  workspaceId: string,
  opts: { db?: LearningHubDB; limit?: number } = {},
) {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(workspaceAuditLog)
    .where(eq(workspaceAuditLog.workspaceId, workspaceId))
    .orderBy(desc(workspaceAuditLog.at))
    .limit(opts.limit ?? 100)
    .all()
}

// ─── Reads the admin console needs ──────────────────────────────────────────
//
// These are reads the panels cannot get from any existing function: which member row the
// signed-in person is, what a workspace's join domains currently say, and whether a delete is
// already scheduled. No rules live here; each one is a projection of rows another function writes.

/**
 * The member row a session acts as (ADX-001). The admin panels act as the signed-in person, so
 * they need this row rather than a "which member are you" picker: `null` means the actor holds no
 * live seat in this workspace, and every admin action will refuse.
 */
/**
 * The addresses an actor's own member rows carry, lowercased and de-duplicated.
 *
 * A principal carries an actor id and no address, and there is no account row to read one from: the
 * only email-bearing identity row is the member row, which is per workspace. This is therefore the
 * whole of what an actor's own address can be read from, and the caller decides what an empty list
 * or a list of two means - `requireOwnAddress` in apps/web/src/lib/auth.ts refuses both.
 */
export function actorAddresses(actorId: string, opts: { db?: LearningHubDB } = {}): string[] {
  const db = opts.db ?? getDb()
  const rows = db
    .select({ email: workspaceMembers.email })
    .from(workspaceMembers)
    .where(eq(workspaceMembers.actorId, actorId))
    .all()
  return [...new Set(rows.map((r) => r.email.trim().toLowerCase()).filter((e) => e !== ''))]
}

/**
 * The role a plan-share guest holds: a real role row that grants nothing (PRM-101 rule 2, #2832).
 *
 * Accepting a plan-share invite makes the person a member, and a member row carries a role. Every
 * built-in role grants something: even `viewer` holds `content.read`, `reading.read` and
 * `vault.read`, which on this schema is the whole corpus and the workspace's secrets. So a plan
 * share cannot use a built-in role without turning "here is my study plan" into read access to
 * everything the owner has.
 *
 * A custom role is stored as a base role plus a capability list that is a subset of it, so a role
 * with the base `viewer` and an empty list is legal, explicit, and resolves to nothing. That is what
 * this creates: one named row per workspace, visible in the role list, that the owner can widen
 * deliberately if they ever want to. The invite stays the only grant.
 */
export const PLAN_SHARE_GUEST_ROLE = 'Plan-share guest'

export function ensurePlanShareGuestRole(
  workspaceId: string,
  createdBy: string,
  opts: { db?: LearningHubDB } = {},
): string {
  const db = opts.db ?? getDb()
  const existing = db
    .select({ id: workspaceRoles.id })
    .from(workspaceRoles)
    .where(
      and(
        eq(workspaceRoles.workspaceId, workspaceId),
        eq(workspaceRoles.name, PLAN_SHARE_GUEST_ROLE),
      ),
    )
    .get()
  if (existing) return existing.id
  const id = newId()
  db.insert(workspaceRoles)
    .values({
      id,
      workspaceId,
      name: PLAN_SHARE_GUEST_ROLE,
      baseRole: 'viewer',
      capabilities: [],
      createdBy,
    })
    .run()
  return id
}

/**
 * The handle a member answers to in one workspace, or null when they hold no seat there or hold one
 * without a handle yet.
 *
 * A share is addressed by handle, so this is the read that says which handle "this account" means in
 * the workspace that owns the share. It never falls back to another workspace's handle or to the
 * install owner's: a handle is per-seat, and a handle from the wrong seat would open a share that
 * was not addressed to this person.
 */
export function memberHandleIn(
  workspaceId: string,
  actorId: string,
  opts: { db?: LearningHubDB } = {},
): string | null {
  const db = opts.db ?? getDb()
  const row = db
    .select({ handle: workspaceMembers.handle })
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, workspaceId),
        eq(workspaceMembers.actorId, actorId),
        isNull(workspaceMembers.removedAt),
      ),
    )
    .get()
  const handle = row?.handle?.trim()
  return handle && handle !== '' ? handle : null
}

export function memberIdForActor(
  workspaceId: string,
  actorId: string,
  opts: { db?: LearningHubDB } = {},
): string | null {
  const db = opts.db ?? getDb()
  const row = db
    .select({ id: workspaceMembers.id })
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, workspaceId),
        eq(workspaceMembers.actorId, actorId),
        // A suspended or lapsed seat is not a seat the admin panel may act as (#8305).
        liveMemberRow(),
      ),
    )
    .get()
  return row?.id ?? null
}

/** Join domains with the state the panel must show: verified when, by which method, and the switch. */
export function listWorkspaceDomains(workspaceId: string, opts: { db?: LearningHubDB } = {}) {
  const db = opts.db ?? getDb()
  return db
    .select({
      id: workspaceDomains.id,
      domain: workspaceDomains.domain,
      verifiedAt: workspaceDomains.verifiedAt,
      method: workspaceDomains.method,
      verificationOk: workspaceDomains.verificationOk,
      defaultRole: workspaceDomains.defaultRole,
      joinEnabled: workspaceDomains.joinEnabled,
      createdAt: workspaceDomains.createdAt,
    })
    .from(workspaceDomains)
    .where(eq(workspaceDomains.workspaceId, workspaceId))
    .all()
    .sort((a, b) => a.domain.localeCompare(b.domain))
}

/** The workspace header the admin console names: identity and state, never content. */
export function workspaceForAdmin(workspaceId: string, opts: { db?: LearningHubDB } = {}) {
  const db = opts.db ?? getDb()
  const row = db
    .select({
      id: workspaces.id,
      name: workspaces.name,
      slug: workspaces.slug,
      planId: workspaces.planId,
      state: workspaces.state,
      createdAt: workspaces.createdAt,
    })
    .from(workspaces)
    .where(eq(workspaces.id, workspaceId))
    .get()
  return row ?? null
}

/**
 * Rename the workspace (WIC-001 rules 1, 2 and 5). The name is the face and the slug is the
 * address, so this writes `name` and nothing else: a rename that leaves the address alone is the
 * rule, held by what this function does not write rather than by who is allowed to call it.
 *
 * Audited with the name before and after, because a rename entry that carries only the new value
 * cannot answer the one question the log exists for.
 */
export function setWorkspaceName(input: {
  workspaceId: string
  actorId: string
  name: string
  at?: string
}): { id: string; name: string; slug: string } {
  const db = getDb()
  return withTransaction((tx) => {
    const row = tx.select().from(workspaces).where(eq(workspaces.id, input.workspaceId)).get()
    if (!row) throw new ValidationError('no such workspace')
    if (row.deletedAt !== null) throw new ValidationError('workspace is unavailable')
    tx.update(workspaces)
      .set({ name: input.name })
      .where(eq(workspaces.id, input.workspaceId))
      .run()
    writeAudit(tx as unknown as LearningHubDB, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'workspace.settings.changed',
      target: input.workspaceId,
      oldValue: { name: row.name },
      newValue: { name: input.name },
      at: input.at,
    })
    return { id: row.id, name: input.name, slug: row.slug }
  }, db)
}

/**
 * The delete that is still running its grace period (ADX-006), so the danger zone can show the
 * date and offer cancel instead of offering to schedule a second one.
 */
export function pendingWorkspaceDeletion(workspaceId: string, opts: { db?: LearningHubDB } = {}) {
  const db = opts.db ?? getDb()
  const row = db
    .select({
      id: workspaceDeletions.id,
      scheduledAt: workspaceDeletions.scheduledAt,
      scheduledFor: workspaceDeletions.scheduledFor,
      requestedBy: workspaceDeletions.requestedBy,
    })
    .from(workspaceDeletions)
    .where(
      and(
        eq(workspaceDeletions.workspaceId, workspaceId),
        isNull(workspaceDeletions.canceledAt),
        isNull(workspaceDeletions.completedAt),
      ),
    )
    .get()
  return row ?? null
}

// ─── Invite list, extension and link view (L5d, spec 11 PRM-021/022/024) ───

/** The pending and expired invite list for the share dialog (PRM-022 rules 1, 4 and 6). */
export function listWorkspaceInvites(
  input: { workspaceId: string; viewerId: string },
  opts: { db?: LearningHubDB; now?: string } = {},
) {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  requireCapability(db, input.workspaceId, input.viewerId, 'members.invite')
  const rows = db
    .select({
      id: workspaceInvites.id,
      email: workspaceInvites.email,
      role: workspaceInvites.role,
      expiresAt: workspaceInvites.expiresAt,
      lastSentAt: workspaceInvites.lastSentAt,
      resendCount: workspaceInvites.resendCount,
      extendedAt: workspaceInvites.extendedAt,
    })
    .from(workspaceInvites)
    .where(
      and(eq(workspaceInvites.workspaceId, input.workspaceId), isNull(workspaceInvites.revokedAt)),
    )
    .all()
  const members = db
    .select({ email: workspaceMembers.email })
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, input.workspaceId),
        eq(workspaceMembers.state, 'active'),
        isNull(workspaceMembers.removedAt),
      ),
    )
    .all()
  const joined = new Set(members.map((m) => m.email.toLowerCase()))
  const view: InviteListRow[] = rows.map((r) => ({
    ...r,
    joined: joined.has(r.email.toLowerCase()),
  }))
  return decideInviteList(view, now)
}

/** Extend one invite by seven days, once (PRM-024 rules 3 and 4). */
export function extendInvite(
  input: { workspaceId: string; actorId: string; inviteId: string },
  opts: { db?: LearningHubDB; now?: string } = {},
) {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    requireCapability(
      tx as unknown as LearningHubDB,
      input.workspaceId,
      input.actorId,
      'members.invite',
    )
    const invite = tx
      .select()
      .from(workspaceInvites)
      .where(
        and(
          eq(workspaceInvites.workspaceId, input.workspaceId),
          eq(workspaceInvites.id, input.inviteId),
        ),
      )
      .get()
    if (!invite) throw new ValidationError(`no invite ${input.inviteId}`)
    const decision = decideInviteExtend({
      expiresAt: invite.expiresAt,
      extendedAt: invite.extendedAt,
      revokedAt: invite.revokedAt,
      acceptedAt: invite.acceptedAt,
      now,
    })
    if (!decision.ok) throw new ValidationError(decision.reason)
    tx.update(workspaceInvites)
      .set({ expiresAt: decision.newExpiresAt, extendedAt: now })
      .where(eq(workspaceInvites.id, invite.id))
      .run()
    writeAudit(tx as unknown as LearningHubDB, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'invite.extended',
      target: invite.id,
      newValue: { expiresAt: decision.newExpiresAt },
      at: now,
    })
    return { inviteId: invite.id, expiresAt: decision.newExpiresAt }
  }, db)
}
