/**
 * Review rules (spec 09 COL-038): GET a page's rule and its approval state at the page's current
 * version, POST create or replace the rule. A rule names how many approvals publishing needs, who
 * may approve, and whether the author's own approval counts (default: no).
 */
import { z } from 'zod'
import { hashText } from '@learning-hub/core/history/snapshots'
import { getReviewRule, saveReviewRule } from '@learning-hub/db'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { LOCAL_ACTOR_ID, newId, pageAction, pageScope, scopedPage } from '../../pages/_collab'
import { reviewApprovalStatus } from '@learning-hub/db'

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
  requirePrincipal(req)
  const workspaceId = pageScope(req)
  const input = await readJson(req, createSchema)
  await pageAction(() => scopedPage(input.pageId, workspaceId))
  const rule = saveReviewRule({
    id: newId('rule'),
    pageId: input.pageId,
    requiredApprovals: input.requiredApprovals,
    reviewerIds: input.reviewerIds,
    selfApproval: input.selfApproval ?? false,
    createdBy: LOCAL_ACTOR_ID,
  })
  return Response.json({ ok: true, rule }, { status: 201 })
})
