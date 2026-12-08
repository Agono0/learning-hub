/**
 * POST /api/capture/queue/retry { id } (spec 17.08 CRL-007, board #2065 CAP-8): the user's retry of a
 * queued or parked capture. The item moves to the front of the caller's own queue, is unparked and
 * starts from zero failures. Answers { ok, item, template, queue }: `template` is the note key
 * (`capture.reliability.retryManual`) the console shows, `queue` is the new order so any device can
 * redraw it. 404 for an id that is not the caller's, 409 for an item already sent.
 *
 * The queue is scoped to the signed-in actor; no identity is read from the payload.
 */
import { z } from 'zod'
import * as captureQueueRepo from '@learning-hub/db/repos/capture-queue'
import { readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'capture.organize' } as const

const bodySchema = z.object({ id: z.string().min(1).max(64) })

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'capture.organize')
  const body = await readJson(req, bodySchema)
  const result = captureQueueRepo.retryToFront(principal.actorId, body.id)
  if (!result.ok) {
    return Response.json({ error: result.error, code: result.error }, { status: result.status })
  }
  return Response.json({
    ok: true,
    item: result.item,
    template: result.template,
    queue: captureQueueRepo.listQueue(principal.actorId),
  })
})
