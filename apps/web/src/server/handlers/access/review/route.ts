/**
 * GET /api/access/review?workspaceId=&folderId= - one snapshot of the access review (spec 11.104,
 * PRM-1080 to PRM-1089).
 *
 * This route serves the module; it does not decide anything the module decides. `buildReview` builds
 * the rows, `mayReadReviewLine` decides which of them this caller may read, and `reviewStartCheck`
 * answers whether a review can start here at all. The one thing this file adds is the read: the
 * members, the items and their audiences, from `@learning-hub/db/repos/access-review`.
 *
 * Three boundaries worth stating:
 *
 * - **A review has no storage in this tree.** Nothing records an answer or a decision yet, so the
 *   snapshot is built with no answers: every row reads as "has not answered", which is the module's
 *   own `silent` state rather than a claim that nobody replied. Recording a decision and applying it
 *   at close need their own table and their own route, and neither is in this change.
 * - **The viewer is the verified session's actor**, never a query field. `members.read` is the
 *   capability the roster needs, the same one `/api/access/workspace-grants` asks for, and the seat
 *   is proven for the workspace named in the query before anything is read.
 * - **Audiences are the reviewer's.** Which items are wider than expected is what a reviewer uses to
 *   decide, so those rows are only returned to someone who can manage members. Everyone else gets
 *   their own line and nothing else (PRM-1086 rules 2 and 3).
 */
import { z } from 'zod'
import { readReviewSnapshot } from '@learning-hub/db/repos/access-review'
import {
  REVIEW_LIMIT_KEYS,
  buildReview,
  mayReadReviewLine,
  reviewStartCheck,
  type ReviewScope,
  type ReviewerContext,
} from '@learning-hub/core/permissions/review'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'members.read' } as const

const querySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  folderId: z.string().trim().min(1).max(200).optional(),
})

/** The capabilities that make someone a reviewer of this workspace (PRM-1088 rule 1). */
const MEMBER_CAPABILITIES = ['members.role', 'members.remove', 'members.invite'] as const

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'members.read' })
  const q = readQuery(req, querySchema)
  // A workspace named in the query is a claim: prove the seat before the roster is read.
  requireWorkspaceMember(principal, q.workspaceId)

  const snapshot = readReviewSnapshot({ workspaceId: q.workspaceId, folderId: q.folderId ?? null })
  if (!snapshot) throw new ApiError(404, 'Workspace not found', undefined, 'not_found')

  const capabilities = principal.capabilities ?? []
  const reviewer: ReviewerContext = {
    actorId: principal.actorId,
    isOwner: snapshot.members.some((m) => m.actorId === principal.actorId && m.isOwner),
    canManageMembers: MEMBER_CAPABILITIES.some((cap) => capabilities.includes(cap)),
  }

  const start = reviewStartCheck({
    workspaceArchived: snapshot.workspaceArchived,
    reviewer,
  })

  const scope: ReviewScope = q.folderId
    ? { kind: 'folder', folderId: q.folderId, folderTitle: snapshot.folderTitle ?? q.folderId }
    : { kind: 'workspace' }

  const startedAtMs = Date.now()
  const review = buildReview({
    scope,
    reviewer,
    startedAtMs,
    members: snapshot.members,
    audiences: snapshot.audiences,
    // No answers are stored yet: see the file header. The module marks every row silent, which is
    // the honest state, and a row that was decided would still be kept (PRM-1081 rule 6).
    answers: [],
  })

  const rows = review.rows.filter((row) =>
    mayReadReviewLine({
      viewerActorId: principal.actorId,
      lineActorId: row.actorId,
      viewerIsOwner: reviewer.isOwner,
      viewerCanManageMembers: reviewer.canManageMembers,
    }),
  )
  const seesEveryLine = rows.length === review.rows.length

  return Response.json(
    {
      ok: true,
      workspaceId: q.workspaceId,
      workspaceName: snapshot.workspaceName,
      workspaceArchived: snapshot.workspaceArchived,
      scope: review.scope,
      startedAtMs: review.startedAtMs,
      scheduleDays: review.scheduleDays,
      // Counted over the rows this caller can see, so the header never states a number about
      // people whose lines the same response withheld.
      silentCount: rows.filter((row) => row.silent).length,
      rows,
      audiences: seesEveryLine ? review.audiences : [],
      limitKeys: REVIEW_LIMIT_KEYS,
      reviewer,
      canStart: start.ok,
      startReason: start.ok ? null : start.reason,
    },
    { headers: { 'cache-control': 'no-store' } },
  )
})
