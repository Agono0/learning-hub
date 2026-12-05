/**
 * /api/reading/[id]/page/[ordinal] — one page image of a fixed-layout book (18/25 EPB-004).
 *
 * The bytes were bounded at import (400 pages, 8 MB each, 200 MB in total) and stored whole, so this route has nothing
 * to decide: it serves the row's bytes with the row's media type.
 *
 * No cache, deliberately. A page row disappears when its book is deleted (the foreign key cascades) and the route then
 * answers 404, but an `immutable` header on a browser that already has the bytes keeps serving them for a year, to
 * someone who may no longer be a member of the workspace. The bytes are a local read from this device's own database,
 * so re-fetching costs nothing worth a cache that outlives the permission.
 *
 * Owner-only, and reading the bytes needs `reading.read` like every other route in the reader family
 * (`reader/highlights`, `reader/documents/:id/outline`), so a principal without it is refused before
 * any row is read.
 */
import { getSource, readBookPage } from '@learning-hub/db'
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { sourcesWorkspace } from '../_workspace'

function parseId(id: string): number {
  const sourceId = Number(id)
  if (!Number.isInteger(sourceId) || sourceId <= 0)
    throw new ApiError(400, 'invalid id', undefined, 'invalid_id')
  return sourceId
}

function parseOrdinal(ordinal: string): number {
  const value = Number(ordinal)
  if (!Number.isInteger(value) || value < 0)
    throw new ApiError(400, 'invalid page number', undefined, 'invalid_page')
  return value
}

export const GET = withRoute(
  async (req: Request, ctx: { params: Promise<{ id: string; ordinal: string }> }) => {
    const workspaceId = sourcesWorkspace(requirePrincipal(req, { capability: 'reading.read' }))
    const { id, ordinal } = await ctx.params
    const sourceId = parseId(id)
    // The book's source must be in the caller's workspace before any page bytes are read. A source
    // outside it answers like a missing page, so the id does not reveal that the source exists.
    if (!getSource(sourceId, { workspaceId }))
      throw new ApiError(404, 'no such page', undefined, 'page_not_found')
    const page = readBookPage(sourceId, parseOrdinal(ordinal))
    if (!page) throw new ApiError(404, 'no such page', undefined, 'page_not_found')

    // `page.bytes` is a view over a buffer that may be shared; a body takes an ArrayBuffer, and
    // this copy is the page's own bytes (one image, already bounded by the import).
    return new Response(new Uint8Array(page.bytes).buffer, {
      status: 200,
      headers: {
        'content-type': page.mediaType,
        'content-length': String(page.bytes.byteLength),
        'cache-control': 'private, no-store',
        ...(page.textLayer ? { 'x-page-text-layer': 'present' } : {}),
      },
    })
  },
)
