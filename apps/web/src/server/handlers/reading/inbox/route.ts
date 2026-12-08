/**
 * /api/reading/inbox — the reading inbox (spec 18/06 RWF-009).
 *
 * GET answers the queue in display order with its per-reason counts, what "continue reading" would
 * open, and which of the three states the queue is in (empty, all read, waiting). The counts are
 * computed from the same rows the list returned, so the header can never disagree with the list.
 *
 * POST saves one thing to read later. A duplicate is not an error: the stored row comes back with
 * `duplicate: true` and a 200, because saving the same link twice is a thing people do.
 */
import { z } from 'zod'
import * as readingInboxRepo from '@learning-hub/db/repos/reading-inbox'
import {
  nextUnread,
  queueState,
  reasonCounts,
  sortReadingQueue,
  type QueueReason,
} from '@learning-hub/core/reading/inbox'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { sourcesWorkspace } from '../_workspace'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'reading.read'],
} as const

const reasonSchema = z.enum(['this_week', 'reference', 'course', 'fun']).nullable()

const addSchema = z
  .object({
    title: z.string().trim().max(500).optional(),
    url: z.string().trim().max(4000).optional(),
    sourceId: z.number().int().positive().optional(),
    reason: reasonSchema.optional(),
    folder: z.string().trim().max(500).nullable().optional(),
  })
  .refine((body) => Boolean(body.url) || Boolean(body.sourceId) || Boolean(body.title), {
    message: 'a queue item needs a title, a url or a source',
  })

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'reading.read' })
  const workspaceId = sourcesWorkspace(principal)
  const url = new URL(req.url)
  const includeRead = url.searchParams.get('read') === 'all'
  const items = sortReadingQueue(readingInboxRepo.listReadingQueue({ includeRead, workspaceId }))
  return Response.json({
    items,
    counts: reasonCounts(items),
    next: nextUnread(items),
    state: queueState(items),
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const workspaceId = sourcesWorkspace(principal)
  const body = await readJson(req, addSchema)
  const saved = readingInboxRepo.addReadingQueueItem(
    {
      title: body.title ?? '',
      url: body.url ?? null,
      sourceId: body.sourceId ?? null,
      reason: (body.reason ?? null) as QueueReason,
      folder: body.folder ?? null,
    },
    { workspaceId },
  )
  return Response.json(
    { ok: true, duplicate: saved.duplicate, item: saved.item },
    { status: saved.duplicate ? 200 : 201 },
  )
})
