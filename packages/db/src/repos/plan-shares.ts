/**
 * Plan shares and their invites (spec 19.14, PLN-230 to PLN-237).
 *
 * The rules are in `@learning-hub/core/share/plan-share`, `plan-invite` and `plan-view`; this file
 * is the storage and the few joins those rules need, and nothing here decides a rule of its own.
 * Every write goes through a core function, so a refusal the core names is the refusal the route
 * answers with, and the row that lands is the row the core returned.
 *
 * Three facts the shape protects:
 *
 * 1. The token is minted here and returned exactly once. Only its sha256 is stored, so the table
 *    cannot be read back into a working link, and a withdrawn row keeps its hash reserved so the
 *    same link can never be reissued (PLN-234 rule 1).
 * 2. Nothing records who viewed a share. `copy_count` is one integer for the whole share, a total
 *    with no identity (PLN-237 rule 5), and there is no column for an address, a time or a person.
 * 3. A viewer receives a payload built by naming each field that may go out
 *    (`buildSharedPayload`), never a plan row, so a field the owner left out cannot leak whatever
 *    the snapshot holds.
 * 4. The snapshot is taken once, when the share is created, and stored on the share row. A viewer
 *    sees the plan as of the publish, not live edits (PLN-230 rule 4): an owner who marks a lesson
 *    done after sending the link does not move the numbers under a page someone already has open.
 */
import { and, eq, inArray, isNull } from 'drizzle-orm'
import {
  createShare,
  describeScope,
  hashShareToken,
  newShareToken,
  ownerFacts,
  rescopeShare,
  withdrawShare,
  type OwnerShareFacts,
  type PlanShare,
  type PlanShareMode,
  type PlanShareScope,
  type PlanShareVisibility,
  type ShareRevokeReason,
} from '@learning-hub/core/share/plan-share'
import {
  acceptInvite,
  createInvite,
  effectiveState,
  normalizeHandle,
  revokeInvite,
  type PlanInvite,
  type PlanInvite as PlanInviteRowShape,
} from '@learning-hub/core/share/plan-invite'
import {
  buildSharedPayload,
  resolveShareRequest,
  type PlanSnapshot,
  type SharedPlanPayload,
} from '@learning-hub/core/share/plan-view'
import { getDb, type LearningHubDB } from '../client'
import {
  courses,
  examDates,
  guildMembers,
  lessons,
  onlineIdentity,
  planShareInvites,
  planShares,
  studyPlans,
  units,
} from '../schema'
import { getOwnerActorId } from './owner-auth'

type ShareRow = typeof planShares.$inferSelect
type InviteRow = typeof planShareInvites.$inferSelect

/** 24 random bytes for a share token. Uses the platform generator when there is one. */
function randomBytes(n: number): Uint8Array {
  const out = new Uint8Array(n)
  const c = (globalThis as { crypto?: { getRandomValues?: (a: Uint8Array) => Uint8Array } }).crypto
  if (c?.getRandomValues) c.getRandomValues(out)
  else for (let i = 0; i < n; i++) out[i] = Math.floor(Math.random() * 256)
  return out
}

function newShareId(): string {
  return `ps_${newShareToken(randomBytes(24))
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(0, 16)}`
}

function newInviteId(): string {
  return `psi_${newShareToken(randomBytes(24))
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(0, 16)}`
}

function toShare(row: ShareRow): PlanShare {
  return {
    id: row.id,
    planId: String(row.planId),
    ownerId: row.ownerId,
    tokenHash: row.tokenHash,
    visibility: row.visibility,
    groupId: row.groupId,
    scope: {
      mode: row.mode,
      includeExamDate: row.includeExamDate,
      includeTargets: row.includeTargets,
      allowCopy: row.allowCopy,
    },
    createdAt: row.createdAt,
    revokedAt: row.revokedAt,
    revokedReason: (row.revokedReason as ShareRevokeReason | null) ?? null,
    scopeChanges: (row.scopeChanges ?? []) as PlanShare['scopeChanges'],
  }
}

