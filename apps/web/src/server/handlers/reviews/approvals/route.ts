/**
 * Approvals (spec 09 COL-038): POST records one reviewer's decision on the page's current version,
 * GET reads the page's approval state. An approval binds to a version hash, so an edit after it
 * leaves the page "changed since approval" and unsatisfied again.
 */
import { z } from 'zod'
import { hashText } from '@learning-hub/core/history/snapshots'
import {
  getReviewRule,
  recordReviewApproval,
  reviewApprovalStatus,
} from '@learning-hub/db/repos/review-approvals'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import {
  newId,
  pageAction,
  pageScope,
  refuse,
  requirePageAccess,
  scopedPage,
} from '../../pages/_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

const querySchema = z
  .object({ workspaceId: z.string().optional(), pageId: z.string().min(1) })
  .strict()

export const GET = withRoute(async (req: Request) => {
  // A member may read the state; the seat is checked by pageScope and the page below.
  const principal = requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const query = readQuery(req, querySchema)
  requirePageAccess(principal, workspaceId, query.pageId, 'content.read', 'read')
  const page = await pageAction(() => scopedPage(query.pageId, workspaceId))
  const versionHash = hashText(page.markdown)
  return Response.json({
    ok: true,
    /** Who is asking, so the panel knows whether it is a reviewer. */
    me: principal.actorId,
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
  // A reviewer may be a member, not only the owner: their seat and their access to the page decide.
  const principal = requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const input = await readJson(req, decideSchema)
  requirePageAccess(principal, workspaceId, input.pageId, 'content.read', 'write')
  const page = await pageAction(() => scopedPage(input.pageId, workspaceId))
  const outcome = recordReviewApproval({
    id: newId('appr'),
    pageId: input.pageId,
    versionHash: hashText(page.markdown),
    // The reviewer is the signed-in person, never a name from the request body.
    reviewerId: principal.actorId,
    // Pages carry no author column yet: the person who set the rule is the page's owner for the
    // author check, and without a rule the refusal comes from the missing rule.
    authorId: getReviewRule(input.pageId)?.createdBy ?? principal.actorId,
    decision: input.decision,
    comment: input.comment ?? null,
  })
  if (!outcome.ok) refuse(outcome.key)
  return Response.json(
    { ok: true, approval: outcome.approval, status: outcome.status },
    { status: 201 },
  )
})
