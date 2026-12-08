import { z } from 'zod'
import { createGoal, getGoal, listGoals, reconcileGoal } from '@learning-hub/db/repos/goals'
import { MAX_IF_THEN_CHARS, validateWoopGoal } from '@learning-hub/core/motivation'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

/** GET /api/goals — WOOP goals, newest first. */
export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  // The list read every goal on the install (#7089). The table carries a workspace, so the route
  // reads it in the caller's scope: the install's own rows plus that workspace, never another's.
  const rows = listGoals({ scope: writeScope(principal) })
  return Response.json({ goals: rows })
})

const createGoalSchema = z.object({
  wish: z.string().optional(),
  outcome: z.string().nullable().optional(),
  obstacle: z.string().nullable().optional(),
  ifThenPlan: z.string().nullable().optional(),
  // structured implementation intention (Gollwitzer & Sheeran 2006, d = 0.65)
  ifCondition: z.string().max(MAX_IF_THEN_CHARS).nullable().optional(),
  thenAction: z.string().max(MAX_IF_THEN_CHARS).nullable().optional(),
  dueDate: z.string().nullable().optional(),
})

/** POST /api/goals — create a WOOP goal (validated: wish + if-then plan shape). */
export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, createGoalSchema)
  const asString = (v?: string | null): string | null =>
    v !== undefined && v !== null && v.trim() !== '' ? v : null
  const wish = body.wish ?? ''
  const outcome = asString(body.outcome)
  const obstacle = asString(body.obstacle)
  const ifThenPlan = asString(body.ifThenPlan)
  const ifCondition = asString(body.ifCondition)
  const thenAction = asString(body.thenAction)
  const dueDate = asString(body.dueDate)

  const validation = validateWoopGoal({
    wish,
    outcome,
    obstacle,
    ifThenPlan,
    ifCondition,
    thenAction,
    dueDate,
  })
  if (!validation.ok) {
    return Response.json(
      { error: validation.errors.join(' '), errors: validation.errors },
      { status: 400 },
    )
  }

  const created = createGoal(writeScope(principal), {
    wish: wish.trim(),
    outcome,
    obstacle,
    ifThenPlan,
    ifCondition,
    thenAction,
    dueDate,
  })
  // One reconciliation path for the three if-then stores and the derived
  // progress/status (spec 31/ECO-1002, ECO-1003), so a new goal never starts
  // with a free-text plan that disagrees with its structured pair.
  const reconciliation = reconcileGoal(created.id)
  const row = reconciliation ? (getGoal(created.id) ?? created) : created
  return Response.json({ goal: row, reconciliation }, { status: 201 })
})
