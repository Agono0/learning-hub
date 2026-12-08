/**
 * /api/collab/seed (spec 09-collaboration COL-001, ADR 0005): the one-time snapshot seed.
 *
 * GET  ?workspaceId=&pageId=   whether live editing is on for the workspace (`collab_flags`), whether the
 *      page was already seeded, and the page's last op sequence number.
 * POST ?workspaceId=  { pageId }   turn the page's saved text blocks into the first ops of its log.
 *      Refused with 409 `collab_off` while the workspace flag is off. Safe to repeat: a seeded page
 *      answers `seeded: false` and nothing is written. The blocks are read inside the write transaction,
 *      so an edit made while seeding is either in the seed or an ordinary edit after it.
 *
 * Every method calls requirePrincipal first, then checks the caller's role on the page the request
 * names: `content.read` to look, `content.edit` to seed. Seeding is the first write of the log an op
 * append continues, so it asks for the same need an append does - a stricter capability here (it
 * used to be `collab.edit`, which no role below admin holds) refused an editor a session they were
 * otherwise allowed to have (#5722). A page outside the principal's workspace, or one a deny row
 * hides, answers 404; a page the caller may read and not edit answers 403 `page_read_only`, so a
 * client does not drop its queue as though the page were gone (COL-010 rule 3).
 */
import { z } from 'zod'
import { readPageBlocks } from '@learning-hub/db/repos/blocks'
import * as collabFlagRepo from '@learning-hub/db/repos/collab-flag'
import * as collabOpsRepo from '@learning-hub/db/repos/collab-ops'
import * as collabSeedRepo from '@learning-hub/db/repos/collab-seed'
import { seedBlocksFromTree } from '@learning-hub/core/collab-merge'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope, requirePageAccess } from '../../pages/route'
import { scopedPage } from '../../pages/_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

const noStore = { 'cache-control': 'no-store' }

const getQuery = z.object({ workspaceId: z.string(), pageId: z.string().min(1).max(128) }).strict()
const postQuery = z.object({ workspaceId: z.string() }).strict()
const postBody = z.object({ pageId: z.string().min(1).max(128) }).strict()

type Caller = ReturnType<typeof requirePrincipal>

function scoped(
  req: Request,
  principal: Caller,
  pageId: string,
  need: 'content.read' | 'content.edit',
): string {
  const workspaceId = pageScope(req, 'content.read')
  if (principal.workspaceId !== null && principal.workspaceId !== workspaceId) {
    throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
  }
  // The page id is in the query or the body, so `pageScope` proved a seat in the workspace and
  // nothing more: the caller's role on THIS page is checked here (PRM-085, issue #5722).
  requirePageAccess(principal, workspaceId, pageId, 'content.read', 'read')
  if (need === 'content.edit') {
    try {
      requirePageAccess(principal, workspaceId, pageId, 'content.edit', 'write')
    } catch (error) {
      if (error instanceof ApiError && error.status === 404)
        throw new ApiError(403, 'page_read_only', undefined, 'page_read_only')
      throw error
    }
  }
  scopedPage(pageId, workspaceId)
  return workspaceId
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const query = readQuery(req, getQuery)
  return pageAction(() => {
    const workspaceId = scoped(req, principal, query.pageId, 'content.read')
    return Response.json(
      {
        ok: true,
        live: collabFlagRepo.isLive(workspaceId),
        seeded: collabSeedRepo.isSeeded(query.pageId),
        lastSeq: collabOpsRepo.lastSeq(query.pageId),
      },
      { headers: noStore },
    )
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  readQuery(req, postQuery)
  const body = await readJson(req, postBody)
  return pageAction(() => {
    const workspaceId = scoped(req, principal, body.pageId, 'content.edit')
    if (!collabFlagRepo.isLive(workspaceId)) {
      throw new ApiError(409, 'Live editing is off for this workspace', undefined, 'collab_off')
    }
    const result = collabSeedRepo.seedPage(body.pageId, () =>
      seedBlocksFromTree(readPageBlocks(body.pageId)),
    )
    return Response.json(
      { ok: true, ...result },
      { status: result.seeded ? 201 : 200, headers: noStore },
    )
  })
})
