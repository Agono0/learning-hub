/**
 * GET /api/databases/:id/export-audit?workspaceId=… — who exported what and
 * when (DBS-177 rule 3): format, row count and time, newest first. Locked
 * databases still export and still appear here.
 */
import { listExportAudit } from '@learning-hub/db/repos/database-import-runs'
import { withRoute } from '@/lib/api'
import { databaseAction, databaseScope, type DatabaseContext } from '../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['audit.read', 'row.read'],
} as const

export const GET = withRoute(async (req: Request, ctx: DatabaseContext) => {
  const { id } = await ctx.params
  // The audit log, not the rows: one id for one thing, the one `admin/audit` already asks for.
  return databaseAction(() =>
    Response.json({ exports: listExportAudit(id, databaseScope(req, 'audit.read')) }),
  )
})
