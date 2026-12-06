/**
 * GET /api/admin/roles?workspaceId= — the workspace's custom roles plus the
 * capability checklist the screen renders (ADX-002 rule 3, spec 15.4).
 *
 * POST /api/admin/roles — create a custom role: a copy of a built-in with
 * capabilities removed, never added beyond the creator's own set (rule 2).
 */
import { z } from 'zod'
import { createCustomRole, listCustomRoles } from '@learning-hub/db/repos/workspace-admin'
import { BUILTIN_ROLE_CAPABILITIES, roleChecklist } from '@learning-hub/core/workspace'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { assertMemberClaim, requirePrincipal, requireWorkspaceMember } from '@/lib/auth'

const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  actorId: z.string().trim().min(1).max(200),
  name: z.string().trim().min(1).max(100),
  baseRole: z.string().trim().min(1).max(50),
  capabilities: z.array(z.string().trim().min(1).max(100)).max(100),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const { workspaceId } = readQuery(req, querySchema)
  requireWorkspaceMember(principal, workspaceId)
  return Response.json({
    builtinRoles: BUILTIN_ROLE_CAPABILITIES,
    customRoles: listCustomRoles(workspaceId),
    checklist: roleChecklist(),
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  assertMemberClaim(principal, body.workspaceId, body.actorId)
  return Response.json(createCustomRole(body), { status: 201 })
})
