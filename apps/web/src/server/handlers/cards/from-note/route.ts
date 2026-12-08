/**
 * POST /api/cards/from-note — a literature note becomes one review card (spec 18/06 RWF-012).
 *
 * The card's front is the note's heading and its back is the first kept quote, and it keeps the note's
 * id and the bullet the answer came from so a review can link back (rules 1 and 2). The card is an
 * ordinary card on the normal schedule (rule 3): nothing here schedules anything, it only writes the
 * row `due` now, and the existing scheduler owns every date after that.
 *
 * A note with no heading or no quote is refused with a reason instead of making an empty card.
 */
import { z } from 'zod'
import * as literatureNoteRepo from '@learning-hub/db/repos/literature-note'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireDeckInWorkspace } from '@/server/deck-scope'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

const fromNoteSchema = z.object({
  noteId: z.number().int().positive(),
  deckId: z.number().int().positive(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, fromNoteSchema)
  requireDeckInWorkspace(body.deckId, principal.workspaceId)
  const result = literatureNoteRepo.createCardFromNote(body.noteId, body.deckId)
  if (!result) return Response.json({ error: 'not found', code: 'not_found' }, { status: 404 })
  if (result.refusal !== null) {
    throw new ApiError(
      422,
      result.refusal === 'no-title'
        ? 'the note has no heading to ask'
        : 'the note has no quote to answer with',
      undefined,
      result.refusal,
    )
  }
  return Response.json({ ok: true, cardId: result.cardId, draft: result.draft })
})
