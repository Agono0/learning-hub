/**
 * /api/decks/:id/reach — who an edit to this deck reaches (spec LMS-211 rule 3).
 *
 * A course links a deck by `courses.deckId` and two courses can point at the same deck, so the
 * editor shows every course that uses it and the learners behind each before a save. The line
 * about language appears when the courses sharing the deck are not all taught in its language
 * (LMS-187). Access: requirePrincipal is the first call.
 */
import { deckReach } from '@learning-hub/core/courses'
import { deckReachFor } from '@learning-hub/db/repos/course-dependencies'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireDeckInWorkspace } from '@/server/deck-scope'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

type Context = { params: Promise<{ id: string }> }

export const GET = withRoute(async (req: Request, ctx: Context) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const raw = (await ctx.params).id
  const deckId = Number(raw)
  if (!Number.isInteger(deckId) || deckId <= 0) {
    throw new ApiError(400, 'A deck id is required', undefined, 'deck_id_required')
  }
  // The id names a deck, and `content.read` is held in every workspace the caller is in: without
  // this, one workspace reads which courses and learners another workspace's deck reaches (#6433).
  requireDeckInWorkspace(deckId, principal.workspaceId)
  const uses = deckReachFor(deckId)
  if (uses === null) throw new ApiError(404, 'No such deck', undefined, 'deck_not_found')
  // The language line is LMS-187's, so a deck whose courses are taught in more than one
  // language says so instead of promising cards in the reader's language.
  return Response.json({ ok: true, reach: deckReach(deckId, uses) })
})