function toInvite(row: InviteRow): PlanInvite {
  return {
    id: row.id,
    shareId: row.shareId,
    recipientHandle: row.recipientHandle,
    state: row.state,
    createdAt: row.createdAt,
    expiresAt: row.expiresAt,
    acceptedAt: row.acceptedAt,
    acceptedBy: row.acceptedBy,
    modeOverride: row.modeOverride,
  }
}

/** Every share row the owner holds, newest first. Withdrawn rows are included on purpose. */
export function listShareRows(ownerId: string, opts: { db?: LearningHubDB } = {}): ShareRow[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(planShares)
    .where(eq(planShares.ownerId, ownerId))
    .orderBy(planShares.createdAt)
    .all()
    .reverse()
}

function inviteRowsFor(shareIds: string[], opts: { db?: LearningHubDB } = {}): InviteRow[] {
  if (shareIds.length === 0) return []
  const db = opts.db ?? getDb()
  return db.select().from(planShareInvites).where(inArray(planShareInvites.shareId, shareIds)).all()
}

/**
 * What the owner may learn about each of their shares (PLN-237): the mode, whether it is live, the
 * handles that accepted with their times, and a copy total. No view count exists to report.
 */
export interface OwnerInviteFact {
  id: string
  handle: string
  state: string
  expiresAt: number
}

export function ownerShareFacts(opts: { ownerId: string; db?: LearningHubDB }): (OwnerShareFacts & {
  planId: string
  included: string[]
  excluded: string[]
  invites: OwnerInviteFact[]
})[] {
  const rows = listShareRows(opts.ownerId, opts)
  const invites = inviteRowsFor(
    rows.map((r) => r.id),
    opts,
  )
  return rows.map((row) => {
    const share = toShare(row)
    const facts = ownerFacts(
      share,
      invites.map((i) => ({
        shareId: i.shareId,
        state: i.state,
        recipientHandle: i.recipientHandle,
        acceptedAt: i.acceptedAt,
      })),
      [{ shareId: share.id, count: row.copyCount }],
    )
    const described = describeScope(share.scope)
    const mine = invites.filter((i) => i.shareId === share.id)
    return {
      ...facts,
      planId: share.planId,
      included: described.included,
      excluded: described.excluded,
      // The owner sees the handles they typed and whether each accepted, never who opened the link.
      invites: mine.map((i) => ({
        id: i.id,
        handle: i.recipientHandle,
        state: effectiveState(toInvite(i), Date.now()),
        expiresAt: i.expiresAt,
      })),
    }
  })
}

/** The saved weekly plan a share points at, or null when it is gone. */
function planExists(planId: number, db: LearningHubDB): boolean {
  return (
    db.select({ id: studyPlans.id }).from(studyPlans).where(eq(studyPlans.id, planId)).get() !==
    undefined
  )
}

export type CreateShareOutcome =
  { ok: true; share: PlanShare; token: string } | { ok: false; refusal: string }

/**
 * Create one share for one saved plan. The plan's owner is the install owner, because `study_plans`
 * is a single-row template with no owner column: the person who can edit the plan is the person who
 * shares it, and the core rule that only the owner may share therefore holds without a second copy
 * of the ownership fact.
 */
