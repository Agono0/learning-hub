/**
 * The audit log of a whole workspace (spec 04 PGS-562).
 *
 * GET /api/audit?workspaceId=&limit=&before=
 */
import { z } from 'zod'
import { listAuditForWorkspace } from '@learning-hub/db/repos/page-audit'
import { readQuery, withRoute } from '@/lib/api'
import { pageScope, requireWorkspaceOwner } from '../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

const query = z
  .object({
    workspaceId: z.string().optional(),
    limit: z.coerce.number().int().min(1).max(200).optional(),
    before: z.coerce.number().int().optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request) => {
  const workspaceId = pageScope(req, 'content.read')
  requireWorkspaceOwner(req, workspaceId)
  const { limit, before } = readQuery(req, query)
  return Response.json({
    workspaceId,
    entries: listAuditForWorkspace(workspaceId, { limit, before }),
  })
})
