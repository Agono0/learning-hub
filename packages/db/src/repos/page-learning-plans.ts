/**
 * Page learning plans (spec 05 KNW-204 to KNW-206): the plan a page keeps after a learning path is
 * accepted. The plan is per workspace and target page, its items are the path steps, and a locked
 * plan refuses new items until it is unlocked. The core acceptPath decides what to add; this repo
 * only stores the result.
 */
import { and, asc, eq } from 'drizzle-orm'
import type { PlanItem, PlanState } from '@learning-hub/core/pages/learning-path'
import { getDb, type LearningHubDB } from '../client'
import { pageLearningPlanItems, pageLearningPlans } from '../schema'
import { withTransaction } from '../transaction'

function planIdFor(workspaceId: string, targetPageId: string): string {
  return `plan-${workspaceId}-${targetPageId}`
}

/** The plan of one target page, empty when nothing was accepted yet. */
export function readLearningPlan(
  workspaceId: string,
  targetPageId: string,
  db: LearningHubDB = getDb(),
): PlanState {
  const plan = db
    .select()
    .from(pageLearningPlans)
    .where(
      and(
        eq(pageLearningPlans.workspaceId, workspaceId),
        eq(pageLearningPlans.targetPageId, targetPageId),
      ),
    )
    .get()
  if (!plan) return { items: [], locked: false }
  const items = db
    .select()
    .from(pageLearningPlanItems)
    .where(eq(pageLearningPlanItems.planId, plan.id))
    .orderBy(asc(pageLearningPlanItems.position))
    .all()
    .map((row) => ({ conceptId: row.conceptId, position: row.position }))
  return {
    items,
    locked: plan.locked,
    ...(plan.lockReason ? { lockReason: plan.lockReason } : {}),
  }
}

/** Write the items a plan is missing. Accepting the same path twice changes nothing. */
export function acceptLearningPath(
  input: { workspaceId: string; targetPageId: string; items: readonly PlanItem[]; now: number },
  db: LearningHubDB = getDb(),
): PlanState {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const id = planIdFor(input.workspaceId, input.targetPageId)
    const existing = handle
      .select()
      .from(pageLearningPlans)
      .where(eq(pageLearningPlans.id, id))
      .get()
    if (!existing) {
      handle
        .insert(pageLearningPlans)
        .values({
          id,
          workspaceId: input.workspaceId,
          targetPageId: input.targetPageId,
          locked: false,
          lockReason: null,
          createdAt: input.now,
          updatedAt: input.now,
        })
        .run()
    }
    const current = new Set(
      handle
        .select()
        .from(pageLearningPlanItems)
        .where(eq(pageLearningPlanItems.planId, id))
        .all()
        .map((row) => row.conceptId),
    )
    for (const item of input.items) {
      if (current.has(item.conceptId)) continue
      handle
        .insert(pageLearningPlanItems)
        .values({
          planId: id,
          conceptId: item.conceptId,
          position: item.position,
          createdAt: input.now,
        })
        .run()
    }
    handle
      .update(pageLearningPlans)
      .set({ updatedAt: input.now })
      .where(eq(pageLearningPlans.id, id))
      .run()
    return readLearningPlan(input.workspaceId, input.targetPageId, handle)
  }, db)
}

/** Lock or unlock a plan. A lock keeps its reason so a refusal can name it. */
export function setLearningPlanLock(
  input: {
    workspaceId: string
    targetPageId: string
    locked: boolean
    lockReason?: string | null
    now: number
  },
  db: LearningHubDB = getDb(),
): PlanState {
  return withTransaction((tx) => {
    const handle = tx as unknown as LearningHubDB
    const id = planIdFor(input.workspaceId, input.targetPageId)
    const existing = handle
      .select()
      .from(pageLearningPlans)
      .where(eq(pageLearningPlans.id, id))
      .get()
    if (!existing) {
      handle
        .insert(pageLearningPlans)
        .values({
          id,
          workspaceId: input.workspaceId,
          targetPageId: input.targetPageId,
          locked: input.locked,
          lockReason: input.locked ? (input.lockReason ?? null) : null,
          createdAt: input.now,
          updatedAt: input.now,
        })
        .run()
    } else {
      handle
        .update(pageLearningPlans)
        .set({
          locked: input.locked,
          lockReason: input.locked ? (input.lockReason ?? null) : null,
          updatedAt: input.now,
        })
        .where(eq(pageLearningPlans.id, id))
        .run()
    }
    return readLearningPlan(input.workspaceId, input.targetPageId, handle)
  }, db)
}
