/**
 * Access requests (spec 04 PGS-323).
 *
 * GET  /api/pages/[id]/access-requests?workspaceId=&state=open|approved|denied|expired
 * POST /api/pages/[id]/access-requests?workspaceId=  { level, note }
 *   One open request per page, a 24 hour wait after a denial, and a 300 character note; the rules
 *   come from `@learning-hub/core/pages/access-request` so the screen and the server agree.
 */
import { z } from 'zod'
import { createAccessRequest, listAccessRequests } from '@learning-hub/db/repos/access-requests'
import { REQUEST_NOTE_MAX, createRequest } from '@learning-hub/core/pages/access-request'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import {
  conflict,
  newId,
  pageAction,
  pageScope,
  routeId,
  scopedPage,
  type IdContext,
} from '../../_collab'

const querySchema = z
  .object({
    workspaceId: z.string().optional(),
    state: z.enum(['open', 'approved', 'denied', 'expired']).optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request, ctx: IdContext) => {
  // LH-AUTH: who asked for access is a description of the page's access state, so this is gated at
  // the capability that governs granting access, not at a read. The same capability decides who
  // may approve a request, so the reader and the decider are the same audience.
  requirePrincipal(req, { allowMember: true })
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req, 'sharing.invite')
  const query = readQuery(req, querySchema)
  return pageAction(() => {
    scopedPage(pageId, workspaceId)
    return Response.json({ requests: listAccessRequests({ pageId, state: query.state }) })
  })
})

const bodySchema = z
  .object({
    level: z.enum(['full', 'edit', 'comment', 'view']).default('view'),
    note: z.string().max(REQUEST_NOTE_MAX).default(''),
  })
  .strict()

export const POST = withRoute(async (req: Request, ctx: IdContext) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const pageId = await routeId(ctx)
  const workspaceId = pageScope(req, 'content.read')
  const input = await readJson(req, bodySchema)
  return pageAction(() => {
    scopedPage(pageId, workspaceId)
    const result = createRequest({
      id: newId('req'),
      pageId,
      userId: principal.actorId,
      level: input.level,
      note: input.note,
      at: Date.now(),
      existing: listAccessRequests({ pageId }),
    })
    if (!result.ok) {
      // The note limit is the one refusal here that names a number, so the number rides along in
      // the body (`params`) and the surface renders it instead of hardcoding 300 in its copy.
      if (result.key === 'access.request.note-too-long') conflict(result.key, 400, result.params)
      conflict(result.key, 409)
    }
    const saved = createAccessRequest({
      id: result.request.id,
      pageId,
      userId: principal.actorId,
      level: result.request.level,
      note: result.request.note,
    })
    return Response.json({ request: saved }, { status: 201 })
  })
})
