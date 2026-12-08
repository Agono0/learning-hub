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
import { getWorkspaceSettings, setWorkspaceSetting } from '@learning-hub/db/repos/workspace-admin'
import { WORKSPACE_SETTINGS } from '@learning-hub/core/workspace'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { assertMemberClaim, requirePrincipal } from '@/lib/auth'
import { assertHostedWorkAllowed } from '@/server/workspace-rules'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'settings.workspace',
} as const

const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })

const patchSchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  /** Optional: the caller's own actor id is used when the body omits it, which is what the screen does. */
  actorId: z.string().trim().min(1).max(200).optional(),
  key: z.string().trim().min(1).max(100),
  value: z.unknown(),
  confirmed: z.boolean().optional(),
})

export const GET = withRoute(async (req: Request) => {
  // Owner-only, by the maintainer's ruling on #3196 row 2: `requirePrincipal` is called without
  // `allowMember`, so a member session is refused `not_owner` here and never reaches a seat lookup.
  // The seat check that used to sit on the next line could not fire for that reason - it was
  // reachable only for a principal the call above had already admitted - so it is gone rather than
  // left as a guard a reader would take for the thing refusing them.
  requirePrincipal(req)
  const { workspaceId } = readQuery(req, querySchema)
  // The registry and the workspace's current values are a settings read, so it asks the PRINCIPAL for
  // `settings.workspace` (#4881). Membership alone was the only check here, and a key minted by the
  // owner is a member.
  requirePrincipal(req, { capability: 'settings.workspace', workspaceId })
  // A fixed setting has one value (#3811). A row a workspace stored before the value was fixed would
  // otherwise show a number that no run reads, so the payload reports the effective value instead.
  const fixed = new Map(
    WORKSPACE_SETTINGS.filter((def) => def.fixedByPolicy).map((def) => [def.key, def.default]),
  )
  const values = getWorkspaceSettings(workspaceId).map((row) =>
    fixed.has(row.key) ? { ...row, value: fixed.get(row.key) } : row,
  )
  return Response.json({ registry: WORKSPACE_SETTINGS, values })
})

export const PATCH = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, patchSchema)
  // A body that names an actor must name the caller; one that does not gets the caller's own id,
  // so a screen never has to guess who it is.
  if (body.actorId) assertMemberClaim(principal, body.workspaceId, body.actorId)
  // `setWorkspaceSetting` asks the member row for `settings.workspace`, and a key minted by the owner
  // carries the owner's role whatever scopes it was issued with, so that check always passes for a
  // key (#4881). The principal is what the key was actually issued for.
  requirePrincipal(req, { capability: 'settings.workspace', workspaceId: body.workspaceId })
  // A settings write changes the workspace itself (SUS-001 rule 2).
  assertHostedWorkAllowed(body.workspaceId)
  return Response.json(setWorkspaceSetting({ ...body, actorId: body.actorId ?? principal.actorId }))
})
