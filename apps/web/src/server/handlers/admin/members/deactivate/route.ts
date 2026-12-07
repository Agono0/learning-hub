/**
 * POST /api/admin/members/deactivate (spec 15.55, DAC-001).
 *
 * Owner-only. The actor is the verified session's member (`principal.actorId`), never a body field.
 * Sign-in stops and the member's sessions in this workspace end; content and history stay.
 */
import { z } from 'zod'
import { deactivateMember } from '@learning-hub/db/repos/member-deactivation'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { assertHostedWorkAllowed } from '@/server/workspace-rules'

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  memberId: z.string().trim().min(1).max(200),
  reason: z.string().max(2000).optional(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  // Ending a person's access is a member-writing act: `members.invite` is the capability the
  // console's other member-writing surfaces require, and no scope in the catalog grants it, so member
  // administration stays owner-session-only (#4829). Asked for after the body is parsed, the way the
  // sibling admin routes ask, so an anonymous caller is judged by its identity first.
  requirePrincipal(req, { capability: 'members.invite', workspaceId: body.workspaceId })
  // Ending a seat is a change to the workspace's people: new hosted work (SUS-001 rule 2).
  assertHostedWorkAllowed(body.workspaceId)
  const result = deactivateMember({
    workspaceId: body.workspaceId,
    actorId: principal.actorId,
    memberId: body.memberId,
    reason: body.reason,
  })
  return Response.json({ ok: true, ...result })
})
