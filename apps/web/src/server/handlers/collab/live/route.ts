/**
 * /api/collab/live (spec 09-collaboration COL-001, ADR 0005): the live editing switch of a page
 * workspace, and the rollback flag.
 *
 * GET ?workspaceId=   { live }   `content.read`. Off unless switched on.
 * PUT ?workspaceId=  { live }    `settings.workspace`. Turning it off stops live sync on the next load
 *      and deletes no ops. Turning it on again first realigns every seeded page's log with its saved
 *      blocks (`collabSeedRepo.reconcilePage`, ADR 0005 re-entry), so edits made while it was off are
 *      not clobbered by the older log; the reconcile runs before the flag flips, so a failed one keeps
 *      the flag off, and it runs only on the off-to-on transition, never while already live.
 *
 * Every method calls requirePrincipal first. A workspace the principal is not in answers 403.
 */
import { z } from 'zod'
import { readPageBlocks } from '@learning-hub/db/repos/blocks'
import { listStoredPages } from '@learning-hub/db/repos/pages'
import * as collabFlagRepo from '@learning-hub/db/repos/collab-flag'
import * as collabSeedRepo from '@learning-hub/db/repos/collab-seed'
import { seedBlocksFromTree } from '@learning-hub/core/collab-merge'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.read', 'settings.workspace'],
} as const

const noStore = { 'cache-control': 'no-store' }
const query = z.object({ workspaceId: z.string() }).strict()
const putBody = z.object({ live: z.boolean() }).strict()

type Caller = ReturnType<typeof requirePrincipal>

function scoped(req: Request, principal: Caller): string {
  const workspaceId = pageScope(req, 'content.read')
  if (principal.workspaceId !== null && principal.workspaceId !== workspaceId) {
    throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
  }
  return workspaceId
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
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
    if (body.live && !collabFlagRepo.isLive(workspaceId)) {
      const pages = new Set(listStoredPages(workspaceId).map((p) => p.id))
      for (const pageId of collabSeedRepo.listSeededPageIds()) {
        if (pages.has(pageId)) {
          collabSeedRepo.reconcilePage(pageId, () => seedBlocksFromTree(readPageBlocks(pageId)))
        }
      }
    }
    collabFlagRepo.setLive(workspaceId, body.live)
    return Response.json({ ok: true, live: body.live }, { headers: noStore })
  })
})
