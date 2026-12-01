/**
 * Plan-change requests repository (migration 319, spec 15.36).
 *
 * Every state change writes its audit entry in the same transaction (PLC-003 rule 1). Who may ask and who
 * may decide is checked here from the member's role, so a route cannot forget it. This repo never changes a
 * plan and never computes money: approval records the decision and the price facts the owner saw, and the
 * ordinary change flow runs after it (PLC-002 rule 2).
 */
import { and, desc, eq } from 'drizzle-orm'
import {
  PLAN_REQUEST_ASK_CAPABILITY,
  PLAN_REQUEST_DECIDE_CAPABILITY,
  NO_PRICE_FACTS,
  canSeeRequest,
  decideAsk,
  decideOutcome,
  isExpired,
  isMoot,
  type PlanRequest,
  type PriceFacts,
} from '@learning-hub/core/billing/plan-requests'
import { roleCan } from '@learning-hub/core/workspace'
import { getDb, type LearningHubDB } from '../index'
import { ValidationError } from '../review-service'
import { planChangeRequests, workspaceAuditLog, workspaceMembers, workspaces } from '../schema'

type Opts = { db?: LearningHubDB; now?: string }
type Action =
  | 'plan_request.created'
  | 'plan_request.updated'
  | 'plan_request.approved'
  | 'plan_request.declined'
  | 'plan_request.expired'
  | 'plan_request.moot'

function audit(
  tx: LearningHubDB,
  e: {
    workspaceId: string
    actor: string
    action: Action
    target: string
    newValue?: unknown
    oldValue?: unknown
    at: string
  },
) {
  tx.insert(workspaceAuditLog)
    .values({
      workspaceId: e.workspaceId,
      actor: e.actor,
      action: e.action,
      target: e.target,
      oldValue: e.oldValue ?? null,
      newValue: e.newValue ?? null,
      at: e.at,
    })
    .run()
}

function toRequest(row: typeof planChangeRequests.$inferSelect): PlanRequest {
  return {
    ...row,
    planTo: row.planTo as PlanRequest['planTo'],
    decisionFacts: (row.decisionFacts as PriceFacts | null) ?? null,
  }
}

/** The acting member, from the caller's verified id. A missing or inactive member refuses (fail closed). */
function activeMember(tx: LearningHubDB, workspaceId: string, memberId: string) {
  const m = tx
    .select()
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.id, memberId)))
    .get()
  if (!m || m.state !== 'active' || m.removedAt)
    throw new ValidationError('not a member of this workspace')
  return m
}

const can = (role: string, cap: string) => roleCan({ baseRole: role as never }, cap as never)

export function canDecide(workspaceId: string, memberId: string, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  const m = db
    .select()
    .from(workspaceMembers)
    .where(and(eq(workspaceMembers.workspaceId, workspaceId), eq(workspaceMembers.id, memberId)))
    .get()
  return !!m && m.state === 'active' && !m.removedAt && can(m.role, PLAN_REQUEST_DECIDE_CAPABILITY)
}

/** PLC-001: ask, or update the member's open ask for the same limit. */
export function askForPlanChange(
  input: {
    workspaceId: string
    memberId: string
    limitKey: string
    reason: string
    planTo: string
    facts?: PriceFacts
  },
  opts: Opts = {},
): { request: PlanRequest; created: boolean } {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return db.transaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const member = activeMember(t, input.workspaceId, input.memberId)
    if (!can(member.role, PLAN_REQUEST_ASK_CAPABILITY)) {
      throw new ValidationError(`your role does not include "${PLAN_REQUEST_ASK_CAPABILITY}"`)
    }
    const ws = t.select().from(workspaces).where(eq(workspaces.id, input.workspaceId)).get()
    if (!ws) throw new ValidationError('no such workspace')
    const existing = t
      .select()
      .from(planChangeRequests)
      .where(
        and(
          eq(planChangeRequests.workspaceId, input.workspaceId),
          eq(planChangeRequests.memberId, input.memberId),
          eq(planChangeRequests.limitKey, input.limitKey),
          eq(planChangeRequests.state, 'open'),
        ),
      )
      .get()
    const d = decideAsk({
      limitKey: input.limitKey,
      reason: input.reason,
      planTo: input.planTo,
      currentPlan: ws.planId,
      existingOpen: existing ?? null,
      now,
    })
    if (!d.ok) throw new ValidationError(d.message)
    if (existing) {
      const row = t
        .update(planChangeRequests)
        .set({ reason: d.reason, planTo: input.planTo, updatedAt: now, expiresAt: d.expiresAt })
        .where(eq(planChangeRequests.id, existing.id))
        .returning()
        .get()
      audit(t, {
        workspaceId: input.workspaceId,
        actor: input.memberId,
        action: 'plan_request.updated',
        target: row.id,
        oldValue: existing.reason,
        newValue: d.reason,
        at: now,
      })
      return { request: toRequest(row), created: false }
    }
    const row = t
      .insert(planChangeRequests)
      .values({
        id: crypto.randomUUID().replace(/-/g, ''),
        workspaceId: input.workspaceId,
        memberId: input.memberId,
        limitKey: input.limitKey,
        reason: d.reason,
        planTo: input.planTo,
        state: 'open',
        createdAt: now,
        updatedAt: now,
        expiresAt: d.expiresAt,
      })
      .returning()
      .get()
    audit(t, {
      workspaceId: input.workspaceId,
      actor: input.memberId,
      action: 'plan_request.created',
      target: row.id,
      newValue: {
        limitKey: row.limitKey,
        planTo: row.planTo,
        facts: input.facts ?? NO_PRICE_FACTS,
      },
      at: now,
    })
    return { request: toRequest(row), created: true }
  })
}

