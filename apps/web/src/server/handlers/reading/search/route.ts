/**
 * GET /api/reading/[id]/search?q= — search inside one book (18/25 EPB-005).
 *
 * Local: it reads the chapters or page text layers this device already stored for the book, and nothing leaves it. A
 * reflowed book is searched chapter by chapter; a fixed book page by page, over the text layer each page carried at
 * import, so a book of pure pictures answers with no hits rather than an error.
 */
import { chapterPlainText } from '@learning-hub/core/reading/reader-line'
import {
  searchBook,
  cleanBookQuery,
  type BookSearchUnit,
} from '@learning-hub/core/reading/book-search'
import { getBook, listBookPages } from '@learning-hub/db/repos/reading-book'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { sourceFor } from '../guard'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

function parseId(id: string): number {
  const sourceId = Number(id)
  if (!Number.isInteger(sourceId) || sourceId <= 0)
    throw new ApiError(400, 'invalid id', undefined, 'invalid_id')
  return sourceId
}

export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const { id } = await ctx.params
  const sourceId = parseId(id)
  // The id is the client's: it resolves in the caller's own workspace or not at all, the same
  // binding the note route already has.
  sourceFor(principal, sourceId, 'content.read')
  const stored = getBook(sourceId)
  if (!stored) throw new ApiError(404, 'not a book', undefined, 'not_a_book')

  const query = cleanBookQuery(new URL(req.url).searchParams.get('q') ?? '')
  const pages = listBookPages(sourceId)
  const fixed = pages.length > 0
  const units: BookSearchUnit[] = fixed
    ? pages.map((page) => ({ ordinal: page.ordinal, title: '', text: page.textLayer ?? '' }))
    : stored.chapters.map((chapter) => ({
        ordinal: chapter.ordinal,
        title: chapter.title,
        // The text the reader draws, so a hit's offsets count in what is on screen and not in the markdown behind it.
        text: chapterPlainText(chapter.markdown),
      }))

  return Response.json({
    sourceId,
    layout: fixed ? 'fixed' : 'reflow',
    ...searchBook(units, query),
  })
})
