/**
 * DELETE /api/vault/runs/:id?workspaceId=...[&force=1] : undo one vault import.
 *
 * The pages it created go to the trash (Restore still works); its files and canvases are
 * removed. Pages edited after the import block the undo with 409 unless `force=1`.
 */
import { undoStoredVaultImport } from '@learning-hub/db/repos/vault'
import { withRoute } from '@/lib/api'
import { pageAction, pageScope } from '../../../pages/route'

export const DELETE = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params
  const force = new URL(req.url).searchParams.get('force') === '1'
  return pageAction(() =>
    Response.json(undoStoredVaultImport(pageScope(req, 'content.edit'), id, { force })),
  )
})
