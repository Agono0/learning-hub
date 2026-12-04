/**
 * /api/ink/[ownerType]/[ownerId]/regions (spec 18.55 ZNE-001..008; migration 673).
 *
 * GET    ?page=N                    -> { regions } the live regions of one ink page, in the order they were made.
 * PUT    { page?, region }          -> one region saved: created, or replaced under its id (move, resize,
 *        relabel, kind change). The rectangle is in page fractions and is clamped inside the page. A blank
 *        label is refused with `label_required` and a region with no area with `empty_region`.
 * DELETE ?page=N&id=<regionId>      -> the region is removed and returned, so the screen can offer undo.
 * POST   { action: 'restore', id, page? } -> undo of a removal: the same id and label come back.
 *
 * Owner-only like the strokes route: reading needs `ink.read`, writing needs `ink.write`.
 */
import { z } from 'zod'
import { inkRegionsRepo } from '@learning-hub/db'
import { MAX_OWNER_ID, isInkOwnerType } from '@learning-hub/core/ink/page'
import { MAX_REGION_ID_LENGTH } from '@learning-hub/core/zones/index'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

type Ctx = { params: Promise<{ ownerType: string; ownerId: string }> }

const noStore = { 'cache-control': 'no-store' }
const OWNER_ID_RE = /^[A-Za-z0-9_.:-]+$/

const pageNo = z.number().int().min(0).max(100000).default(0)

const putSchema = z.object({
  page: pageNo,
  region: z.object({
    id: z.string().min(1).max(MAX_REGION_ID_LENGTH),
    label: z.string().max(500),
    kind: z.string().max(16).optional(),
    rect: z.object({ x: z.number(), y: z.number(), w: z.number(), h: z.number() }),
    text: z.string().max(10000).optional(),
  }),
})

const postSchema = z.object({
  action: z.literal('restore'),
  id: z.string().min(1).max(MAX_REGION_ID_LENGTH),
  page: pageNo,
})

async function owner(ctx: Ctx): Promise<{ ownerType: string; ownerId: string }> {
  const { ownerType, ownerId } = await ctx.params
  if (
    !isInkOwnerType(ownerType) ||
    !ownerId ||
    ownerId.length > MAX_OWNER_ID ||
    !OWNER_ID_RE.test(ownerId)
  )
    throw new ApiError(400, 'Invalid ink owner', undefined, 'bad_owner')
  return { ownerType, ownerId }
}

function pageParam(req: Request): number {
  const raw = new URL(req.url).searchParams.get('page')
  const n = raw === null || raw === '' ? 0 : Number(raw)
  if (!Number.isInteger(n) || n < 0 || n > 100000)
    throw new ApiError(400, 'Invalid page', undefined, 'bad_page')
  return n
}

export const GET = withRoute(async (req: Request, ctx: Ctx) => {
  requirePrincipal(req, { capability: 'ink.read' })
  const { ownerType, ownerId } = await owner(ctx)
  const regions = inkRegionsRepo.listRegions(ownerType, ownerId, pageParam(req))
  return Response.json({ regions }, { headers: noStore })
})

export const PUT = withRoute(async (req: Request, ctx: Ctx) => {
  const principal = requirePrincipal(req, { capability: 'ink.write' })
  const { ownerType, ownerId } = await owner(ctx)
  const body = await readJson(req, putSchema)
  const result = inkRegionsRepo.saveRegionChecked({
    ownerType,
    ownerId,
    authorId: principal.actorId,
    draft: { ...body.region, page: body.page },
  })
  if (!result.ok) {
    const status = result.error === 'region_limit' ? 413 : 400
    return Response.json({ error: result.error, code: result.error }, { status })
  }
  return Response.json(
    { ok: true, region: result.region },
    { status: result.created ? 201 : 200, headers: noStore },
  )
})

export const DELETE = withRoute(async (req: Request, ctx: Ctx) => {
  requirePrincipal(req, { capability: 'ink.write' })
  const { ownerType, ownerId } = await owner(ctx)
  const id = new URL(req.url).searchParams.get('id') ?? ''
  if (!id || id.length > MAX_REGION_ID_LENGTH)
    throw new ApiError(400, 'Invalid region id', undefined, 'bad_id')
  const removed = inkRegionsRepo.removeRegion(ownerType, ownerId, pageParam(req), id)
  if (!removed) return Response.json({ error: 'not-found', code: 'not-found' }, { status: 404 })
  return Response.json({ ok: true, region: removed }, { headers: noStore })
})

export const POST = withRoute(async (req: Request, ctx: Ctx) => {
  requirePrincipal(req, { capability: 'ink.write' })
  const { ownerType, ownerId } = await owner(ctx)
  const body = await readJson(req, postSchema)
  const region = inkRegionsRepo.restoreRemovedRegion(ownerType, ownerId, body.page, body.id)
  if (!region)
    return Response.json({ error: 'nothing-to-do', code: 'nothing-to-do' }, { status: 404 })
  return Response.json({ ok: true, region }, { headers: noStore })
})
