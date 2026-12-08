/**
 * DELETE /api/pages/[id]/guests/[guestId]?workspaceId= — remove a guest; their page access ends in
 * the same call, and their open sessions stop within a minute (PGS-325).
 */
import { removePageGuest } from '@learning-hub/db/repos/page-guests'
import { appendAuditEvent } from '@learning-hub/db/repos/workspace-audit-trail'
import { withTransaction } from '@learning-hub/db/transaction'
import type { LearningHubDB } from '@learning-hub/db/client'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { notFound, pageAction, pageScope } from '../../../_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'sharing.invite',
} as const

type Context = { params: Promise<{ id: string; guestId: string }> }

export const DELETE = withRoute(async (req: Request, ctx: Context) => {
  const { id: pageId, guestId } = await ctx.params
  // LH-AUTH: the guard proves the caller may share THIS page in the workspace the query names. The
  // guest row written below must belong to that same workspace, or the guard covered a page this
  // call never touches: `removePageGuest` filters on the workspace for that reason, and answers
  // false for a guest of another one, which lands as the 404 below (#7936).
  const workspaceId = pageScope(req, 'sharing.invite')
  return pageAction(() => {
    // Ending a guest's access is a removal of a grant, so the log records who lost what, in the
    // same transaction as the removal itself.
    const removed = withTransaction((tx) => {
      const db = tx as unknown as LearningHubDB
      const gone = removePageGuest({ id: guestId, workspaceId }, { db })
      if (!gone) return false
      appendAuditEvent(db, {
        workspaceId,
        actor: requirePrincipal(req, { allowMember: true }).actorId,
        action: 'grant.removed',
        target: pageId,
        oldValue: { guestId, role: 'guest' },
      })
      return true
    })
    if (!removed) notFound('Guest')
    return Response.json({ removed: true })
  })
})
