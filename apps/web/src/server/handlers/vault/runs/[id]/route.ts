/**
 * DELETE /api/vault/runs/:id?workspaceId=...[&force=1] : undo one vault import.
 *
 * The pages it created go to the trash (Restore still works); its files and canvases are
 * removed. Pages edited after the import block the undo with 409 unless `force=1`.
 */
import { undoStoredVaultImport } from '@learning-hub/db'
import { withRoute } from '@/lib/api'
import { pageAction, pageScope } from '../../../pages/route'

export const DELETE = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const { id } = await ctx.params
  const force = new URL(req.url).searchParams.get('force') === '1'
  // Undoing an import takes its pages to the trash and removes its files and canvases, so it is a
  // content delete. `force=1` overrides the refusal that protects pages edited since the import,
  // which is other people's work: that one is a workspace setting.
  const workspaceId = pageScope(req, force ? 'settings.workspace' : 'content.delete')
  return pageAction(() => Response.json(undoStoredVaultImport(workspaceId, id, { force })))
})
