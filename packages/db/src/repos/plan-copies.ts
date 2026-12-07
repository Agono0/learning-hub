/**
 * Copy a shared plan into the viewer's account (spec 19.14, PLN-232 rules 4 and 5; LIB-1).
 *
 * The rule is `copySharedPlan` in `@learning-hub/core/share/plan-view`: off unless the owner turned
 * it on, never for a countdown, and the copy holds only what the viewer was allowed to see. This
 * file resolves the token the same way the viewer route does (so a withdrawn or unknown token and a
 * stranger on an invite share all answer `not-found`), stores the copy, and bumps the share's one
 * `copy_count` total through core `recordCopy`. Nothing records who copied: the copy row carries the
 * viewer's own id and no share id (PLN-237 rule 5).
 */
import { eq, sql } from 'drizzle-orm'
import { hashShareToken, recordCopy, type PlanShare } from '@learning-hub/core/share/plan-share'
import { effectiveState, type PlanInvite } from '@learning-hub/core/share/plan-invite'
import {
  copySharedPlan,
  resolveShareRequest,
  type CopiedPlan,
} from '@learning-hub/core/share/plan-view'
import { getDb, type LearningHubDB } from '../client'
import { planCopies, planShareInvites, planShares } from '../schema'
import { buildPlanSnapshot } from './plan-shares'
import { withTransaction } from '../transaction'

export type CopyPlanOutcome =
  | { ok: true; plan: CopiedPlan }
  | { ok: false; refusal: 'not-found' | 'copy-off' | 'countdown-has-no-plan' }

function newCopyId(): string {
  const b = new Uint8Array(12)
  globalThis.crypto.getRandomValues(b)
  return `pc_${Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')}`
}

export function copySharedPlanIntoAccount(
  input: {
    token: string
    viewerId: string
    signedInHandle: string | null
    today: string
    now?: number
  },
  opts: { db?: LearningHubDB } = {},
): CopyPlanOutcome {
  const db = opts.db ?? getDb()
  const now = input.now ?? Date.now()
  const row = db
    .select()
    .from(planShares)
    .where(eq(planShares.tokenHash, hashShareToken(input.token)))
    .get()
  if (!row) return { ok: false, refusal: 'not-found' }
  const share: PlanShare = {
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
    revokedReason: (row.revokedReason as PlanShare['revokedReason']) ?? null,
    scopeChanges: (row.scopeChanges ?? []) as PlanShare['scopeChanges'],
  }
  const invites: PlanInvite[] = db
    .select()
    .from(planShareInvites)
    .where(eq(planShareInvites.shareId, row.id))
    .all()
    .map((i) => ({
      id: i.id,
      shareId: i.shareId,
      recipientHandle: i.recipientHandle,
      state: i.state,
      createdAt: i.createdAt,
      expiresAt: i.expiresAt,
      acceptedAt: i.acceptedAt,
      acceptedBy: i.acceptedBy,
      modeOverride: i.modeOverride,
    }))
  // An invite that lapsed no longer opens the share, so it cannot copy it either.
  const live = invites.map((i) => ({ ...i, state: effectiveState(i, now) }))
  const lookup = resolveShareRequest([share], live, {
    token: input.token,
    now,
    signedInHandle: input.signedInHandle,
    isGroupMember: () => false,
  })
  if (!lookup.found) return { ok: false, refusal: 'not-found' }
  const snapshot = buildPlanSnapshot(Number(share.planId), { db, now })
  if (!snapshot) return { ok: false, refusal: 'not-found' }
  const result = copySharedPlan(
    lookup.share,
    snapshot,
    input.viewerId,
    newCopyId(),
    input.today,
    lookup.mode,
  )
  if (!result.ok) return { ok: false, refusal: result.refusal }
  const plan = result.plan
  const total = recordCopy([{ shareId: row.id, count: row.copyCount }], row.id)[0]!.count
  withTransaction((tx) => {
    tx.insert(planCopies)
      .values({
        id: plan.id,
        ownerId: plan.ownerId,
        title: plan.title,
        courseName: plan.courseName,
        blocks: plan.blocks,
        examDate: plan.examDate,
        createdAt: now,
      })
      .run()
    tx.update(planShares).set({ copyCount: total }).where(eq(planShares.id, row.id)).run()
  }, db)
  return { ok: true, plan }
}

/** The plans this account has copied, newest first. */
export function listPlanCopies(viewerId: string, opts: { db?: LearningHubDB } = {}): CopiedPlan[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(planCopies)
    .where(eq(planCopies.ownerId, viewerId))
    .orderBy(sql`${planCopies.createdAt} desc`)
    .all()
    .map((r) => ({
      id: r.id,
      ownerId: r.ownerId,
      title: r.title,
      courseName: r.courseName,
      blocks: r.blocks,
      examDate: r.examDate,
    }))
}
