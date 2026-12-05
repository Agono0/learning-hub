/**
 * Workspace region (spec 11.18, PRM-220 and PRM-221).
 *
 * GET /api/workspace/region?workspaceId= — the region this workspace's content lives in, whether
 * that was the default assigned to a workspace from before regions, the three regions with the ones
 * this workspace could not have marked, and the two facts the settings row states: the choice is
 * fixed for the life of the workspace and there is no move path in release 1.
 */
import { z } from 'zod'
import { readWorkspaceRegion } from '@learning-hub/db/repos/workspace-region'
import {
  REGIONS,
  availableRegions,
  choosableRegions,
  movePathExists,
  pickerVisible,
  regionForRecord,
} from '@learning-hub/core/regions/index'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const { workspaceId } = readQuery(req, querySchema)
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