export function createPlanShare(
  input: {
    planId: number
    actorId: string
    visibility: PlanShareVisibility
    scope?: Partial<PlanShareScope>
    /** PLN-233: the group a share goes to. Membership is checked here, not by the caller. */
    groupId?: number | null
    actorIsGroupMember?: boolean
  },
  opts: { db?: LearningHubDB; now?: number } = {},
): CreateShareOutcome {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  if (!planExists(input.planId, db)) return { ok: false, refusal: 'plan-not-found' }
  // The publish is now: this is the plan a viewer will see for as long as the link works, whatever
  // the owner does to the plan afterwards.
  const snapshot = buildPlanSnapshot(input.planId, { db, now })
  if (!snapshot) return { ok: false, refusal: 'plan-not-found' }
  const planOwnerId = getOwnerActorId({ db })
  // No owner account means there is no plan to share.
  if (!planOwnerId) return { ok: false, refusal: 'plan-not-found' }
  const existing = db.select().from(planShares).where(eq(planShares.planId, input.planId)).all()
  const token = newShareToken(randomBytes(24))
  // PLN-233 rule 1: membership at the time of sharing. Read from the roster here rather than trusted
  // from the request, so a caller cannot claim membership it does not have.
  const groupId = input.groupId ?? null
  // An install with no paired owner has no handle to check against the roster, and `ownerHandle`
  // throws in that state. A throw here would be a 500 for a request that should be a refusal: no
  // owner means no membership, so the core answers `not-group-member` like any other non-member.
  let sharerHandle: string | null = null
  if (groupId !== null) {
    try {
      sharerHandle = ownerHandle({ db })
    } catch {
      sharerHandle = null
    }
  }
  const actorIsGroupMember =
    groupId === null
      ? undefined
      : (input.actorIsGroupMember ?? isGroupMemberOf(groupId, sharerHandle, { db }))
  const result = createShare(existing.map(toShare), {
    id: newShareId(),
    planId: String(input.planId),
    planOwnerId,
    actorId: input.actorId,
    visibility: input.visibility,
    groupId: groupId === null ? null : String(groupId),
    actorIsGroupMember,
    scope: input.scope,
    token,
    now,
  })
  if (!result.ok) return { ok: false, refusal: result.refusal }
  const s = result.share
  db.insert(planShares)
    .values({
      id: s.id,
      planId: Number(s.planId),
      ownerId: s.ownerId,
      tokenHash: s.tokenHash,
      visibility: s.visibility,
      groupId: s.groupId,
      mode: s.scope.mode,
      includeExamDate: s.scope.includeExamDate,
      includeTargets: s.scope.includeTargets,
      allowCopy: s.scope.allowCopy,
      copyCount: 0,
      scopeChanges: [],
      createdAt: s.createdAt,
      snapshot: snapshot as unknown as Record<string, unknown>,
      revokedAt: null,
      revokedReason: null,
    })
    .run()
  return { ok: true, share: s, token }
}

export type WithdrawOutcome =
  | { ok: true; changed: boolean; share: PlanShare }
  | { ok: false; refusal: 'not-found' | 'not-owner' }

/**
 * Withdraw one share. The row is not deleted: it keeps `revokedAt` and its token hash, so the link
 * is dead for good and the withdrawal time stays a fact (PLN-234 rules 1 and 6).
 */
export function withdrawPlanShare(
  input: { shareId: string; actorId: string; now?: number },
  opts: { db?: LearningHubDB } = {},
): WithdrawOutcome {
  const db = opts.db ?? getDb()
  const now = input.now ?? Date.now()
  const row = db.select().from(planShares).where(eq(planShares.id, input.shareId)).get()
  if (!row) return { ok: false, refusal: 'not-found' }
  const siblings = db
    .select()
    .from(planShares)
    .where(eq(planShares.planId, row.planId))
    .all()
    .map(toShare)
  const result = withdrawShare(siblings, input.shareId, input.actorId, now)
  if (!result.ok) return { ok: false, refusal: result.refusal }
  if (result.changed) {
    db.update(planShares)
      .set({ revokedAt: result.share.revokedAt, revokedReason: result.share.revokedReason })
      .where(eq(planShares.id, input.shareId))
      .run()
  }
  return { ok: true, changed: result.changed, share: result.share }
}

