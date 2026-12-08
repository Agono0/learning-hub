/**
 * /api/reading/trash, the reading source trash (section 5 slice S5-RV5j).
 *
 * GET lists deleted sources still inside their 30 days (expired rows are dropped first, which is
 * the expiry job: it runs on every list and on `DELETE ?expired=1`). POST `{ restoreTrashId }` puts
 * a source back with its highlights, sessions and book rows. DELETE `?id=N` ends one entry's
 * window for good. Sync tombstones are never touched by a purge.
 */
import { z } from 'zod'
import {
  listSourceTrash,
  purgeSource,
  purgeSourceTrash,
  restoreSource,
} from '@learning-hub/db/repos/source-trash'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { sourcesWorkspace } from '../_workspace'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

const restoreSchema = z.object({
  restoreTrashId: z.number().int().positive('restoreTrashId required'),
})

export const GET = withRoute(async (req: Request) => {
  const workspaceId = sourcesWorkspace(requirePrincipal(req, { capability: 'content.read' }))
  purgeSourceTrash()
  return Response.json({ sources: listSourceTrash({ workspaceId }) })
})

export const POST = withRoute(async (req: Request) => {
  const workspaceId = sourcesWorkspace(requirePrincipal(req, { capability: 'content.edit' }))
  const body = await readJson(req, restoreSchema)
  const result = restoreSource(body.restoreTrashId, { workspaceId })
  if (result.ok) return Response.json(result)
  if (result.reason === 'not-found')
    return Response.json({ error: 'not found', code: 'not_found' }, { status: 404 })
  if (result.reason === 'expired') {
    return Response.json(
      { error: 'restore window closed', code: 'restore_window_closed' },
      { status: 410 },
    )
  }
  return Response.json({ error: result.reason, code: result.reason }, { status: 409 })
})

export const DELETE = withRoute(async (req: Request) => {
  const workspaceId = sourcesWorkspace(requirePrincipal(req, { capability: 'content.delete' }))
  const params = new URL(req.url).searchParams
  if (params.get('expired') === '1') {
    return Response.json({ ok: true, purged: purgeSourceTrash() })
  }
  const id = Number(params.get('id'))
  if (!Number.isInteger(id) || id <= 0)
    throw new ApiError(400, 'id required', undefined, 'invalid_source_id')
  if (!purgeSource(id, { workspaceId }))
    return Response.json({ error: 'not found' }, { status: 404 })
  return Response.json({ ok: true })
})
