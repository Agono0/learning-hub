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
import { assertMemberClaim, requirePrincipal } from '@/lib/auth'
import { assertHostedWorkAllowed } from '@/server/workspace-rules'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'settings.roles',
} as const

const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  actorId: z.string().trim().min(1).max(200),
  name: z.string().trim().min(1).max(100),
  baseRole: z.string().trim().min(1).max(50),
  capabilities: z.array(z.string().trim().min(1).max(100)).max(100),
})

export const GET = withRoute(async (req: Request) => {
  // Owner-only, by the maintainer's ruling on #3196 row 2: `requirePrincipal` is called without
  // `allowMember`, so a member session is refused `not_owner` here and never reaches a seat lookup.
  // The seat check that used to sit on the next line could not fire for that reason, so it is gone.
  requirePrincipal(req)
  const { workspaceId } = readQuery(req, querySchema)
  // The role catalogue is a settings surface, so it asks the PRINCIPAL for `settings.roles` (#4880).
  // Membership alone was the only check here, and a key minted by the owner is a member.
  requirePrincipal(req, { capability: 'settings.roles', workspaceId })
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
  // `createCustomRole` asks the member row for `settings.roles`, and a key minted by the owner
  // carries the owner's role whatever scopes it was issued with, so that check always passes for a
  // key (#4880). The principal is what the key was actually issued for.
  requirePrincipal(req, { capability: 'settings.roles', workspaceId: body.workspaceId })
  // A new custom role changes what the workspace can do (SUS-001 rule 2).
  assertHostedWorkAllowed(body.workspaceId)
  return Response.json(createCustomRole(body), { status: 201 })
})