/** PLC-003 rule 4: deciders see every request, a member sees their own. */
export function listPlanRequests(
  input: { workspaceId: string; viewerId: string },
  opts: Opts = {},
): PlanRequest[] {
  const db = opts.db ?? getDb()
  const viewerCanDecide = canDecide(input.workspaceId, input.viewerId, { db })
  const member = db
    .select()
    .from(workspaceMembers)
    .where(
      and(
        eq(workspaceMembers.workspaceId, input.workspaceId),
        eq(workspaceMembers.id, input.viewerId),
      ),
    )
    .get()
  if (!member || member.state !== 'active' || member.removedAt) {
    throw new ValidationError('not a member of this workspace')
  }
  return db
    .select()
    .from(planChangeRequests)
    .where(eq(planChangeRequests.workspaceId, input.workspaceId))
    .orderBy(desc(planChangeRequests.createdAt))
    .all()
    .map(toRequest)
    .filter((r) => canSeeRequest({ viewerId: input.viewerId, viewerCanDecide, request: r }))
}

/** PLC-002: approve or decline. Approval stores the facts the owner saw; the change itself is another flow. */
export function decidePlanRequest(
  input: {
    workspaceId: string
    requestId: string
    deciderId: string
    outcome: 'approve' | 'decline'
    note?: string | null
    facts?: PriceFacts
  },
  opts: Opts = {},
): PlanRequest {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return db.transaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const decider = activeMember(t, input.workspaceId, input.deciderId)
    if (!can(decider.role, PLAN_REQUEST_DECIDE_CAPABILITY)) {
      throw new ValidationError(`your role does not include "${PLAN_REQUEST_DECIDE_CAPABILITY}"`)
    }
    const row = t
      .select()
      .from(planChangeRequests)
      .where(
        and(
          eq(planChangeRequests.id, input.requestId),
          eq(planChangeRequests.workspaceId, input.workspaceId),
        ),
      )
      .get()
    if (!row) throw new ValidationError('no such request')
    const current = toRequest(row)
    if (isExpired(current, now)) {
      closeRow(t, current, 'expired', now)
      throw new ValidationError('the request has expired')
    }
    const v = decideOutcome({
      request: current,
      deciderId: input.deciderId,
      outcome: input.outcome,
      note: input.note,
    })
    if (!v.ok) throw new ValidationError(v.message)
    const state = input.outcome === 'approve' ? 'approved' : 'declined'
    const facts = input.facts ?? NO_PRICE_FACTS
    const updated = t
      .update(planChangeRequests)
      .set({
        state,
        updatedAt: now,
        decidedBy: input.deciderId,
        decidedAt: now,
        decisionNote: v.note,
        decisionFacts: facts,
      })
      .where(eq(planChangeRequests.id, row.id))
      .returning()
      .get()
    audit(t, {
      workspaceId: input.workspaceId,
      actor: input.deciderId,
      action: state === 'approved' ? 'plan_request.approved' : 'plan_request.declined',
      target: row.id,
      newValue: { planTo: row.planTo, note: v.note, facts },
      at: now,
    })
    return toRequest(updated)
  })
}

function closeRow(tx: LearningHubDB, r: PlanRequest, state: 'expired' | 'moot', now: string) {
  tx.update(planChangeRequests)
    .set({ state, updatedAt: now, decidedAt: now })
    .where(eq(planChangeRequests.id, r.id))
    .run()
  audit(tx, {
    workspaceId: r.workspaceId,
    actor: 'system',
    action: state === 'expired' ? 'plan_request.expired' : 'plan_request.moot',
    target: r.id,
    newValue: { limitKey: r.limitKey },
    at: now,
  })
}

/** Close lapsed asks, and asks whose limit stopped biting (rule 5). Returns the closed rows. */
export function sweepPlanRequests(
  input: { workspaceId: string; stillBiting: ReadonlySet<string> },
  opts: Opts = {},
): { expired: PlanRequest[]; moot: PlanRequest[] } {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return db.transaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const open = t
      .select()
      .from(planChangeRequests)
      .where(
        and(
          eq(planChangeRequests.workspaceId, input.workspaceId),
          eq(planChangeRequests.state, 'open'),
        ),
      )
      .all()
      .map(toRequest)
    const out = { expired: [] as PlanRequest[], moot: [] as PlanRequest[] }
    for (const r of open) {
      if (isExpired(r, now)) {
        closeRow(t, r, 'expired', now)
        out.expired.push({ ...r, state: 'expired' })
      } else if (isMoot(r, input.stillBiting)) {
        closeRow(t, r, 'moot', now)
        out.moot.push({ ...r, state: 'moot' })
      }
    }
    return out
  })
}
