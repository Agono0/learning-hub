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
 * A member session is admitted, and whether it may act on THIS source is the guard's question,
 * because the workspace is the source's rather than the request's: every method resolves the
 * principal with `allowMember`, then hands the source id to `sourceFor`, which reads the caller's
 * seat and role in that workspace. The author is always the verified actor, never a caller-supplied
 * identity. Reading needs `content.read`, writing `content.edit`, and DELETE `content.delete` - the
 * same names /api/reading/highlights asks for, so one capability answers both routes.
 *
 * PATCH and DELETE name a key and no source, so they read the row first (`highlightByKey`) and ask
 * the guard about the source the key belongs to. A key in a workspace the caller has no seat in
 * answers the same 404 an unknown key does.
 *
 * The capability is named at the identity call as well as at the guard, because a bare
 * `requirePrincipal` refuses every key with `key_route_ungated` (403) before the row is read - which
 * told a key pinned to another workspace that the source existed, the one thing this route's 404 is
 * there to hide. The two checks answer different questions: this one says whether the credential may
 * act at all, `sourceFor` says on which row.
 */
import { z } from 'zod'
import * as readerHighlightsRepo from '@learning-hub/db/repos/reader-highlights'
import { HIGHLIGHT_COLORS, cleanRects } from '@learning-hub/core/annotations/layer'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { sourceFor } from '../../reading/guard'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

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

const notFound = () => Response.json({ error: 'not-found', code: 'not-found' }, { status: 404 })

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true, capability: 'content.read' })
  const raw = new URL(req.url).searchParams.get('sourceId')
  const sourceId = Number(raw)
  if (!raw || !Number.isInteger(sourceId) || sourceId <= 0)
    throw new ApiError(400, 'Invalid sourceId', undefined, 'bad_source')
  sourceFor(principal, sourceId, 'content.read')
  return Response.json(
    { highlights: readerHighlightsRepo.listHighlights(sourceId) },
    { headers: noStore },
  )
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true, capability: 'content.edit' })
  const body = await readJson(req, postSchema)
  sourceFor(principal, body.sourceId, 'content.edit')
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
  const principal = requirePrincipal(req, { allowMember: true, capability: 'content.edit' })
  const body = await readJson(req, patchSchema)
  const existing = readerHighlightsRepo.highlightByKey(body.key)
  if (!existing) return notFound()
  sourceFor(principal, existing.sourceId, 'content.edit')
  const next = readerHighlightsRepo.updateHighlight(body.key, {
    ...(body.color !== undefined ? { color: body.color } : {}),
    ...(body.note !== undefined ? { note: body.note } : {}),
  })
  if (!next) return notFound()
  return Response.json({ ok: true, highlight: next }, { headers: noStore })
})

export const DELETE = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true, capability: 'content.delete' })
  const body = await readJson(req, deleteSchema)
  const existing = readerHighlightsRepo.highlightByKey(body.key)
  if (!existing) return notFound()
  sourceFor(principal, existing.sourceId, 'content.delete')
  if (!readerHighlightsRepo.removeHighlight(body.key)) return notFound()
  return Response.json({ ok: true }, { headers: noStore })
})
