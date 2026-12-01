/**
 * /api/collab/live (spec 09-collaboration COL-001, ADR 0005): the live editing switch of a page
 * workspace, and the rollback flag.
 *
 * GET ?workspaceId=   { live }   `collab.read`. Off unless switched on.
 * PUT ?workspaceId=  { live }    `settings.workspace`. Turning it off stops live sync on the next load
 *      and deletes no ops; turning it on again resumes from the stored log.
 *
 * Every method calls requirePrincipal first. A workspace the principal is not in answers 403.
 */
import { z } from 'zod'
import { collabFlagRepo } from '@learning-hub/db'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../../pages/route'

const noStore = { 'cache-control': 'no-store' }
const query = z.object({ workspaceId: z.string() }).strict()
const putBody = z.object({ live: z.boolean() }).strict()

type Caller = ReturnType<typeof requirePrincipal>

function scoped(req: Request, principal: Caller): string {
  const workspaceId = pageScope(req)
  if (principal.workspaceId !== null && principal.workspaceId !== workspaceId) {
    throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
  }
  return workspaceId
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'collab.read' })
  readQuery(req, query)
  return pageAction(() => {
    const workspaceId = scoped(req, principal)
    return Response.json(
      { ok: true, live: collabFlagRepo.isLive(workspaceId) },
      { headers: noStore },
    )
  })
})

export const PUT = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'settings.workspace' })
  readQuery(req, query)
  const body = await readJson(req, putBody)
  return pageAction(() => {
    const workspaceId = scoped(req, principal)
    collabFlagRepo.setLive(workspaceId, body.live)
    return Response.json({ ok: true, live: body.live }, { headers: noStore })
  })
})