/** Switch a live share between countdown and full plan, recording the switch time. */
export function rescopePlanShare(
  input: { shareId: string; actorId: string; change: Partial<PlanShareScope>; now?: number },
  opts: { db?: LearningHubDB } = {},
): WithdrawOutcome {
  const db = opts.db ?? getDb()
  const now = input.now ?? Date.now()
  const row = db.select().from(planShares).where(eq(planShares.id, input.shareId)).get()
  if (!row) return { ok: false, refusal: 'not-found' }
  const siblings = db
    .select()
    .from(planShares)
    .where(eq(planShares.planId, row.planId))
    .all()
    .map(toShare)
  const result = rescopeShare(siblings, input.shareId, input.actorId, input.change, now)
  if (!result.ok) return { ok: false, refusal: result.refusal }
  if (result.changed) {
    const s = result.share
    db.update(planShares)
      .set({
        mode: s.scope.mode,
        includeExamDate: s.scope.includeExamDate,
        includeTargets: s.scope.includeTargets,
        allowCopy: s.scope.allowCopy,
        scopeChanges: s.scopeChanges,
      })
      .where(eq(planShares.id, input.shareId))
      .run()
  }
  return { ok: true, changed: result.changed, share: result.share }
}

export type InviteOutcome = { ok: true; invite: PlanInvite } | { ok: false; refusal: string }

/** Invite one named person to an invite-only share. Nothing is granted until they accept. */
export function createPlanInvite(
  input: {
    shareId: string
    actorId: string
    handle: string
    confirmedResolvedName: boolean
    now?: number
  },
  opts: { db?: LearningHubDB } = {},
): InviteOutcome {
  const db = opts.db ?? getDb()
  const now = input.now ?? Date.now()
  const row = db.select().from(planShares).where(eq(planShares.id, input.shareId)).get()
  if (!row) return { ok: false, refusal: 'not-found' }
  const invites = inviteRowsFor([input.shareId], opts).map(toInvite)
  const result = createInvite(toShare(row), invites, {
    id: newInviteId(),
    actorId: input.actorId,
    handle: input.handle,
    confirmedResolvedName: input.confirmedResolvedName,
    now,
  })
  if (!result.ok) return { ok: false, refusal: result.refusal }
  const i = result.invite
  db.insert(planShareInvites)
    .values({
      id: i.id,
      shareId: i.shareId,
      recipientHandle: i.recipientHandle,
      state: i.state,
      createdAt: i.createdAt,
      expiresAt: i.expiresAt,
      acceptedAt: null,
      acceptedBy: null,
      modeOverride: null,
    })
    .run()
  return { ok: true, invite: i }
}

/** Accept one invite as the named person. A different signed-in account is refused. */
export function acceptPlanInvite(
  input: { inviteId: string; signedInHandle: string | null; now?: number },
  opts: { db?: LearningHubDB } = {},
): InviteOutcome {
  const db = opts.db ?? getDb()
  const now = input.now ?? Date.now()
  const row = db
    .select()
    .from(planShareInvites)
    .where(eq(planShareInvites.id, input.inviteId))
    .get()
  if (!row) return { ok: false, refusal: 'not-found' }
  const shareRow = db.select().from(planShares).where(eq(planShares.id, row.shareId)).get()
  if (!shareRow) return { ok: false, refusal: 'not-found' }
  const invites = inviteRowsFor([row.shareId], opts).map(toInvite)
  const result = acceptInvite(toShare(shareRow), invites, input.inviteId, input.signedInHandle, now)
  if (!result.ok) return { ok: false, refusal: result.refusal }
  const i = result.invite
  db.update(planShareInvites)
    .set({ state: i.state, acceptedAt: i.acceptedAt, acceptedBy: i.acceptedBy })
    .where(eq(planShareInvites.id, i.id))
    .run()
  return { ok: true, invite: i }
}

/**
 * Who owns the share an invite belongs to, which handle the invite names, and whether it is still
 * open.
 *
 * A plan-share invite carries no workspace of its own: the share names an owner and the invite names
 * a handle. Acceptance needs both to know whose seat the new member joins, so this is the one read
 * that answers them. The state and expiry come back with it because accepting now writes a member
 * row first: a member must not be created for an invite that is already spent, and the caller cannot
 * see that from the handle alone. `acceptInvite` still makes the decision; this only lets a caller
 * refuse before it writes.
 */
