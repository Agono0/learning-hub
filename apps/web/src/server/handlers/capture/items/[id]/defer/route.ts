/**
 * POST /api/capture/items/[id]/defer — defer a capture to a later date (after today, at most 30 days).
 * 200 with { item }; 404 for an unknown capture; the other statuses are in repos/capture-inbox.ts.
 */
import { z } from 'zod'
import { deferCapture } from '@learning-hub/db/repos/capture-inbox'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { captureOwnerGuard } from '../../../owner-guard'

export const access = { public: false, scope: 'actor', capability: 'capture.organize' } as const

type Ctx = { params: Promise<{ id: string }> }

const bodySchema = z.object({
  date: z.string(),
  today: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/)
    .optional(),
})

export const POST = withRoute(async (req: Request, ctx: Ctx) => {
  const principal = requirePrincipal(req, { capability: 'capture.organize' })
  const id = Number((await ctx.params).id)
  if (!Number.isInteger(id) || id <= 0)
    return Response.json({ error: 'Invalid id' }, { status: 400 })
  const refusal = captureOwnerGuard(principal, id)
  if (refusal !== null) return refusal
  const body = await readJson(req, bodySchema)
  const result = deferCapture(id, body.date, { today: body.today })
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status })
  return Response.json({ item: result.item })
})
