/**
 * /api/reading/inbox/[id] — one queue item (spec 18/06 RWF-009 rules 1, 4 and 5).
 *
 * PATCH changes the reason, the title, the folder or the read state. Clearing a reason is
 * `{ reason: null }` and keeps the item (rule 5); marking it read is `{ read: true }` and keeps the
 * row, because reading something is not deleting it. DELETE is the only way to remove an item, so the
 * two intentions are separate calls and the screen can ask which one it means.
 */
import { z } from 'zod'
import * as readingInboxRepo from '@learning-hub/db/repos/reading-inbox'
import type { QueueReason } from '@learning-hub/core/reading/inbox'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { sourcesWorkspace } from '../../_workspace'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit'],
} as const

const patchSchema = z.object({
  reason: z.enum(['this_week', 'reference', 'course', 'fun']).nullable().optional(),
  title: z.string().trim().min(1).max(500).optional(),
  folder: z.string().trim().max(500).nullable().optional(),
  read: z.boolean().optional(),
})

function parseId(raw: string): number {
  const id = Number(raw)
  if (!Number.isInteger(id) || id <= 0)
    throw new ApiError(400, 'invalid id', undefined, 'invalid_id')
  return id
}

export const PATCH = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const workspaceId = sourcesWorkspace(principal)
  const { id } = await ctx.params
  const body = await readJson(req, patchSchema)
  const item = readingInboxRepo.updateReadingQueueItem(
    parseId(id),
    {
      reason: body.reason as QueueReason | undefined,
      title: body.title,
      folder: body.folder,
      read: body.read,
    },
    { workspaceId },
  )
  if (!item) return Response.json({ error: 'not found', code: 'not_found' }, { status: 404 })
  return Response.json({ ok: true, item })
})

export const DELETE = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'content.delete' })
  const workspaceId = sourcesWorkspace(principal)
  const { id } = await ctx.params
  const removed = readingInboxRepo.deleteReadingQueueItem(parseId(id), { workspaceId })
  if (!removed) return Response.json({ error: 'not found', code: 'not_found' }, { status: 404 })
  return Response.json({ ok: true })
})
