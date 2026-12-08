/**
 * /api/collab/ops (spec 09-collaboration COL-001, ADR 0005): the page op log.
 *
 * GET  ?workspaceId=&pageId=&after=&limit=   ops after sequence number `after`, in arrival order, with the
 *      page's last sequence number and whether more remain. A client keeps the last number it applied.
 * POST ?workspaceId=  { pageId, replica, ops[] }   append a batch (at most 500). Ops already stored are
 *      ignored, so a retry is safe. Answers with how many were new and the last sequence number.
 *
 * Every method calls requirePrincipal first. Reading needs `content.read` and appending needs
 * `collab.edit`; the owner's session holds both. Every op is validated with the core schema, and an
 * insert must carry the sender's own replica id, so one replica cannot mint ids as another. The server
 * orders opaque JSON by arrival and never merges: merging is the client's job, which keeps the log
 * usable when the payloads are encrypted later. A page outside the principal's workspace answers 404.
 */
import { z } from 'zod'
import { appendPageAudit } from '@learning-hub/db/repos/page-audit'
import * as collabOpsRepo from '@learning-hub/db/repos/collab-ops'
import { opCreatedBy, opStorageKey, opsBatchSchema, type Op } from '@learning-hub/core/collab-merge'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import {
  pageAction,
  pageScope,
  requirePageAccess,
  requireWorkspaceWriteSeat,
} from '../../pages/route'
import { scopedPage } from '../../pages/_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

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

function scoped(
  req: Request,
  principal: Caller,
  pageId: string,
  need: 'content.read' | 'content.edit',
) {
  const workspaceId = pageScope(req, need)
  if (principal.workspaceId !== null && principal.workspaceId !== workspaceId) {
    throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
  }
  // The caller's role on THIS page (grants, deny rows, then the seat). `pageScope` cannot do it: the
  // page id is in the query or the body, not the path, so it only proves a seat in the workspace.
  // A page the caller cannot read answers 404, the same as a missing one (PRM-085).
  requirePageAccess(principal, workspaceId, pageId, 'content.read', 'read')
  if (need === 'content.edit') {
    // A page the caller can read and not edit is a 403, not the page 404 (COL-010 rule 3): a sync
    // client that sees 404 drops its queue as though the page were gone.
    try {
      requirePageAccess(principal, workspaceId, pageId, 'content.edit', 'write')
    } catch (error) {
      if (error instanceof ApiError && error.status === 404)
        throw new ApiError(403, 'page_read_only', undefined, 'page_read_only')
      throw error
    }
  }
  scopedPage(pageId, workspaceId)
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  // LH-AUTH: a member reads the page's op log through their page role, checked in `scoped` (this
  // comment used to say so while the code checked the workspace seat only, #5722). Workspace
  // capabilities and page roles are two systems that disagree about members: a member holds no
  // workspace capability at all, so a capability gate here would refuse them one line after
  // allowMember let them in.
  const query = readQuery(req, getQuery)
  return pageAction(() => {
    scoped(req, principal, query.pageId, 'content.read')
    const rows = collabOpsRepo.listOpsSince(query.pageId, query.after, query.limit + 1)
    const hasMore = rows.length > query.limit
    const page = hasMore ? rows.slice(0, query.limit) : rows
    return Response.json(
      {
        ok: true,
        // The actor travels with the op (COL-010 rule 5): an activity entry that names nobody is not
        // an activity entry, and a client showing "who changed this" cannot recover the person from
        // the replica, which is a browser. Null on ops written before migration 540.
        ops: page.map((r) => ({
          seq: r.id,
          replica: r.replica,
          actor: r.actorId ?? null,
          op: JSON.parse(r.opJson) as Op,
        })),
        lastSeq: collabOpsRepo.lastSeq(query.pageId),
        nextAfter: page.length ? page[page.length - 1]!.id : query.after,
        hasMore,
      },
      { headers: noStore },
    )
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  // LH-AUTH: writing ops is a page edit, and the workspace is authorised before the body is read, so a
  // caller with no seat gets 403 rather than a schema complaint. The refusal is 403 for a seat that may
  // read and not write, not the page 404 (COL-010 rule 3): a sync client that sees 404 drops its queue
  // as though the page were gone. The caller's role on the page is judged in `scoped`: a page they
  // cannot read answers 404, one they can read and not edit answers 403. A page in another workspace
  // still answers 404 below, in scopedPage.
  const query = readQuery(req, postQuery)
  requireWorkspaceWriteSeat(principal, query.workspaceId)
  const body = await readJson(req, opsBatchSchema)
  return pageAction(() => {
    scoped(req, principal, body.pageId, 'content.edit')
    const bad = body.ops.findIndex((op) => !opCreatedBy(op as Op, body.replica))
    if (bad >= 0) {
      throw new ApiError(400, 'An op was created by another replica', { index: bad })
    }
    const stored = body.ops.map((op) => ({
      opKey: opStorageKey(op as Op),
      replica: body.replica,
      opJson: JSON.stringify(op),
      // The principal settled above is the author of every op in this batch: a replica posts only its
      // own (checked immediately above), so the batch has one person behind it.
      actorId: principal.actorId,
    }))
    const result = collabOpsRepo.appendOps(body.pageId, stored)
    // LH-AUTH: appending ops is a page edit, and the caller settled above is the author of the ops
    // in this batch - a replica posts only its own. Without this row a remote edit landed on the
    // page with nobody's name on it, while the blocks save path recorded the persister.
    appendPageAudit({
      workspaceId: query.workspaceId,
      pageId: body.pageId,
      action: 'edit',
      actorId: principal.actorId,
      detail: `ops: ${body.ops.length} ${body.ops.length === 1 ? 'op' : 'ops'}`,
    })
    return Response.json({ ok: true, ...result }, { status: 201, headers: noStore })
  })
})