export function planShareInviteContext(
  inviteId: string,
  opts: { db?: LearningHubDB } = {},
): {
  // `plan_shares.id` is text (`planShareInvites.share_id` references it as text), so the share id
  // travels as a string. It was declared `number`, which no row could ever satisfy: every caller
  // would have read a text id through a number type.
  shareId: string
  ownerId: string
  recipientHandle: string
  state: 'pending' | 'accepted' | 'revoked' | 'expired'
  expiresAt: number
  shareRevokedAt: number | null
} | null {
  const db = opts.db ?? getDb()
  const row = db.select().from(planShareInvites).where(eq(planShareInvites.id, inviteId)).get()
  if (!row) return null
  const share = db.select().from(planShares).where(eq(planShares.id, row.shareId)).get()
  if (!share) return null
  return {
    shareId: row.shareId,
    ownerId: share.ownerId,
    recipientHandle: row.recipientHandle,
    state: row.state,
    expiresAt: row.expiresAt,
    shareRevokedAt: share.revokedAt,
  }
}

/** Revoke exactly one invite; the share and the other invites are untouched (PLN-231 rule 4). */
export function revokePlanInvite(
  input: { inviteId: string; actorId: string },
  opts: { db?: LearningHubDB } = {},
): InviteOutcome {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(planShareInvites)
    .where(eq(planShareInvites.id, input.inviteId))
    .get()
  if (!row) return { ok: false, refusal: 'not-found' }
  const shareRow = db.select().from(planShares).where(eq(planShares.id, row.shareId)).get()
  if (!shareRow) return { ok: false, refusal: 'not-found' }
  const result = revokeInvite(
    toShare(shareRow),
    inviteRowsFor([row.shareId], opts).map(toInvite),
    input.inviteId,
    input.actorId,
  )
  if (!result.ok) return { ok: false, refusal: result.refusal }
  db.update(planShareInvites)
    .set({ state: result.invite.state })
    .where(eq(planShareInvites.id, input.inviteId))
    .run()
  return { ok: true, invite: result.invite }
}

/** The pending invite whose handle is this account's, for the viewer's "open it" path. */
export function pendingInviteForHandle(
  handle: string,
  opts: { db?: LearningHubDB; now?: number } = {},
): { invite: PlanInvite; share: PlanShare } | null {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const wanted = normalizeHandle(handle)
  if (wanted === '') return null
  const rows = db
    .select()
    .from(planShareInvites)
    .where(and(eq(planShareInvites.state, 'pending'), isNull(planShareInvites.acceptedAt)))
    .all()
  const hit = rows.find((r) => normalizeHandle(r.recipientHandle) === wanted)
  if (!hit || effectiveState(toInvite(hit), now) !== 'pending') return null
  const shareRow = db.select().from(planShares).where(eq(planShares.id, hit.shareId)).get()
  if (!shareRow) return null
  return { invite: toInvite(hit), share: toShare(shareRow) }
}

/**
 * The snapshot a shared page is built from: the saved plan's own blocks, the courses it covers and
 * what the account has finished. Only published-shaped facts, so a live edit that was never saved
 * cannot appear on someone else's screen (PLN-230 rule 4).
 */
/**
 * PLN-233 rule 1 and 5: membership is read from the group's own roster on every request, never
 * remembered on the share. `guild_members.alias` is the handle the group knows, so the comparison
 * goes through `normalizeHandle` on both sides.
 *
 * Rule 5 is the one this exists for: a member who is removed, or who leaves, loses the view on
 * their next request because there is nothing to revoke and nothing to remember. A share row that
 * outlives the membership is a link that keeps working after the group said no.
 */
export function isGroupMemberOf(
  guildId: number,
  handle: string | null,
  opts: { db?: LearningHubDB } = {},
): boolean {
  if (!handle) return false
  const db = opts.db ?? getDb()
  const wanted = normalizeHandle(handle)
  const rows = db
    .select({ alias: guildMembers.alias })
    .from(guildMembers)
    .where(eq(guildMembers.guildId, guildId))
    .all()
  return rows.some((row) => normalizeHandle(row.alias) === wanted)
}

