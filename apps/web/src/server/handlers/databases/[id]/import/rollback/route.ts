/**
 * Import undo (DBS-314).
 * GET  /api/databases/:id/import/rollback?workspaceId=…  lists import runs and
 *      whether undo is still offered (7 days, not already undone).
 * POST /api/databases/:id/import/rollback?workspaceId=…  body {runId, skipEdited?}
 *      undoes one run. Answers 409 with the edited row ids when an imported row
 *      changed after the import; send skipEdited to undo the rest.
 */
import { z } from 'zod'
import { listImportRuns, rollbackImportRun } from '@learning-hub/db/repos/database-import-runs'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { databaseAction, databaseScope, entityId, type DatabaseContext } from '../../../route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['row.read', 'row.write'],
} as const

const schema = z.object({ runId: entityId, skipEdited: z.boolean().optional() }).strict()

export const GET = withRoute(async (req: Request, ctx: DatabaseContext) => {
  const { id } = await ctx.params
  return databaseAction(() => Response.json({ runs: listImportRuns(id, databaseScope(req)) }))
})

export const POST = withRoute(async (req: Request, ctx: DatabaseContext) => {
  requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  const body = await readJson(req, schema)
  return databaseAction(() => {
    const workspaceId = databaseScope(req)
    // The run must belong to this database, not only this workspace.
    if (!listImportRuns(id, workspaceId).some((r) => r.id === body.runId))
      return Response.json({ error: 'Import run not found' }, { status: 404 })
    const result = rollbackImportRun(workspaceId, body.runId, { skipEdited: body.skipEdited })
    if (result.rolledBack) return Response.json(result)
    // `{ error, detail }` is the envelope the browser client turns into HubApiError.detail.
    return Response.json(
      {
        rolledBack: false,
        error: 'Some imported rows were edited after the import',
        detail: { editedRowIds: result.editedRowIds },
        editedRowIds: result.editedRowIds,
      },
      { status: 409 },
    )
  })
})
