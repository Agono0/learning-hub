/**
 * Workspace region (spec 11.18, PRM-220 and PRM-221).
 *
 * GET /api/workspace/region?workspaceId= — the region this workspace's content lives in, whether
 * that was the default assigned to a workspace from before regions, the three regions with the ones
 * this workspace could not have marked, and the two facts the settings row states: the choice is
 * fixed for the life of the workspace and there is no move path in release 1.
 */
import { z } from 'zod'
import { workspaceRoleOf } from '@learning-hub/db/repos/auth-sessions'
import { readWorkspaceRegion } from '@learning-hub/db/repos/workspace-region'
import {
  REGIONS,
  availableRegions,
  choosableRegions,
  movePathExists,
  pickerVisible,
  regionForRecord,
} from '@learning-hub/core/regions/index'
import { ApiError, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'settings.workspace',
} as const

const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })

export const GET = withRoute(async (req: Request) => {
  /* The admin console's residency panel asks this, and a workspace admin is the reader it is
     written for, so the route answers a member session - but only one that holds an admin seat.
     The seat is proved first and the role is the gate: a member with no admin seat is refused
     here, rather than served a panel whose numbers are not theirs. */
  // Residency is workspace settings, and the panel's reader is a workspace admin: the seat alone
  // admitted a member who may not read the settings they describe (#6115).
  const principal = requirePrincipal(req, { allowMember: true, capability: 'settings.workspace' })
  const { workspaceId } = readQuery(req, querySchema)
  requireWorkspaceMember(principal, workspaceId)
  const role = workspaceRoleOf(workspaceId, principal.actorId)
  if (!principal.isOwner && role !== 'owner' && role !== 'admin')
    throw new ApiError(403, 'Not allowed', undefined, 'admin_required')
  const { region, assigned } = readWorkspaceRegion(workspaceId)
  const record = regionForRecord(region)
  return Response.json({
    workspaceId,
    region,
    labelKey: record.labelKey,
    assigned,
    regions: REGIONS.map((r) => ({ code: r.code, labelKey: r.labelKey, status: r.status })),
    choosable: choosableRegions(null),
    available: availableRegions().length,
    pickerVisible: pickerVisible(),
    movePath: movePathExists(),
  })
})
