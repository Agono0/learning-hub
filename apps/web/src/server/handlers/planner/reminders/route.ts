/**
 * Planner reminders over HTTP: the times a reminder may fire at, and what happens to the reminders
 * that queued while the device was offline (PLN-141, PLN-142, PLN-215).
 *
 * GET  /api/planner/reminders?workspaceId=&itemStart=
 *      every offset the planner offers, with the time it fires at for that block, or the reason the
 *      reminder is refused when the block is already past.
 * POST /api/planner/reminders?workspaceId= { now, dropStale, queue, blocks, record? }
 *      the reconcile: what is delivered, what is dropped and why, the record that stops a reminder
 *      firing twice, the notice line, and the diagnostic to send once.
 *
 * Every rule is `@learning-hub/core/study-plan-rules/reminders`; this file reads the request and
 * returns what the rules decided. Nothing here schedules anything.
 */
import { z } from 'zod'
import {
  EMPTY_RECORD,
  RECONCILE_WINDOW_MINUTES,
  REMINDER_OFFSETS_MIN,
  reconcileReminders,
  reminderTime,
  takeDiagnostic,
  validateReminder,
  type BlockState,
  type SettledRecord,
} from '@learning-hub/core/study-plan-rules/reminders'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'study.state',
} as const

const WORKSPACE_ID = /^[0-9A-HJKMNP-TV-Z]{26}$/

function scope(req: Request): string {
  // A reminder is the learner's own study state, so the seat is not the whole gate (#6115). A member
  // session is admitted (#6794) because this route reads no row of the learner's: the offsets come
  // from `itemStart` and the reconcile is a pure function over the queue the caller sends, so the
  // only row behind it is the seat `requireWorkspaceMember` proves. What a member's role has to
  // carry is the capability, and `editor` holds `study.state`.
  const principal = requirePrincipal(req, { capability: 'study.state', allowMember: true })
  const workspaceId = new URL(req.url).searchParams.get('workspaceId') ?? ''
  if (!WORKSPACE_ID.test(workspaceId)) throw new ApiError(400, 'A valid workspaceId is required')
  requireWorkspaceMember(principal, workspaceId)
  return workspaceId
}

const querySchema = z
  .object({ workspaceId: z.string(), itemStart: z.coerce.number().int() })
  .strict()

export const GET = withRoute(async (req: Request) => {
  scope(req)
  const query = readQuery(req, querySchema)
  const now = Date.now()
  const options = REMINDER_OFFSETS_MIN.map((minutes) => {
    const checked = validateReminder({ kind: 'offset', minutes }, query.itemStart, now)
    return {
      minutes,
      fireAt: reminderTime({ kind: 'offset', minutes }, query.itemStart),
      ok: checked.ok,
      refusal: checked.ok ? null : checked.reason,
    }
  })
  return Response.json({ windowMinutes: RECONCILE_WINDOW_MINUTES, options })
})

const recordSchema = z
  .object({
    settled: z.record(z.string(), z.enum(['delivered', 'dropped'])),
    droppedCount: z.number().int().min(0),
    diagnosticSent: z.boolean(),
  })
  .strict()

const bodySchema = z
  .object({
    now: z.number().int(),
    dropStale: z.boolean(),
    queue: z
      .array(
        z
          .object({
            id: z.string().min(1).max(80),
            kind: z.enum(['study', 'exam', 'habit', 'review', 'safety', 'account']),
            dueAt: z.number().int(),
            blockId: z.string().max(80).nullable(),
          })
          .strict(),
      )
      .max(500),
    blocks: z.record(z.string(), z.enum(['unchanged', 'moved', 'deleted'])).default({}),
    record: recordSchema.optional(),
  })
  .strict()

export const POST = withRoute(async (req: Request) => {
  scope(req)
  const input = await readJson(req, bodySchema)
  const blocks = input.blocks
  const result = reconcileReminders({
    queue: input.queue,
    record: (input.record ?? EMPTY_RECORD) as SettledRecord,
    now: input.now,
    dropStale: input.dropStale,
    blockState: (blockId: string): BlockState => blocks[blockId] ?? 'unchanged',
  })
  const diagnostic = takeDiagnostic(result.record)
  return Response.json({
    deliver: result.deliver,
    dropped: result.dropped,
    alreadySettled: result.alreadySettled,
    notice: result.notice,
    record: diagnostic ? diagnostic.record : result.record,
    diagnostic: diagnostic ? diagnostic.payload : null,
  })
})
