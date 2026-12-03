/**
 * /api/collab/ops (spec 09-collaboration COL-001, ADR 0005): the page op log.
 *
 * GET  ?workspaceId=&pageId=&after=&limit=   ops after sequence number `after`, in arrival order, with the
 *      page's last sequence number and whether more remain. A client keeps the last number it applied.
 * POST ?workspaceId=  { pageId, replica, ops[] }   append a batch (at most 500). Ops already stored are
 *      ignored, so a retry is safe. Answers with how many were new and the last sequence number.
 *
 * Every method calls requirePrincipal first. Reading needs `collab.read` and appending needs
 * `collab.edit`; the owner's session holds both. Every op is validated with the core schema, and an
 * insert must carry the sender's own replica id, so one replica cannot mint ids as another. The server
 * orders opaque JSON by arrival and never merges: merging is the client's job, which keeps the log
 * usable when the payloads are encrypted later. A page outside the principal's workspace answers 404.
 */
import { z } from 'zod'
import { collabOpsRepo } from '@learning-hub/db'
import { opCreatedBy, opStorageKey, opsBatchSchema, type Op } from '@learning-hub/core/collab-merge'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageAction, pageScope } from '../../pages/route'
import { scopedPage } from '../../pages/_collab'

const READ_CAPABILITY = 'collab.read'
const EDIT_CAPABILITY = 'collab.edit'

const noStore = { 'cache-control': 'no-store' }
const PAGE_LIMIT = 500

const getQuery = z
  .object({
    workspaceId: z.string(),
    pageId: z.string().min(1).max(128),
    after: z.coerce.number().int().min(0).default(0),
    limit: z.coerce.number().int().min(1).max(PAGE_LIMIT).default(PAGE_LIMIT),
  })
  .strict()
const postQuery = z.object({ workspaceId: z.string() }).strict()

type Caller = ReturnType<typeof requirePrincipal>

function scoped(req: Request, principal: Caller, pageId: string) {
  const workspaceId = pageScope(req)
  if (principal.workspaceId !== null && principal.workspaceId !== workspaceId) {
    throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
  }
  scopedPage(pageId, workspaceId)
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const principal = requirePrincipal(req, { capability: READ_CAPABILITY })
  const query = readQuery(req, getQuery)
  return pageAction(() => {
    scoped(req, principal, query.pageId)
    const rows = collabOpsRepo.listOpsSince(query.pageId, query.after, query.limit + 1)
    const hasMore = rows.length > query.limit
    const page = hasMore ? rows.slice(0, query.limit) : rows
    return Response.json(
      {
        ok: true,
        ops: page.map((r) => ({ seq: r.id, replica: r.replica, op: JSON.parse(r.opJson) as Op })),
        lastSeq: collabOpsRepo.lastSeq(query.pageId),
        nextAfter: page.length ? page[page.length - 1]!.id : query.after,
        hasMore,
      },
      { headers: noStore },
    )
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const principal = requirePrincipal(req, { capability: EDIT_CAPABILITY })
  readQuery(req, postQuery)
  const body = await readJson(req, opsBatchSchema)
  return pageAction(() => {
    scoped(req, principal, body.pageId)
    const bad = body.ops.findIndex((op) => !opCreatedBy(op as Op, body.replica))
    if (bad >= 0) {
      throw new ApiError(400, 'An op was created by another replica', { index: bad })
    }
    const stored = body.ops.map((op) => ({
      opKey: opStorageKey(op as Op),
      replica: body.replica,
      opJson: JSON.stringify(op),
    }))
    const result = collabOpsRepo.appendOps(body.pageId, stored)
    return Response.json({ ok: true, ...result }, { status: 201, headers: noStore })
  })
})
