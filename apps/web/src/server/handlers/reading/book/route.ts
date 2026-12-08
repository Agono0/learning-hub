/**
 * /api/reading/[id]/book — the book a person reads (18/25 EPB-002, 18/37 VRT-001).
 *
 * GET returns the spine in reading order, the table of contents, the direction the reader lays the book out in, where
 * they left off and the reader's own settings, in one round trip: the reader screen has nothing to show until all four
 * are known, so asking for them separately would paint an empty page first.
 *
 * PATCH records the reader's direction override for this book. `auto` clears the override rather than writing the
 * detected value, so a later import can detect again.
 */
import { z } from 'zod'
import { buildBook, type Book } from '@learning-hub/core/reading/reader-book'
import {
  detectBookDirection,
  resolveBookDirection,
  storedToPreference,
} from '@learning-hub/core/reading/reader-direction'
import {
  getBook,
  getReaderSettings,
  getReadingPosition,
  listBookPages,
  readChapterDepth,
  readChapterSections,
  setBookDirection,
} from '@learning-hub/db/repos/reading-book'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'
import { sourceFor } from '../guard'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const patchSchema = z.object({
  direction: z.enum(['auto', 'rtl', 'ltr']),
})

function parseId(id: string): number {
  const sourceId = Number(id)
  if (!Number.isInteger(sourceId) || sourceId <= 0)
    throw new ApiError(400, 'invalid id', undefined, 'invalid_id')
  return sourceId
}

export interface ReaderBookResponse {
  sourceId: number
  book: Book & {
    direction: 'rtl' | 'ltr'
    detectedDirection: 'rtl' | 'ltr'
    directionPreference: 'auto' | 'rtl' | 'ltr'
  }
  position: {
    ordinal: number
    charOffset: number
    percent: number
    device: string | null
    updatedAt: string
  } | null
  settings: ReturnType<typeof getReaderSettings>
  /** `fixed` means the book is finished pages: the reader shows a spread instead of laying out text. */
  layout: 'reflow' | 'fixed'
  /** The page list for a fixed book, in reading order, without the image bytes; the reader asks the page route for those. */
  pages: {
    ordinal: number
    href: string
    byteLength: number
    mediaType: string
    text: string | null
  }[]
}

export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const { id } = await ctx.params
  const sourceId = parseId(id)
  const source = sourceFor(principal, sourceId, 'content.read')
  const stored = getBook(sourceId)
  if (!stored) return Response.json({ error: 'not a book', code: 'not_a_book' }, { status: 404 })
  const book = buildBook({
    title: source.title,
    author: null,
    chapters: stored.chapters.map((chapter) => {
      const sections = readChapterSections(chapter)
      const depth = readChapterDepth(chapter)
      return {
        id: chapter.spineId,
        title: chapter.title,
        content: chapter.markdown,
        // The structure the importer stored. A row written before the column existed has none, and the book then
        // reads it out of the chapter's own Markdown, so an older import opens with its sections too.
        ...(sections ? { sections } : {}),
        // Same for the nesting the book's navigation declared: a row without one takes its depth from its heading.
        ...(depth !== null ? { depth } : {}),
      }
    }),
  })
  const detectedDirection = detectBookDirection(book)
  const preference = storedToPreference(stored.book.direction)
  const direction = resolveBookDirection(preference, detectedDirection)
  const position = getReadingPosition(sourceId)
  const pages = listBookPages(sourceId).map((page) => ({
    ordinal: page.ordinal,
    href: page.href,
    byteLength: page.byteLength,
    mediaType: page.mediaType,
    text: page.textLayer,
  }))

  const body: ReaderBookResponse = {
    sourceId,
    book: { ...book, direction, detectedDirection, directionPreference: preference },
    position: position
      ? {
          ordinal: position.ordinal,
          charOffset: position.charOffset,
          percent: position.percent,
          device: position.device,
          updatedAt: position.updatedAt,
        }
      : null,
    settings: getReaderSettings({ workspaceId: writeScope(principal).workspaceId }),
    // A book is fixed when it has pages stored for it. There is no flag to drift out of step with the rows.
    layout: pages.length > 0 ? 'fixed' : 'reflow',
    pages,
  }
  return Response.json(body)
})

export const PATCH = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const { id } = await ctx.params
  const sourceId = parseId(id)
  sourceFor(principal, sourceId, 'content.edit')
  const { direction } = await readJson(req, patchSchema)
  const updated = setBookDirection(sourceId, direction === 'auto' ? null : direction)
  if (!updated) return Response.json({ error: 'not a book', code: 'not_a_book' }, { status: 404 })
  return Response.json({ ok: true, direction: direction === 'auto' ? null : direction })
})
