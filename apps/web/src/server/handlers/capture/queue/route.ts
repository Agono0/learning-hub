/**
 * /api/capture/queue (spec 17.08 CRL-007, board #2065 CAP-8): the server side capture queue, seen from
 * any device.
 *
 * GET answers { queue, counts }: the caller's own rows in line order (waiting first, parked last) and
 * the numbers a console prints, `{ queued, sending, parked, total }`. POST { clientId, path, bodyRef }
 * puts one capture on the line and answers { ok, item, created }; the same client id again returns the
 * row it already made, so a device that retries the hand-off adds nothing. The body is never sent
 * here: `bodyRef` only says where it is kept.
 *
 * Both are scoped to the signed-in actor. No account or actor id is read from the query or the
 * payload, so one person's queue never shows or takes another's rows.
 */
import { z } from 'zod'
import * as captureQueueRepo from '@learning-hub/db/repos/capture-queue'
import { readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['capture.organize', 'capture.read'],
} as const

/** Only the capture write paths a drain sends to; anything else is not a queueable capture. */
const CAPTURE_PATH = /^\/api\/(hud\/capture|capture\/[a-z0-9][a-z0-9/-]*)$/

const bodySchema = z
  .object({
    clientId: z.string().min(1).max(80),
    path: z.string().min(1).max(200).regex(CAPTURE_PATH),
    bodyRef: z.string().min(1).max(200),
  })
  .strict()

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'capture.read')
  const queue = captureQueueRepo.listQueue(principal.actorId)
  const parked = queue.filter((r) => r.state === 'parked').length
  const sending = queue.filter((r) => r.state === 'sending').length
  return Response.json({
    queue,
    counts: { queued: queue.length - parked - sending, sending, parked, total: queue.length },
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'capture.organize')
  const body = await readJson(req, bodySchema)
  const before = captureQueueRepo
    .listQueue(principal.actorId)
    .some((r) => r.clientId === body.clientId)
  const item = captureQueueRepo.enqueue({
    account: principal.actorId,
    clientId: body.clientId,
    path: body.path,
    bodyRef: body.bodyRef,
  })
  return Response.json({ ok: true, item, created: !before })
})
