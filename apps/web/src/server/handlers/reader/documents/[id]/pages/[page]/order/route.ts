/**
 * /api/reader/documents/:id/pages/:page/order (spec 18/07 RAX-003, migration 412): the reading order a
 * scanned or multi-column page is read in.
 *
 * GET  -> { documentId, page, current, versions }: the current order, or null when the page was never
 *         corrected, plus the corrections kept for undo, newest first.
 * PUT  { blockIds } -> appends a correction and returns the new current order.
 * PUT  { undo: true } -> takes back the newest correction; 409 `nothing_to_undo` when there is none.
 *
 * A block id list is the whole order, not a move: the reader computes the order from the blocks' geometry and
 * its own corrections, so a request that reordered on the server could disagree with what the user saw. The
 * order is what a screen reader reads, so an empty order or one that names a block twice is refused rather
 * than stored.
 */
import { z } from 'zod'
import * as pdfReadingOrderRepo from '@learning-hub/db/repos/pdf-reading-order'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { sourceFor } from '../../../../../../reading/guard'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const noStore = { 'cache-control': 'no-store' }

type Params = { params: Promise<{ id: string; page: string }> }

const putSchema = z
  .object({
    blockIds: z.array(z.string().trim().min(1).max(200)).max(5000).optional(),
    undo: z.boolean().optional(),
  })
  .strict()

function scope(id: string, page: string): { documentId: string; page: number } {
  const documentId = id.trim()
  const numericDocumentId = Number(documentId)
  if (!Number.isInteger(numericDocumentId) || numericDocumentId <= 0)
    throw new ApiError(400, 'A document id is required', undefined, 'invalid_id')
  const pageNumber = Number(page)
  if (!Number.isInteger(pageNumber) || pageNumber < 1) {
    throw new ApiError(400, 'A page number is required', undefined, 'invalid_page')
  }
  return { documentId, page: pageNumber }
}

export const GET = withRoute(async (req: Request, ctx: Params) => {
  const principal = requirePrincipal(req, { allowMember: true, capability: 'content.read' })
  const { id, page } = await ctx.params
  const { documentId, page: pageNumber } = scope(id, page)
  sourceFor(principal, Number(documentId), 'content.read')
  return Response.json(pdfReadingOrderRepo.getPageReadingOrder(documentId, pageNumber), {
    headers: noStore,
  })
})

export const PUT = withRoute(async (req: Request, ctx: Params) => {
  const principal = requirePrincipal(req, { allowMember: true, capability: 'content.edit' })
  const { id, page } = await ctx.params
  const { documentId, page: pageNumber } = scope(id, page)
  sourceFor(principal, Number(documentId), 'content.edit')
  const body = await readJson(req, putSchema)
  if (body.undo === true) {
    if (body.blockIds !== undefined) {
      throw new ApiError(
        400,
        'Send either an order or an undo, not both',
        undefined,
        'ambiguous_request',
      )
    }
    const undone = pdfReadingOrderRepo.undoPageReadingOrder(documentId, pageNumber)
    if (!undone.ok) {
      return Response.json(
        { code: undone.error, error: 'This page has no correction to take back.' },
        { status: 409, headers: noStore },
      )
    }
    return Response.json(
      { documentId, page: pageNumber, current: undone.current, versions: undone.versions },
      { headers: noStore },
    )
  }
  if (body.blockIds === undefined) {
    throw new ApiError(400, 'An order is required', undefined, 'missing_order')
  }
  const put = pdfReadingOrderRepo.putPageReadingOrder({
    documentId,
    page: pageNumber,
    blockIds: body.blockIds,
  })
  if (!put.ok) {
    return Response.json(
      {
        code: put.error,
        error:
          put.error === 'empty_order'
            ? 'An order needs at least one block.'
            : put.error === 'duplicate_block'
              ? 'A block appears twice in this order.'
              : 'A page keeps at most 5000 blocks.',
      },
      { status: 400, headers: noStore },
    )
  }
  return Response.json(
    { documentId, page: pageNumber, current: put.current, versions: put.versions },
    { status: 201, headers: noStore },
  )
})
