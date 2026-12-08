/**
 * /api/reader/documents/:documentId/search?q= (spec 18/15 TLR-004).
 *
 * GET -> { status, total, groups, stalePages, minimum? }: a search over the document's stored page text
 *      layers, native and recognized together, grouped by page in page order. Each hit carries its page,
 *      the offset of the match in that page's text, the word box it starts in when the layer has boxes, one
 *      line of context, and the recognized mark and confidence band when the text was recognized. A query
 *      under three characters answers `too-short`; a document with no text anywhere answers `no-text-yet`,
 *      which is not the same as no match.
 *
 * A member session is admitted and the row decides: `sourceFor` checks the caller's seat and role
 * in the source's workspace, and reading needs `content.read`. Nothing leaves the device.
 */
import { ApiError, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { sourceFor } from '../../../../reading/guard'
import { searchDocument } from '@/server/page-text-layers'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.read', 'reading.read'],
} as const

const noStore = { 'cache-control': 'no-store' }

type Ctx = { params: Promise<{ id: string }> }

export const GET = withRoute(async (req: Request, ctx: Ctx) => {
  const principal = requirePrincipal(req, { capability: 'reading.read', allowMember: true })
  const { id } = await ctx.params
  const documentId = Number(id)
  if (!Number.isInteger(documentId) || documentId <= 0)
    throw new ApiError(400, 'Invalid documentId', undefined, 'bad_document')
  sourceFor(principal, documentId, 'content.read')
  const q = (new URL(req.url).searchParams.get('q') ?? '').slice(0, 200)
  return Response.json({ documentId, ...searchDocument(documentId, q) }, { headers: noStore })
})
