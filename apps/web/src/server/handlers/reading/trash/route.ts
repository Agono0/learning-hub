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
  LOCAL_WORKSPACE_ID,
  listSourceTrash,
  purgeSource,
  purgeSourceTrash,
  restoreSource,
  sourceTrashWorkspace,
} from '@learning-hub/db'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const restoreSchema = z.object({
  restoreTrashId: z.number().int().positive('restoreTrashId required'),
})

export const GET = withRoute(async (req: Request) => {
  // The trash is listed for the caller's workspace, not for the install: an entry belongs to the
  // workspace its source was in, which the row now carries as a column (728).
  const principal = requirePrincipal(req)
  purgeSourceTrash()
  const workspaceId = principal.workspaceId ?? LOCAL_WORKSPACE_ID
  return Response.json({ sources: listSourceTrash({ workspaceId }) })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, restoreSchema)
  const workspaceId = principal.workspaceId ?? LOCAL_WORKSPACE_ID
  if ((sourceTrashWorkspace(body.restoreTrashId) ?? LOCAL_WORKSPACE_ID) !== workspaceId)
    return Response.json({ error: 'not found' }, { status: 404 })
  const result = restoreSource(body.restoreTrashId)
  if (result.ok) return Response.json(result)
  if (result.reason === 'not-found') return Response.json({ error: 'not found' }, { status: 404 })
  if (result.reason === 'expired') {
    return Response.json({ error: 'restore window closed' }, { status: 410 })
  }
  return Response.json({ error: result.reason }, { status: 409 })
})

export const DELETE = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const workspaceId = principal.workspaceId ?? LOCAL_WORKSPACE_ID
  const params = new URL(req.url).searchParams
  if (params.get('expired') === '1') {
    return Response.json({ ok: true, purged: purgeSourceTrash() })
  }
  const id = Number(params.get('id'))
  if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, 'id required')
  // "Not yours" and "does not exist" are the same answer.
  if ((sourceTrashWorkspace(id) ?? LOCAL_WORKSPACE_ID) !== workspaceId)
    return Response.json({ error: 'not found' }, { status: 404 })
  if (!purgeSource(id)) return Response.json({ error: 'not found' }, { status: 404 })
  return Response.json({ ok: true })
})