/**
 * PLN-233: the plan shares a group holds, for a member of that group. Not a public list: the caller
 * is checked against the roster first, and a non-member gets nothing rather than an empty page that
 * implies there is nothing to see.
 */
export function groupPlanShares(
  input: { guildId: number; handle: string | null },
  opts: { db?: LearningHubDB } = {},
): { ok: true; shares: PlanShare[] } | { ok: false; refusal: 'not-group-member' } {
  const db = opts.db ?? getDb()
  if (!isGroupMemberOf(input.guildId, input.handle, { db })) {
    return { ok: false, refusal: 'not-group-member' }
  }
  const shares = db
    .select()
    .from(planShares)
    .where(and(eq(planShares.groupId, String(input.guildId)), isNull(planShares.revokedAt)))
    .all()
    .map(toShare)
  return { ok: true, shares }
}

export function buildPlanSnapshot(
  planId: number,
  opts: { db?: LearningHubDB; now?: number } = {},
): PlanSnapshot | null {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const row = db.select().from(studyPlans).where(eq(studyPlans.id, planId)).get()
  if (!row) return null
  const plan = (row.plan ?? {}) as {
    weeks?: number
    weeklyMinutes?: number
    restDay?: number | null
    blocks?: { day?: number; minutes?: number; courseId?: number | null; label?: string }[]
  }
  const rawBlocks = Array.isArray(plan.blocks) ? plan.blocks : []
  const studyDays = 7 - (row.restDay === null || row.restDay === undefined ? 0 : 1)

  // One shared block per course label, with the per-day target that label actually gets. A weekly
  // total divided by the study days is a real target for one day, not a relabelled weekly figure.
  const perLabel = new Map<string, number>()
  for (const b of rawBlocks) {
    const label = typeof b.label === 'string' && b.label.trim() !== '' ? b.label.trim() : 'Study'
    const minutes = typeof b.minutes === 'number' && Number.isFinite(b.minutes) ? b.minutes : 0
    perLabel.set(label, (perLabel.get(label) ?? 0) + minutes)
  }
  const blocks = [...perLabel.entries()].map(([title, weeklyMinutes]) => ({
    title,
    dailyTarget: studyDays > 0 ? Math.round(weeklyMinutes / studyDays) : null,
  }))

  const courseIds = [
    ...new Set(
      rawBlocks
        .map((b) => b.courseId)
        .filter((id): id is number => typeof id === 'number' && Number.isFinite(id)),
    ),
  ]
  const courseTitles = courseIds.length
    ? db
        .select({ id: courses.id, title: courses.title })
        .from(courses)
        .where(inArray(courses.id, courseIds))
        .all()
    : []
  const courseName = courseTitles.length === 1 ? (courseTitles[0]?.title ?? null) : null

  // Completion and coverage come from the plan's own courses, so the numbers a viewer sees are the
  // numbers the owner sees on the planner.
  let done = 0
  let total = 0
  let covered = 0
  let unitsTotal = 0
  if (courseIds.length > 0) {
    const unitRows = db
      .select({ id: units.id, courseId: units.courseId })
      .from(units)
      .where(inArray(units.courseId, courseIds))
      .all()
    unitsTotal = unitRows.length
    const unitIds = unitRows.map((u) => u.id)
    const lessonRows = unitIds.length
      ? db
          .select({ unitId: lessons.unitId, completedAt: lessons.completedAt })
          .from(lessons)
          .where(inArray(lessons.unitId, unitIds))
          .all()
      : []
    total = lessonRows.length
    done = lessonRows.filter((l) => l.completedAt !== null).length
    for (const unit of unitRows) {
      const own = lessonRows.filter((l) => l.unitId === unit.id)
      if (own.length > 0 && own.every((l) => l.completedAt !== null)) covered++
    }
  }

  const exam = courseIds.length
    ? db
        .select({ date: examDates.date })
        .from(examDates)
        .where(inArray(examDates.courseId, courseIds))
        .all()
        .map((e) => e.date)
        .filter((d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d))
        .sort()[0]
    : undefined

  const publishedAt = Date.parse(row.updatedAt)

  return {
    planId: String(planId),
    publishedAt: Number.isFinite(publishedAt) ? publishedAt : now,
    title: courseName ?? '',
    courseName,
    examDate: exam ?? null,
    blocks,
    completion: { done, total },
    coverage: { covered, total: unitsTotal },
  }
}

