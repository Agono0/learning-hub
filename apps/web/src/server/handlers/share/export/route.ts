/**
 * /api/share/export — Exports a deck or course into an `lh-share/v1` envelope.
 */
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { createShareEnvelope, encodeShareString } from '@learning-hub/core/share'
import { DECK_EXPORT_REFUSED, mayExportDeck } from '@learning-hub/core/decks/export-policy'
import { db } from '@learning-hub/db/client'
import { courseWorkspaceId, exportCurriculum } from '@learning-hub/db/repos/curriculum'
import { installScopeValueMatches } from '@learning-hub/db/repos/install-scope'
import { cards, decks } from '@learning-hub/db/schema/01-content'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { requireDeckInReadingWorkspace } from '@/server/deck-scope'
import { sourcesWorkspace } from '@/server/handlers/reading/_workspace'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.export', 'content.read'],
} as const

const exportSchema = z.object({
  type: z.enum(['deck', 'course']),
  id: z.number().int().positive(),
  author: z.string().optional(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  // PRK-002 gives printing and exporting one permission, and the scope catalog sells no export
  // scope at all: `export` is one of the resources no key may hold (`ADMIN_ONLY_RESOURCES` in
  // `core/publicapi/scopes.ts`). `content.read` is what five scopes grant, so without this line a
  // `form:read` key could take out every deck and every course by id. A key must hold the ability
  // itself, and no scope here carries it.
  requireKeyHolds(principal, 'content.export')
  const body = await readJson(req, exportSchema)

  if (body.type === 'deck') {
    // The deck id comes from the body, so nothing in the request binds the caller to this deck
    // (#6433). `mayExportDeck` is not that check: it reads a flag the deck's owner set about their
    // own content, and a deck with no opinion exports. Tenancy is the reading family's rule, the
    // same one /api/export uses: another named workspace's deck is refused, the install's own
    // content (a null workspace) belongs to every workspace on the install.
    requireDeckInReadingWorkspace(body.id, sourcesWorkspace(principal))
    const deck = db.select().from(decks).where(eq(decks.id, body.id)).get()
    if (!deck) throw new ApiError(404, 'Deck not found')
    // PRK-002: printing and exporting answer to the same permission, so paper is not a back door.
    if (!mayExportDeck(deck)) throw new ApiError(403, DECK_EXPORT_REFUSED)

    const cardRows = db.select().from(cards).where(eq(cards.deckId, body.id)).all()
    const cardData = cardRows.map((c) => ({
      type: c.type,
      content: c.content,
      tags: c.tags,
    }))

    const envelope = createShareEnvelope({
      type: 'deck',
      title: deck.name,
      itemCount: cardData.length,
      author: body.author,
      description: deck.description ?? undefined,
      data: { cards: cardData },
    })

    const shareString = encodeShareString(envelope)
    return Response.json({ ok: true, envelope, shareString })
  }

  // Course export
  //
  // The course id comes from the body too, so the same rule answers for it: this route answers
  // "may this caller take a copy of this content out", and that answer is membership in the
  // workspace that owns the course, exactly as the deck branch above resolves it. The teaching
  // roster (`classroomStaff`, which curriculum/courses/[id]/export asks) describes a relationship
  // to students, and reusing it here would quietly turn a roster into an export permission. A
  // teacher who needs to export from a workspace they teach in but do not belong to is a separate
  // feature with its own decision. Install content (a null workspace) belongs to every workspace
  // on the install.
  const courseWorkspace = courseWorkspaceId(body.id)
  if (courseWorkspace !== null && !installScopeValueMatches(sourcesWorkspace(principal), courseWorkspace))
    throw new ApiError(
      403,
      'That course is not in this workspace',
      undefined,
      'course_not_in_workspace',
    )
  const course = exportCurriculum({ workspaceId: courseWorkspace }, body.id)
  if (!course) throw new ApiError(404, 'Course not found')

  const envelope = createShareEnvelope({
    type: 'course',
    title: course.title,
    itemCount: (course.modules ?? []).flatMap((m) => m.lessons ?? []).length,
    author: body.author,
    description: course.description ?? undefined,
    data: { course },
  })

  const shareString = encodeShareString(envelope)
  return Response.json({ ok: true, envelope, shareString })
})
