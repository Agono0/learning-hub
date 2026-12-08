/**
 * /api/reader/documents/:documentId/position (spec 18/02 PDF-001, 18/04 RDG-002; migration 388).
 *
 * GET -> { position } for the verified reader, or `null` before they have read the document.
 * PUT { page, fraction?, pageCount?, mode? } -> { ok, position }: the page is clamped into the document,
 *     so a file that shrank cannot leave the reader past its end. One row per reader per document, so a
 *     save replaces the last one and a reload always lands on the same place.
 *
 * A member session is admitted and the row decides: `sourceFor` checks the caller's seat and role
 * in the source's workspace. The reader is the verified actor, never a caller-supplied id.
 */
import { z } from 'zod'
import * as readingStateRepo from '@learning-hub/db/repos/reading-state'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { sourceFor } from '../../../../reading/guard'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const noStore = { 'cache-control': 'no-store' }
const putSchema = z.object({
  page: z.number().int().min(0).max(1000000),
  fraction: z.number().min(0).max(1).optional(),
  pageCount: z.number().int().min(1).max(1000000).nullable().optional(),
  mode: z.enum(['scroll', 'paged', 'split']).optional(),
})

type Ctx = { params: Promise<{ id: string }> }

function documentIdOf(raw: string): number {
  const id = Number(raw)
  if (!Number.isInteger(id) || id <= 0)
    throw new ApiError(400, 'Invalid documentId', undefined, 'bad_document')
  return id
}

export const GET = withRoute(async (req: Request, ctx: Ctx) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const { id: documentId } = await ctx.params
  const id = documentIdOf(documentId)
  sourceFor(principal, id, 'content.read')
  const position = readingStateRepo.getPosition(id, principal.actorId)
  return Response.json({ position }, { headers: noStore })
})

export const PUT = withRoute(async (req: Request, ctx: Ctx) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const { id: documentId } = await ctx.params
  const id = documentIdOf(documentId)
  sourceFor(principal, id, 'content.edit')
  const body = await readJson(req, putSchema)
  const position = readingStateRepo.savePosition({
    documentId: id,
    actorId: principal.actorId,
    page: body.page,
    fraction: body.fraction ?? 0,
    pageCount: body.pageCount ?? null,
    mode: body.mode ?? 'scroll',
  })
  return Response.json({ ok: true, position }, { headers: noStore })
})
