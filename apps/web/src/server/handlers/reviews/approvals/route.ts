/**
 * Approvals (spec 09 COL-038): POST records one reviewer's decision on the page's current version,
 * GET reads the page's approval state. An approval binds to a version hash, so an edit after it
 * leaves the page "changed since approval" and unsatisfied again.
 */
import { z } from 'zod'
import { hashText } from '@learning-hub/core/history/snapshots'
import { recordReviewApproval, reviewApprovalStatus } from '@learning-hub/db'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import {
  LOCAL_ACTOR_ID,
  newId,
  pageAction,
  pageScope,
  refuse,
  scopedPage,
} from '../../pages/_collab'

const querySchema = z
  .object({ workspaceId: z.string().optional(), pageId: z.string().min(1) })
  .strict()

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const workspaceId = pageScope(req)
  const query = readQuery(req, querySchema)
  const page = await pageAction(() => scopedPage(query.pageId, workspaceId))
  const versionHash = hashText(page.markdown)
  return Response.json({
    ok: true,
    versionHash,
    status: reviewApprovalStatus({ pageId: query.pageId, currentHash: versionHash }),
  })
})

const decideSchema = z
  .object({
    pageId: z.string().min(1),
    /** Ignored: the reviewer is always the signed-in person, never a name the caller supplies. */
    reviewerId: z.unknown().optional(),
    decision: z.enum(['approved', 'rejected']),
    comment: z.string().max(2000).nullable().optional(),
  })
  .strict()

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const workspaceId = pageScope(req)
  const input = await readJson(req, decideSchema)
  const page = await pageAction(() => scopedPage(input.pageId, workspaceId))
  const outcome = recordReviewApproval({
    id: newId('appr'),
    pageId: input.pageId,
    versionHash: hashText(page.markdown),
    // The reviewer is the signed-in person (the collaboration actor), never the request body.
    reviewerId: LOCAL_ACTOR_ID,
    authorId: LOCAL_ACTOR_ID,
    decision: input.decision,
    comment: input.comment ?? null,
  })
  if (!outcome.ok) refuse(outcome.key)
  return Response.json(
    { ok: true, approval: outcome.approval, status: outcome.status },
    { status: 201 },
  )
})
