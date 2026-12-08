/**
 * /api/cards/bulk-replace/undo — put back every card one replacement touched (spec 10.99 FNR-001.4).
 *
 * Undo replays the journal row the replacement wrote, so it restores exactly the cards it changed and
 * nothing else. A second undo of the same row is a no-op rather than a second restoration.
 *
 * Access: requirePrincipal is the first call.
 */
import { z } from 'zod'
import { undoCardReplace } from '@learning-hub/db/repos/card-replace'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const undoSchema = z.object({ undoId: z.number().int().positive() }).strict()

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, undoSchema)
  // The journal row has to be the caller's, which the repository checks inside the transaction: the
  // replay writes every card the replacement touched, so an id from the body alone would restore
  // another workspace's cards (#2421).
  const result = undoCardReplace(body.undoId, principal.workspaceId)
  if (!result.ok) throw new ApiError(404, 'Nothing to undo', undefined, 'undo_not_found')
  return Response.json({ ok: true, restored: result.restored })
})
