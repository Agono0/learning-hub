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
  LOCAL_WORKSPACE_ID,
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
  const principal = requirePrincipal(req)
  purgeSourceTrash()
  // The trash used to be listed whole, so a caller saw every trashed source on the install,
  // whichever workspace it came from. The entry's snapshot is where its workspace survives.
  const workspaceId = principal.workspaceId ?? LOCAL_WORKSPACE_ID
  const sources = listSourceTrash().filter(
    (row) => (sourceTrashWorkspace(row.id) ?? LOCAL_WORKSPACE_ID) === workspaceId,
  )
  return Response.json({ sources })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, restoreSchema)
  const workspaceId = principal.workspaceId ?? LOCAL_WORKSPACE_ID
  const entryWorkspace = sourceTrashWorkspace(body.restoreTrashId) ?? LOCAL_WORKSPACE_ID
  if (entryWorkspace !== workspaceId)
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
  const params = new URL(req.url).searchParams
  if (params.get('expired') === '1') {
    return Response.json({ ok: true, purged: purgeSourceTrash() })
  }
  const id = Number(params.get('id'))
  if (!Number.isInteger(id) || id <= 0) throw new ApiError(400, 'id required')
  const workspaceId = principal.workspaceId ?? LOCAL_WORKSPACE_ID
  const entryWorkspace = sourceTrashWorkspace(id) ?? LOCAL_WORKSPACE_ID
  if (entryWorkspace !== workspaceId)
    return Response.json({ error: 'not found' }, { status: 404 })
  if (!purgeSource(id)) return Response.json({ error: 'not found' }, { status: 404 })
  return Response.json({ ok: true })
})
