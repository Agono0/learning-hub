import { z } from 'zod'
import { deleteHabit, getHabit, updateHabit } from '@learning-hub/db/repos/habits'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireRowInCallerWorkspace } from '@/server/row-workspace'
import { ROUTE_CAPABILITIES } from '@learning-hub/core/workspace/capabilities'

export const access = { public: false, scope: 'actor', capability: 'habits.write' } as const

type Params = { params: Promise<{ id: string }> }

const patchHabitSchema = z.object({
  name: z.string().optional(),
  cue: z.string().optional(),
  cueType: z.string().optional(),
  craving: z.string().optional(),
  response: z.string().optional(),
  reward: z.string().optional(),
  anchor: z.string().optional(),
  order: z.number().int().optional(),
  archived: z.boolean().optional(),
})

/** PATCH /api/habits/[id] — edit fields or archive. */
export const PATCH = withRoute(async (req: Request, { params }: Params) => {
  const principal = requirePrincipal(req, { capability: ROUTE_CAPABILITIES.habitsWrite })
  const { id } = await params
  const habitId = Number.parseInt(id, 10)
  if (!Number.isInteger(habitId)) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const existing = getHabit(habitId)
  if (!existing) return Response.json({ error: 'Habit not found' }, { status: 404 })
  requireRowInCallerWorkspace(existing.workspaceId, principal.workspaceId)

  const body = await readJson(req, patchHabitSchema)
  // present-and-empty clears the field (→ null); absent keeps the stored value
  const pick = (v: string | undefined, current: string | null): string | null => {
    if (v === undefined) return current
    const t = v.trim()
    return t === '' ? null : t
  }

  const row = updateHabit(habitId, {
    name: body.name?.trim() || existing.name,
    cue: pick(body.cue, existing.cue),
    cueType: pick(body.cueType, existing.cueType),
    craving: pick(body.craving, existing.craving),
    response: pick(body.response, existing.response),
    reward: pick(body.reward, existing.reward),
    anchor: pick(body.anchor, existing.anchor),
    order: body.order ?? existing.order,
    archived: body.archived ?? existing.archived,
  })

  return Response.json({ habit: row })
})

/** DELETE /api/habits/[id] — deletes when no logs reference it, otherwise archives. */
export const DELETE = withRoute(async (req: Request, { params }: Params) => {
  const principal = requirePrincipal(req, { capability: ROUTE_CAPABILITIES.habitsWrite })
  const { id } = await params
  const habitId = Number.parseInt(id, 10)
  if (!Number.isInteger(habitId)) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const existing = getHabit(habitId)
  if (existing) requireRowInCallerWorkspace(existing.workspaceId, principal.workspaceId)
  const res = deleteHabit(habitId)
  return Response.json(res)
})
