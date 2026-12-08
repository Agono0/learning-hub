import { z } from 'zod'
import { dayKey } from '@learning-hub/core/streaks'
import { validateStackAfter } from '@learning-hub/core/habits/stack'
import {
  getHabitPlan,
  saveHabitPlan,
  validateHabitPlanPatch,
  type HabitPlanPatch,
} from '@learning-hub/db/repos/habit-plans'
import { getHabit, listHabits } from '@learning-hub/db/repos/habits'
import { readJson, tzOffsetFromQuery, tzOffsetSchema, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { ROUTE_CAPABILITIES } from '@learning-hub/core/workspace/capabilities'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['habits.read', 'habits.write'],
} as const

type Params = { params: Promise<{ id: string }> }

const dateText = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')

const scheduleSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('daily') }),
  z.object({
    type: z.literal('weekdays'),
    days: z.array(z.number().int().min(0).max(6)),
  }),
  z.object({ type: z.literal('timesPerWeek'), times: z.number().int() }),
  z.object({ type: z.literal('everyNDays'), n: z.number().int(), anchor: dateText }),
])

const planSchema = z.object({
  schedule: scheduleSchema.optional(),
  target: z
    .object({ unit: z.enum(['count', 'minutes', 'pages']), value: z.number() })
    .nullable()
    .optional(),
  pausedFrom: dateText.nullable().optional(),
  pausedTo: dateText.nullable().optional(),
  reminderMinutes: z.number().int().nullable().optional(),
  stackAfter: z.string().nullable().optional(),
  weekStart: z.union([z.literal(0), z.literal(1), z.literal(6)]).optional(),
  lateNight: z.boolean().optional(),
  /** The client's practice profile switch; the prayer anchor is accepted only when true (AMB-306). */
  practiceEnabled: z.boolean().optional(),
  tzOffset: tzOffsetSchema,
})

function parseId(id: string): number | null {
  const n = Number.parseInt(id, 10)
  return Number.isInteger(n) ? n : null
}

/** GET /api/habits/[id]/plan: the saved plan, or null when the defaults apply. */
export const GET = withRoute(async (req: Request, { params }: Params) => {
  requirePrincipal(req, { capability: ROUTE_CAPABILITIES.habitsRead })
  const habitId = parseId((await params).id)
  if (habitId === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  if (!getHabit(habitId)) return Response.json({ error: 'Habit not found' }, { status: 404 })
  void tzOffsetFromQuery(req)
  return Response.json({ plan: getHabitPlan(habitId) })
})

/**
 * PUT /api/habits/[id]/plan: save schedule, target, pause range, reminder
 * time, stack parent, week start and the late night option. Every field is
 * optional and validated by the core habit rules; a stack parent that would
 * create a cycle is refused with a message naming both habits.
 */
export const PUT = withRoute(async (req: Request, { params }: Params) => {
  requirePrincipal(req, { capability: ROUTE_CAPABILITIES.habitsWrite })
  const habitId = parseId((await params).id)
  if (habitId === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  if (!getHabit(habitId)) return Response.json({ error: 'Habit not found' }, { status: 404 })
  const { tzOffset, practiceEnabled, ...body } = await readJson(req, planSchema)

  const patch = body as HabitPlanPatch
  const errors = validateHabitPlanPatch(patch)
  if (patch.pausedFrom && patch.pausedTo && patch.pausedFrom > patch.pausedTo) {
    errors.push('The pause must end on or after the day it starts.')
  }
  if (patch.stackAfter) {
    const all = listHabits({ includeArchived: false, tzOffset }).habits.map((h) => ({
      id: String(h.id),
      name: h.name,
      stackAfter: getHabitPlan(h.id)?.stackAfter ?? null,
    }))
    const message = validateStackAfter(
      all,
      String(habitId),
      patch.stackAfter,
      practiceEnabled ? ['prayer-time'] : [],
    )
    if (message) errors.push(message)
  }
  if (errors.length > 0) return Response.json({ error: errors[0], errors }, { status: 400 })

  const plan = saveHabitPlan(habitId, patch, dayKey(new Date(), tzOffset))
  return Response.json({ plan })
})
