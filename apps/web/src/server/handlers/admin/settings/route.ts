/**
 * GET /api/admin/settings?workspaceId= — the workspace's typed settings
 * with the registry's defaults and effects (ADX-005 rules 1 and 9, spec
 * 15.4).
 *
 * PATCH /api/admin/settings — write one setting: typed validation, plan
 * gate, and a confirmation requirement when a retention period shortens
 * (rules 5, 8 and 10). Every write is audited with old and new values.
 */
import { z } from 'zod'
import { getWorkspaceSettings, setWorkspaceSetting } from '@learning-hub/db'
import { WORKSPACE_SETTINGS } from '@learning-hub/core/workspace'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { assertMemberClaim, requirePrincipal } from '@/lib/auth'

const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })

const patchSchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  actorId: z.string().trim().min(1).max(200),
  key: z.string().trim().min(1).max(100),
  value: z.unknown(),
  confirmed: z.boolean().optional(),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { workspaceId } = readQuery(req, querySchema)
  return Response.json({ registry: WORKSPACE_SETTINGS, values: getWorkspaceSettings(workspaceId) })
})

export const PATCH = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, patchSchema)
  assertMemberClaim(principal, body.workspaceId, body.actorId)
  return Response.json(setWorkspaceSetting(body))
})
