/**
 * /api/reading/[id]/position — where the reader left off (18/30 RDM-006).
 *
 * The client sends a spine ordinal and a character offset, never a scroll pixel. The percent is computed here from the
 * stored spine, so two devices with different windows and fonts still agree on where the reader is, and a stale client
 * cannot write a percent that disagrees with the book it is reading.
 */
import { z } from 'zod'
import { buildBook } from '@learning-hub/core/reading/reader-book'
import { makePosition } from '@learning-hub/core/reading/reader-position'
import { getBook, listBookPages, saveReadingPosition } from '@learning-hub/db/repos/reading-book'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { sourceFor } from '../guard'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

const positionSchema = z.object({
  ordinal: z.number().int().min(0),
  charOffset: z.number().int().min(0),
  device: z.string().trim().max(80).optional(),
})

function parseId(id: string): number {
  const sourceId = Number(id)
  if (!Number.isInteger(sourceId) || sourceId <= 0)
    throw new ApiError(400, 'invalid id', undefined, 'invalid_id')
  return sourceId
}

export const PUT = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const { id } = await ctx.params
  const sourceId = parseId(id)
  sourceFor(principal, sourceId, 'content.edit')
  const body = await readJson(req, positionSchema)

  const stored = getBook(sourceId)
  if (!stored) return Response.json({ error: 'not a book', code: 'not_a_book' }, { status: 404 })

  // A fixed-layout book has no chapters to measure a percent against: its spine is its pages, so the ordinal is the
  // page and the percent is how far through the pages it is. One writer either way: `saveReadingPosition`.
  const pageCount = listBookPages(sourceId).length
  if (pageCount > 0) {
    const ordinal = Math.max(0, Math.min(pageCount - 1, Math.trunc(body.ordinal) || 0))
    const percent = pageCount > 1 ? Math.min(100, (ordinal / pageCount) * 100) : 0
    const fixed = saveReadingPosition({
      sourceId,
      ordinal,
      charOffset: 0,
      percent,
      device: body.device ?? null,
    })
    return Response.json({ ok: true, position: fixed })
  }

  const book = buildBook({
    title: 'book',
    chapters: stored.chapters.map((chapter) => ({
      id: chapter.spineId,
      title: chapter.title,
      content: chapter.markdown,
    })),
  })
  const position = makePosition(book, body, body.device ?? null)
  saveReadingPosition({
    sourceId,
    ordinal: position.ordinal,
    charOffset: position.charOffset,
    percent: position.percent,
    device: position.device,
  })
  return Response.json({ ok: true, position })
})
