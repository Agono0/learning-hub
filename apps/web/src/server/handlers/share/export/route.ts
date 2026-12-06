/**
 * /api/share/export — Exports a deck or course into an `lh-share/v1` envelope.
 */
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { createShareEnvelope, encodeShareString } from '@learning-hub/core/share'
import { DECK_EXPORT_REFUSED, mayExportDeck } from '@learning-hub/core/decks/export-policy'
import { db } from '@learning-hub/db/client'
import { exportCurriculum } from '@learning-hub/db/repos/curriculum'
import { cards, decks } from '@learning-hub/db/schema/01-content'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const exportSchema = z.object({
  type: z.enum(['deck', 'course']),
  id: z.number().int().positive(),
  author: z.string().optional(),
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const body = await readJson(req, exportSchema)

  if (body.type === 'deck') {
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
  const course = exportCurriculum(body.id)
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
