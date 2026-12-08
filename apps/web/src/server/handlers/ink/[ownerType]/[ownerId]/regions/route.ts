/**
 * /api/ink/[ownerType]/[ownerId]/regions (spec 18.55 ZNE-001..008; migration 673).
 *
 * GET    ?page=N                    -> { regions } the live regions of one ink page, in the order they were made.
 * PUT    { page?, region }          -> one region saved: created, or replaced under its id (move, resize,
 *        relabel, kind change). The rectangle is in page fractions and is clamped inside the page. A blank
 *        label is refused with `label_required` and a region with no area with `empty_region`.
 * DELETE ?page=N&id=<regionId>      -> the region is removed and returned, so the screen can offer undo.
 * POST   { action: 'restore', id, page? } -> undo of a removal: the same id and label come back.
 * POST   { action: 'link' | 'unlink', id, noteId, page? } -> ZNE-005: link a region to a note, or take the link
 *        away. The note must exist (`note_not_found`), a region holds at most MAX_NOTES_PER_REGION notes
 *        (`note_limit`). Both are idempotent. GET drops links to notes that were deleted since the last read.
 * GET    ?note=<noteId>             -> { regions } every region of this owner that links to the note, any page
 *        (the note side of the two way link).
 * GET    ?page=N&export=1[&id=<regionId>] -> ZNE-004: { images, skipped } the cropped vector picture, caption,
 *        alt text, file name and pixel size of every region on the page in reading order, or of one region.
 *        The screen turns each picture into a PNG.
 *
 * Owner-only like the strokes route: reading needs `ink.read`, writing needs `ink.write`. An owner that names
 * a reader source (`source`, `document`, `pdf-page`) is then scoped to that row's workspace by the reader's
 * own guard, so a page of a document the caller cannot open is a 404 (#5116).
 */
import { z } from 'zod'
import * as inkRepo from '@learning-hub/db/repos/ink'
import * as inkRegionsRepo from '@learning-hub/db/repos/ink-regions'
import { decodeStroke, type InkStroke } from '@learning-hub/core/ink/index'
import { MAX_OWNER_ID, isInkOwnerType } from '@learning-hub/core/ink/page'
import { MAX_REGION_ID_LENGTH, isNoteId, regionImages } from '@learning-hub/core/zones/index'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { assertInkOwnerScope } from '@/server/handlers/ink/_scope'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['ink.read', 'ink.write'],
} as const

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

const postSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('restore'),
    id: z.string().min(1).max(MAX_REGION_ID_LENGTH),
    page: pageNo,
  }),
  z.object({
    action: z.enum(['link', 'unlink']),
    id: z.string().min(1).max(MAX_REGION_ID_LENGTH),
    noteId: z.string().min(1).max(20),
    page: pageNo,
  }),
])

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
  const principal = requirePrincipal(req, { capability: 'ink.read' })
  const { ownerType, ownerId } = await owner(ctx)
  assertInkOwnerScope(principal, ownerType, ownerId, 'ink.read')
  const params = new URL(req.url).searchParams
  const note = params.get('note')
  if (note !== null) {
    if (!isNoteId(note)) throw new ApiError(400, 'Invalid note', undefined, 'bad_note_id')
    const regions = inkRegionsRepo
      .listRegionsForNote(note)
      .filter((r) => r.ownerType === ownerType && r.ownerId === ownerId)
      .map((r) => r.region)
    return Response.json({ regions }, { headers: noStore })
  }
  const page = pageParam(req)
  const regions = inkRegionsRepo.pruneDeadNoteLinks(ownerType, ownerId, page)
  if (params.get('export') === '1') {
    const id = params.get('id')
    const chosen = id ? regions.filter((r) => r.id === id) : regions
    if (id && chosen.length === 0)
      return Response.json({ error: 'not-found', code: 'not-found' }, { status: 404 })
    const view = inkRepo.getPage(ownerType, ownerId, page)
    const strokes = (view?.strokes ?? [])
      .map((s) => decodeStroke(s.id, s.payload))
      .filter((s): s is InkStroke => s !== null)
    const size = { width: view?.page.width ?? 1000, height: view?.page.height ?? 640 }
    // Numbered over every region of the page, so one region's file name is the one the batch gives it.
    const all = regionImages(regions, strokes, size)
    const images = id ? all.images.filter((i) => i.id === id) : all.images
    const skipped = id ? all.skipped.filter((s) => s === id) : all.skipped
    return Response.json({ images, skipped }, { headers: noStore })
  }
  return Response.json({ regions }, { headers: noStore })
})

export const PUT = withRoute(async (req: Request, ctx: Ctx) => {
  const principal = requirePrincipal(req, { capability: 'ink.write' })
  const { ownerType, ownerId } = await owner(ctx)
  assertInkOwnerScope(principal, ownerType, ownerId, 'ink.write')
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
  const principal = requirePrincipal(req, { capability: 'ink.write' })
  const { ownerType, ownerId } = await owner(ctx)
  assertInkOwnerScope(principal, ownerType, ownerId, 'ink.write')
  const id = new URL(req.url).searchParams.get('id') ?? ''
  if (!id || id.length > MAX_REGION_ID_LENGTH)
    throw new ApiError(400, 'Invalid region id', undefined, 'bad_id')
  const removed = inkRegionsRepo.removeRegion(ownerType, ownerId, pageParam(req), id)
  if (!removed) return Response.json({ error: 'not-found', code: 'not-found' }, { status: 404 })
  return Response.json({ ok: true, region: removed }, { headers: noStore })
})

export const POST = withRoute(async (req: Request, ctx: Ctx) => {
  const principal = requirePrincipal(req, { capability: 'ink.write' })
  const { ownerType, ownerId } = await owner(ctx)
  assertInkOwnerScope(principal, ownerType, ownerId, 'ink.write')
  const body = await readJson(req, postSchema)
  if (body.action !== 'restore') {
    const input = {
      ownerType,
      ownerId,
      page: body.page,
      regionId: body.id,
      noteId: body.noteId,
    }
    const result =
      body.action === 'link'
        ? inkRegionsRepo.linkRegionToNote(input)
        : inkRegionsRepo.unlinkRegionFromNote(input)
    if (!result.ok) {
      const status = result.error === 'not-found' || result.error === 'note_not_found' ? 404 : 400
      return Response.json({ error: result.error, code: result.error }, { status })
    }
    return Response.json({ ok: true, region: result.region }, { headers: noStore })
  }
  const region = inkRegionsRepo.restoreRemovedRegion(ownerType, ownerId, body.page, body.id)
  if (!region)
    return Response.json({ error: 'nothing-to-do', code: 'nothing-to-do' }, { status: 404 })
  return Response.json({ ok: true, region }, { headers: noStore })
})
