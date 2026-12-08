/**
 * /api/import/undo (spec 17.70 IRS-002): undo one deck import.
 *
 * GET  ?deckId=<n> -> { deckId, deckName, cardCount, reviewedCount, plan } so the confirm dialog
 *      can name the deck, count its cards and say how many have review history. 404 when the deck
 *      is gone. Nothing is written.
 * POST { deckId, mode } -> { ok, removed, kept, keptDeckId, deckName }. `mode` is `delete-all` or
 *      `keep-reviewed` (reviewed cards move to the deck "Kept from import", the rest is deleted).
 *      404 for an unknown deck, 409 with { error, reason } when the deck is not an import (its
 *      description changed) or the 7-day window is closed. One transaction: all or nothing.
 *
 * The rules (what counts as an import, the window, the choices) live in core
 * `capture/import-undo`; the row work lives in the db `importUndoRepo`. Authorization: none here
 * yet by design. `requirePrincipal` slots into `withRoute` once the security lane lands it, and
 * no caller-supplied identity is read here.
 */
import { z } from 'zod'
import * as importUndoRepo from '@learning-hub/db/repos/import-undo'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireDeckInCallerScope } from '@/server/deck-scope'
import { writeScope } from '@/server/write-scope'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

const deckIdSchema = z.coerce.number().int().positive()
const postSchema = z.object({
  deckId: z.number().int().positive(),
  mode: z.enum(['delete-all', 'keep-reviewed']),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const parsed = deckIdSchema.safeParse(new URL(req.url).searchParams.get('deckId'))
  if (!parsed.success) throw new ApiError(400, 'deckId must be a positive integer')
  // The preview names the deck and counts its cards, so it is the caller's deck or nothing - the same
  // call the POST below makes before it writes (#7795).
  requireDeckInCallerScope(parsed.data, principal)
  const preview = importUndoRepo.previewImportUndo(parsed.data)
  if (!preview) return Response.json({ error: 'deck not found' }, { status: 404 })
  return Response.json(preview)
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, postSchema)
  // The deck is the caller's, and the rows the undo creates are written in the caller's scope (#2421).
  requireDeckInCallerScope(body.deckId, principal)
  const result = importUndoRepo.undoImport(writeScope(principal), body.deckId, body.mode)
  if (result.ok) return Response.json(result)
  if (result.reason === 'not-found')
    return Response.json({ error: 'deck not found' }, { status: 404 })
  return Response.json(
    {
      error:
        result.reason === 'window-closed'
          ? 'the 7-day undo window for this import has closed'
          : 'this deck is not an unchanged import',
      reason: result.reason,
    },
    { status: 409 },
  )
})