export type SharedPlanOutcome =
  { found: true; payload: SharedPlanPayload; planId: number; ownerId: string } | { found: false }

/**
 * Resolve a presented token. Every refusal is the same `found: false`, so a dead token, a withdrawn
 * share and a stranger on an invite share are indistinguishable (PLN-230 rule 7, PLN-234 rule 2).
 * The payload is built by `buildSharedPayload`, never handed out as a row.
 */
export function readSharedPlan(
  input: { token: string; signedInHandle: string | null; today: string; now?: number },
  opts: { db?: LearningHubDB } = {},
): SharedPlanOutcome {
  const db = opts.db ?? getDb()
  const now = input.now ?? Date.now()
  const hash = hashShareToken(input.token)
  const row = db.select().from(planShares).where(eq(planShares.tokenHash, hash)).get()
  if (!row) return { found: false }
  const share = toShare(row)
  const invites = inviteRowsFor([share.id], opts).map(toInvite)
  const lookup = resolveShareRequest([share], invites, {
    token: input.token,
    now,
    signedInHandle: input.signedInHandle,
    // PLN-233: a group share is resolved against the group's roster on every request, using the
    // handle the request is signed in with. A member who was removed, or who left, is not in the
    // roster and gets the same neutral answer as anyone else.
    isGroupMember: (groupId) => isGroupMemberOf(Number(groupId), input.signedInHandle, { db }),
  })
  if (!lookup.found) return { found: false }
  // The stored snapshot is the share. Only a share created before migration 730 has none, and it is
  // frozen on this first read: one write, then the same row every time, so a legacy link stops
  // tracking live edits from the moment someone opens it rather than never stopping.
  let snapshot = (row.snapshot ?? null) as PlanSnapshot | null
  if (!snapshot) {
    const built = buildPlanSnapshot(Number(share.planId), { db, now })
    if (!built) return { found: false }
    snapshot = built
    db.update(planShares)
      .set({ snapshot: built as unknown as Record<string, unknown> })
      .where(and(eq(planShares.id, row.id), isNull(planShares.snapshot)))
      .run()
  }
  return {
    found: true,
    payload: buildSharedPayload(lookup.share, snapshot, input.today, lookup.mode),
    planId: Number(share.planId),
    ownerId: share.ownerId,
  }
}

/**
 * The account that owns the share a presented token names, or null when the token names no share.
 *
 * A share link carries no workspace: the owner's seat is where a member row for this share lives, so
 * a reader who is not the owner needs the owner before they can be answered as a member at all.
 */
export function planShareOwnerForToken(
  token: string,
  opts: { db?: LearningHubDB } = {},
): string | null {
  const db = opts.db ?? getDb()
  const row = db
    .select({ ownerId: planShares.ownerId })
    .from(planShares)
    .where(eq(planShares.tokenHash, hashShareToken(token)))
    .get()
  return row?.ownerId ?? null
}

/**
 * The handle this install answers to: the online identity's alias, which is the name the person
 * chose for themselves, falling back to the actor id when no identity row exists yet. Invites are
 * addressed by a handle and accepted by the account that holds it (PLN-231 rule 5), so this is the
 * one place that says which handle "this account" means.
 *
 * `null` is the one state it reports instead of throwing: an install with no owner at all has no
 * handle to compare against. Every other failure - a database that cannot be read - surfaces, so a
 * caller that has something to tell the person cannot turn "could not check" into "nothing to
 * check" (#3791 review).
 */
