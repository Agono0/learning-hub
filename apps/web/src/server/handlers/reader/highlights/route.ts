/**
 * /api/reader/highlights (spec 18/03 ANN-001, ANN-002; migration 387).
 *
 * GET    ?sourceId=N  -> { highlights }: the source's live highlights in page and block order.
 * POST   { key, sourceId, blockPath, blockText, start, end, color, note?, page?, rects? }
 *        Create one highlight. A selection under 3 characters is refused with `too-short`, and a
 *        highlight that overlaps a live one in the same block merges into it (union range, both notes
 *        kept, the other key tombstoned) and answers with `merged`. Re-sending a key is a no-op.
 * PATCH  { key, color?, note? } -> { ok, highlight }; 404 for an unknown or removed key.
 * DELETE { key } -> { ok }; 404 when it was already gone.
 * POST   /resolve is a separate route (./resolve) so this one stays CRUD-only.
 *
 * Owner-only: every method starts with requirePrincipal, and the author is the verified actor, never a
 * caller-supplied identity. Reading needs `reading.read`, writing needs `reading.write`.
 */
import { z } from 'zod'
import * as readerHighlightsRepo from '@learning-hub/db/repos/reader-highlights'
import { HIGHLIGHT_COLORS, cleanRects } from '@learning-hub/core/annotations/layer'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const noStore = { 'cache-control': 'no-store' }
const keySchema = z.string().min(1).max(64)
const sourceSchema = z.number().int().positive()

const postSchema = z.object({
  key: keySchema,
  sourceId: sourceSchema,
  blockPath: z.string().min(1).max(200),
  blockText: z.string().max(200000),
  start: z.number().int().min(0),
  end: z.number().int().min(0),
  color: z.enum(HIGHLIGHT_COLORS).default('yellow'),
  note: z.string().max(10000).nullable().optional(),
  page: z.number().int().min(0).max(100000).nullable().optional(),
  rects: z.unknown().optional(),
})

const patchSchema = z.object({
  key: keySchema,
  color: z.enum(HIGHLIGHT_COLORS).optional(),
  note: z.string().max(10000).nullable().optional(),
})

const deleteSchema = z.object({ key: keySchema })

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'reading.read' })
  const raw = new URL(req.url).searchParams.get('sourceId')
  const sourceId = Number(raw)
  if (!raw || !Number.isInteger(sourceId) || sourceId <= 0)
    throw new ApiError(400, 'Invalid sourceId', undefined, 'bad_source')
  return Response.json(
    { highlights: readerHighlightsRepo.listHighlights(sourceId) },
    { headers: noStore },
  )
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'reading.write' })
  const body = await readJson(req, postSchema)
  let rects = null
  if (body.rects !== undefined && body.rects !== null) {
    rects = cleanRects(body.rects)
    if (!rects) throw new ApiError(400, 'Invalid rectangles', undefined, 'bad_rects')
  }
  const result = readerHighlightsRepo.createHighlight({
    key: body.key,
    sourceId: body.sourceId,
    blockPath: body.blockPath,
    blockText: body.blockText,
    start: body.start,
    end: body.end,
    color: body.color,
    note: body.note ?? null,
    page: body.page ?? null,
    rects,
    authorId: principal.actorId,
  })
  if (!result.ok) {
    const status = result.error === 'limit' ? 413 : 400
    return Response.json({ error: result.error, code: result.error }, { status })
  }
  return Response.json(
    { ok: true, highlight: result.highlight, created: result.created, merged: result.merged },
    { status: result.created ? 201 : 200, headers: noStore },
  )
})

export const PATCH = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'reading.write' })
  const body = await readJson(req, patchSchema)
  const next = readerHighlightsRepo.updateHighlight(body.key, {
    ...(body.color !== undefined ? { color: body.color } : {}),
    ...(body.note !== undefined ? { note: body.note } : {}),
  })
  if (!next) return Response.json({ error: 'not-found', code: 'not-found' }, { status: 404 })
  return Response.json({ ok: true, highlight: next }, { headers: noStore })
})

export const DELETE = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'reading.write' })
  const body = await readJson(req, deleteSchema)
  if (!readerHighlightsRepo.removeHighlight(body.key))
    return Response.json({ error: 'not-found', code: 'not-found' }, { status: 404 })
  return Response.json({ ok: true }, { headers: noStore })
})
