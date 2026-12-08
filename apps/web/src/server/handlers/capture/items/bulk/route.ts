/**
 * POST /api/capture/items/bulk — discard or defer several captures in one request (ITG-006).
 *
 * Body: `{ ids: number[], action: 'discard' | 'defer', date?: 'YYYY-MM-DD', today?: 'YYYY-MM-DD' }`
 *
 * Accept is not offered here on purpose: it needs a destination, and one destination for thirty captures
 * is a convenience that costs an afternoon to undo. The two actions that are offered are the two a person
 * can take back — a discard is restorable and a deferral returns on its own day.
 *
 * The answer reports what actually happened per id rather than a single count, because a batch that says
 * "12 done" while one capture refused is a lie the page would repeat. A refused id does not stop the
 * batch: the rest still apply, and the caller sees exactly which ones did not.
 */
import { z } from 'zod'
import { deferCapture, discardCapture } from '@learning-hub/db/repos/capture-inbox'
import { planBulkTriage } from '@learning-hub/core/capture/bulk'
import { requirePrincipal } from '@/lib/auth'
import { captureOwnerGuardAll } from '../../owner-guard'
import { ApiError, readJson, withRoute } from '@/lib/api'

export const access = { public: false, scope: 'actor', capability: 'capture.organize' } as const

const bodySchema = z.object({
  ids: z.array(z.number().int()).max(500),
  action: z.string(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
  today: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
})

const REFUSAL_STATUS: Record<string, { status: number; text: string }> = {
  empty: { status: 400, text: 'Pick at least one capture.' },
  'too-many': { status: 400, text: 'That is more than 100 captures in one go.' },
  'invalid-id': { status: 400, text: 'One of those captures is not a real id.' },
  'missing-date': { status: 400, text: 'Pick the day the deferred captures should come back.' },
  'unknown-action': { status: 400, text: 'A batch can discard or defer, nothing else.' },
}

export const POST = withRoute(async (req: Request) => {
  // Every handler this lane touches authenticates first, before it reads the body.
  const principal = requirePrincipal(req, { capability: 'capture.organize' })
  const body = await readJson(req, bodySchema)
  const refusal = captureOwnerGuardAll(principal, body.ids)
  if (refusal !== null) return refusal
  const planned = planBulkTriage({ ids: body.ids, action: body.action, date: body.date })
  if (!planned.ok) {
    const refusal = REFUSAL_STATUS[planned.error] ?? {
      status: 400,
      text: 'That batch is not valid.',
    }
    throw new ApiError(refusal.status, refusal.text)
  }

  const applied: number[] = []
  const failed: { id: number; error: string }[] = []
  for (const id of planned.plan.ids) {
    const result =
      planned.plan.action === 'discard'
        ? discardCapture(id, { today: body.today })
        : deferCapture(id, planned.plan.date!, { today: body.today })
    if (result.ok) applied.push(id)
    else failed.push({ id, error: result.error })
  }

  return Response.json({ action: planned.plan.action, applied, failed })
})
