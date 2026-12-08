/**
 * POST /api/admin/members/reactivate (spec 15.55, DAC-003).
 *
 * Owner-only. The actor is the verified session's member (`principal.actorId`), never a body field.
 * Restores the member exactly as they were; the record was never touched.
 */
import { z } from 'zod'
import { reactivateMember } from '@learning-hub/db/repos/member-deactivation'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { assertHostedWorkAllowed } from '@/server/workspace-rules'

export const access = { public: false, scope: 'actor', capability: 'members.role' } as const

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  memberId: z.string().trim().min(1).max(200),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  // Restoring a person's access restores a role, so it asks for `members.role`, not the invitation
  // capability the sibling surfaces use (#4829): reactivation puts a person back in the seat they held,
  // which is role administration. No scope in the catalog grants `members.role`, so member
  // administration stays owner-session-only. Asked for after the body is parsed, the way the sibling
  // admin routes ask, so an anonymous caller is judged by its identity first.
  requirePrincipal(req, { capability: 'members.role', workspaceId: body.workspaceId })
  // Restoring a seat is new hosted work (SUS-001 rule 2).
  assertHostedWorkAllowed(body.workspaceId)
  const result = reactivateMember({
    workspaceId: body.workspaceId,
    actorId: principal.actorId,
    memberId: body.memberId,
  })
  return Response.json({ ok: true, ...result })
})
