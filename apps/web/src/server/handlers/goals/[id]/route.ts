import { z } from 'zod'
import { eventBus } from '@learning-hub/core/events'
import { MAX_IF_THEN_CHARS, validateWoopGoal } from '@learning-hub/core/motivation'
import { deleteGoal, getGoal, updateGoal } from '@learning-hub/db/repos/goals'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireRowInCallerWorkspace } from '@/server/row-workspace'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit'],
} as const

type Params = { params: Promise<{ id: string }> }

const patchGoalSchema = z.object({
  wish: z.string().optional(),
  outcome: z.string().nullable().optional(),
  obstacle: z.string().nullable().optional(),
  ifThenPlan: z.string().nullable().optional(),
  // structured implementation intention (Gollwitzer & Sheeran 2006, d = 0.65)
  ifCondition: z.string().max(MAX_IF_THEN_CHARS).nullable().optional(),
  thenAction: z.string().max(MAX_IF_THEN_CHARS).nullable().optional(),
  dueDate: z.string().nullable().optional(),
  status: z.enum(['active', 'done', 'dropped']).optional(),
  progressPct: z.number().optional(),
})

/** PATCH /api/goals/[id] — edit WOOP fields, status, or progress. */
export const PATCH = withRoute(async (req: Request, { params }: Params) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const { id } = await params
  const goalId = Number.parseInt(id, 10)
  if (!Number.isInteger(goalId)) return Response.json({ error: 'Invalid id' }, { status: 400 })

  const existing = getGoal(goalId)
  if (!existing) return Response.json({ error: 'Goal not found' }, { status: 404 })
  requireRowInCallerWorkspace(existing.workspaceId, principal.workspaceId)

  const body = await readJson(req, patchGoalSchema)
  // sent-and-empty clears the field (→ null); absent keeps the stored value
  const cleared = (v: string | null | undefined, current: string | null): string | null => {
    if (v === undefined || v === null) return v === null ? null : current
    return v.trim() !== '' ? v : null
  }

  const next = {
    wish: body.wish?.trim() || existing.wish,
    outcome: cleared(body.outcome, existing.outcome),
    obstacle: cleared(body.obstacle, existing.obstacle),
    ifThenPlan: cleared(body.ifThenPlan, existing.ifThenPlan),
    ifCondition: cleared(body.ifCondition, existing.ifCondition),
    thenAction: cleared(body.thenAction, existing.thenAction),
    dueDate: cleared(body.dueDate, existing.dueDate),
    status: body.status ?? existing.status,
    progressPct:
      body.progressPct !== undefined && Number.isFinite(body.progressPct)
        ? Math.min(100, Math.max(0, body.progressPct))
        : existing.progressPct,
  }

  const validation = validateWoopGoal({
    wish: next.wish,
    outcome: next.outcome,
    obstacle: next.obstacle,
    ifThenPlan: next.ifThenPlan,
    ifCondition: next.ifCondition,
    thenAction: next.thenAction,
    dueDate: next.dueDate,
  })
  if (!validation.ok)
    return Response.json(
      { error: validation.errors.join(' '), errors: validation.errors },
      { status: 400 },
    )

  const { goal: row, completedJustNow } = updateGoal(goalId, next)

  // Fact after the write: a WOOP goal reached `done` for the first time.
  if (row && completedJustNow) {
    eventBus.emit('goal.completed', { goalId: row.id })
  }

  return Response.json({ goal: row })
})

/** DELETE /api/goals/[id] */
export const DELETE = withRoute(async (req: Request, { params }: Params) => {
  const principal = requirePrincipal(req, { capability: 'content.delete' })
  const { id } = await params
  const goalId = Number.parseInt(id, 10)
  if (!Number.isInteger(goalId)) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const row = getGoal(goalId)
  if (row) requireRowInCallerWorkspace(row.workspaceId, principal.workspaceId)
  deleteGoal(goalId)
  return Response.json({ ok: true })
})