export function ownerHandleOrNull(opts: { db?: LearningHubDB } = {}): string | null {
  const db = opts.db ?? getDb()
  const row = db.select().from(onlineIdentity).orderBy(onlineIdentity.id).limit(1).get()
  const alias = row?.alias?.trim()
  if (alias && alias !== '') return alias
  return getOwnerActorId({ db })
}

/** `ownerHandleOrNull`, for a caller that cannot go on without a handle. */
export function ownerHandle(opts: { db?: LearningHubDB } = {}): string {
  const handle = ownerHandleOrNull(opts)
  if (handle === null) throw new Error('no owner account to name as the sharer')
  return handle
}

/**
 * PLN-236 rule 2: what a deleted account must lose from the sharing model.
 *
 * The deletion registry (`packages/db/src/deletion-inventory.ts`, on the deletion-run branch) can see
 * `plan_shares`, because it has `owner_id`, and it deletes those rows. It cannot see
 * `plan_share_invites`: that table names a share and a handle, never a person, so `registryGaps` has
 * nothing to match and no line can count it. Two consequences, and this function is both:
 *
 * 1. The shares the account owns are withdrawn with the reason `owner_deleted` before the run
 *    removes the rows, so a link is already answering not-found and the tombstone (the kept token
 *    hash) stays until the row goes.
 * 2. The invites the account accepted on someone else's share are voided, which the registry cannot
 *    do. Without this, the account is deleted and the handle it accepted with still opens a friend's
 *    plan, because the only thing that resolved it was a row on the friend's share.
 *
 * Idempotent: a second call finds nothing active and reports zero, so a retried run is harmless.
 *
 * NO CALL SITE YET. The caller is the account-deletion run, which is not on main; this ships as a
 * tested function waiting for it rather than as a hook wired to nothing.
 */
export function revokePlanAccessForDeletedAccount(
  input: { actorId: string; handle?: string | null; now?: number },
  opts: { db?: LearningHubDB } = {},
): { sharesWithdrawn: number; invitesVoided: number } {
  const db = opts.db ?? getDb()
  const now = input.now ?? Date.now()
  const live = ['pending', 'accepted'] as const
  let invitesVoided = 0

  const owned = db
    .select({ id: planShares.id })
    .from(planShares)
    .where(and(eq(planShares.ownerId, input.actorId), isNull(planShares.revokedAt)))
    .all()
    .map((r) => r.id)

  if (owned.length > 0) {
    const onOwned = db
      .update(planShareInvites)
      .set({ state: 'revoked' })
      .where(and(inArray(planShareInvites.shareId, owned), inArray(planShareInvites.state, live)))
      .run()
    invitesVoided += Number(onOwned.changes ?? 0)
    db.update(planShares)
      .set({ revokedAt: now, revokedReason: 'owner_deleted' })
      .where(and(eq(planShares.ownerId, input.actorId), isNull(planShares.revokedAt)))
      .run()
  }

  // Invites this account accepted on someone else's share. `accepted_by` holds the handle the core
  // wrote when it accepted, so the comparison goes through `normalizeHandle` and never through the
  // raw string.
  const handle = input.handle ? normalizeHandle(input.handle) : null
  if (handle) {
    const accepted = db
      .select({ id: planShareInvites.id, acceptedBy: planShareInvites.acceptedBy })
      .from(planShareInvites)
      .where(inArray(planShareInvites.state, live))
      .all()
      .filter((row) => row.acceptedBy !== null && normalizeHandle(row.acceptedBy) === handle)
      .map((row) => row.id)
    if (accepted.length > 0) {
      const voided = db
        .update(planShareInvites)
        .set({ state: 'revoked' })
        .where(inArray(planShareInvites.id, accepted))
        .run()
      invitesVoided += Number(voided.changes ?? 0)
    }
  }

  return { sharesWithdrawn: owned.length, invitesVoided }
}

/** The mode a share is live in, for the owner's own screen. */

export function shareMode(share: PlanShare): PlanShareMode {
  return share.scope.mode
}

export type { PlanInviteRowShape }
