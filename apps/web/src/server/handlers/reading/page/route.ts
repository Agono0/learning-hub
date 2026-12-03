/**
 * /api/reading/[id]/page/[ordinal] — one page image of a fixed-layout book (18/25 EPB-004).
 *
 * The bytes were bounded at import (400 pages, 8 MB each, 200 MB in total) and stored whole, so this route has nothing
 * to decide: it serves the row's bytes with the row's media type. The cache header is long and immutable because a page
 * is addressed by its reading position in a specific source, and a re-import replaces the rows rather than editing one.
 */
import { readBookPage } from '@learning-hub/db'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

function parseId(id: string): number {
  const sourceId = Number(id)
  if (!Number.isInteger(sourceId) || sourceId <= 0) throw new ApiError(400, 'invalid id')
  return sourceId
}

function parseOrdinal(ordinal: string): number {
  const value = Number(ordinal)
  if (!Number.isInteger(value) || value < 0) throw new ApiError(400, 'invalid page number')
  return value
}

export const GET = withRoute(
  async (req: Request, ctx: { params: Promise<{ id: string; ordinal: string }> }) => {
    requirePrincipal(req)
    const { id, ordinal } = await ctx.params
    const page = readBookPage(parseId(id), parseOrdinal(ordinal))
    if (!page) throw new ApiError(404, 'no such page')

    return new Response(page.bytes, {
      status: 200,
      headers: {
        'content-type': page.mediaType,
        'content-length': String(page.bytes.byteLength),
        'cache-control': 'private, max-age=31536000, immutable',
        ...(page.textLayer ? { 'x-page-text-layer': 'present' } : {}),
      },
    })
  },
)
