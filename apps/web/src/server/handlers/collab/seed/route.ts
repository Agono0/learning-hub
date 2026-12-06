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
 * Every method calls requirePrincipal first (`content.read` to look, `collab.edit` to seed). A page
 * outside the principal's workspace answers 404.
 */
import { z } from 'zod'
import { readPageBlocks } from '@learning-hub/db/repos/blocks'
import * as collabFlagRepo from '@learning-hub/db/repos/collab-flag'
import * as collabOpsRepo from '@learning-hub/db/repos/collab-ops'
import * as collabSeedRepo from '@learning-hub/db/repos/collab-seed'
import { seedBlocksFromTree } from '@learning-hub/core/collab-merge'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../../pages/route'
import { scopedPage } from '../../pages/_collab'

const noStore = { 'cache-control': 'no-store' }

const getQuery = z.object({ workspaceId: z.string(), pageId: z.string().min(1).max(128) }).strict()
const postQuery = z.object({ workspaceId: z.string() }).strict()
const postBody = z.object({ pageId: z.string().min(1).max(128) }).strict()

type Caller = ReturnType<typeof requirePrincipal>

function scoped(req: Request, principal: Caller, pageId: string): string {
  const workspaceId = pageScope(req, 'content.read')
  if (principal.workspaceId !== null && principal.workspaceId !== workspaceId) {
    throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
  }
  scopedPage(pageId, workspaceId)
  return workspaceId
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const query = readQuery(req, getQuery)
  return pageAction(() => {
    const workspaceId = scoped(req, principal, query.pageId)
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
  const principal = requirePrincipal(req, { capability: 'collab.edit' })
  readQuery(req, postQuery)
  const body = await readJson(req, postBody)
  return pageAction(() => {
    const workspaceId = scoped(req, principal, body.pageId)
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
