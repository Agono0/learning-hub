/**
 * Review rules (spec 09 COL-038): GET a page's rule and its approval state at the page's current
 * version, POST create or replace the rule. A rule names how many approvals publishing needs, who
 * may approve, and whether the author's own approval counts (default: no).
 */
import { z } from 'zod'
import { hashText } from '@learning-hub/core/history/snapshots'
import { getReviewRule, saveReviewRule } from '@learning-hub/db/repos/review-approvals'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { newId, pageAction, pageScope, requirePageAccess, scopedPage } from '../../pages/_collab'
import { reviewApprovalStatus } from '@learning-hub/db/repos/review-approvals'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

const querySchema = z
  .object({ workspaceId: z.string().optional(), pageId: z.string().min(1) })
  .strict()

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const query = readQuery(req, querySchema)
  requirePageAccess(principal, workspaceId, query.pageId, 'content.read', 'read')
  const page = await pageAction(() => scopedPage(query.pageId, workspaceId))
  const versionHash = hashText(page.markdown)
  return Response.json({
    ok: true,
    me: principal.actorId,
    // Whether this reader may set the rule, so the panel does not offer a control that always
    // refuses. Setting the rule stays with the owner: it decides who counts as the page's author
    // for approvals, so a page editor who could set it could change who has to approve.
    canSetRule: principal.isOwner,
    rule: getReviewRule(query.pageId),
    versionHash,
    status: reviewApprovalStatus({ pageId: query.pageId, currentHash: versionHash }),
  })
})

const createSchema = z
  .object({
    pageId: z.string().min(1),
    requiredApprovals: z.number().int().min(1).max(20),
    reviewerIds: z.array(z.string().min(1)).min(1).max(50),
    selfApproval: z.boolean().optional(),
  })
  .strict()

export const POST = withRoute(async (req: Request) => {
  // Setting the rule stays with the owner, and that is intended rather than a gap (#5722): the rule
  // decides who counts as the page's author for approvals (`reviews/approvals` reads `createdBy`),
  // so a page editor who could set it could change who has to approve. The panel offers the control
  // only when GET answered `canSetRule`, so a member is not shown a button that always refuses.
  const principal = requirePrincipal(req)
  const workspaceId = pageScope(req, 'content.edit')
  const input = await readJson(req, createSchema)
  await pageAction(() => scopedPage(input.pageId, workspaceId))
  const rule = saveReviewRule({
    id: newId('rule'),
    pageId: input.pageId,
    requiredApprovals: input.requiredApprovals,
    reviewerIds: input.reviewerIds,
    selfApproval: input.selfApproval ?? false,
    createdBy: principal.actorId,
  })
  return Response.json({ ok: true, rule }, { status: 201 })
})
