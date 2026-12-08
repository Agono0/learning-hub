/**
 * POST /api/highlights/bulk (ANN-005)
 *   { action: 'keep' | 'discard', ids }                 -> { changed: [{id, previous}], missing }
 *   { action: 'undo', undoOf: 'keep' | 'discard', changed } -> { restored }
 *   { action: 'cards', ids }                            -> { drafts, skippedLinked, skippedOverCap }
 * "Delete" is a discard: highlights have no trash column and this slice adds no migration, so
 * the change is reversible and the previous states come back for an exact undo. The cards
 * action only builds the draft list (capped at 50); it creates no card.
 */
import { z } from 'zod'
import { draftCardsFromAnnotations } from '@learning-hub/core/annotations/filter'
import {
  MAX_BULK_IDS,
  bulkTriageAnnotations,
  listAnnotations,
  undoBulkTriage,
} from '@learning-hub/db/repos/annotations'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { sourcesWorkspace } from '@/server/handlers/reading/_workspace'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const ids = z.array(z.number().int().positive()).min(1).max(MAX_BULK_IDS)
const schema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('keep'), ids }).strict(),
  z.object({ action: z.literal('discard'), ids }).strict(),
  z.object({ action: z.literal('cards'), ids }).strict(),
  z
    .object({
      action: z.literal('undo'),
      undoOf: z.enum(['keep', 'discard']),
      changed: z
        .array(
          z.object({ id: z.number().int().positive(), previous: z.number().int().min(0).max(2) }),
        )
        .min(1)
        .max(MAX_BULK_IDS),
    })
    .strict(),
])

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  // Every id in this body is the caller's highlight or it is nobody's (#6433). A highlight's
  // workspace is its source's, so the scope is the one the reading family reads in.
  const workspaceId = sourcesWorkspace(principal)
  const body = await readJson(req, schema)
  if (body.action === 'undo') {
    return Response.json({
      ok: true,
      restored: undoBulkTriage(body.changed, body.undoOf, { workspaceId }),
    })
  }
  if (body.action === 'cards') {
    const wanted = new Set(body.ids)
    const rows = listAnnotations({ workspaceId }).filter((a) => wanted.has(a.id))
    return Response.json({ ok: true, ...draftCardsFromAnnotations(rows) })
  }
  return Response.json({
    ok: true,
    ...bulkTriageAnnotations(body.ids, body.action, { workspaceId }),
  })
})
