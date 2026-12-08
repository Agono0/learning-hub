/**
 * /api/ink/[ownerType]/[ownerId]/strokes (spec 18/01 INK-001; migrations 385-386).
 *
 * GET  ?page=N                       -> { page, strokes } with the live strokes in order (404 when the page
 *      has none yet). `page` defaults to 0.
 * PUT  { page?, width?, height?, background?, append?, remove? }
 *      One atomic save: the page row (size required the first time), the appended strokes (compact core
 *      payload, each checked) and the removed ids. The whole batch is refused when any stroke is bad, so a
 *      failed save leaves the page unchanged. Re-sending a stored stroke id is a no-op, so a retry is safe.
 * POST { action: 'undo' | 'redo', page? } -> { ok, id } undo removes the caller's newest live stroke, redo
 *      restores their most recently removed one under the same id. 404 when there is nothing to do.
 *
 * Owner-only: every method starts with requirePrincipal. Strokes record the verified actor as author, never
 * a caller-supplied identity. Reading needs `ink.read`, writing needs `ink.write` (owner sessions hold `*`).
 * An owner that names a reader source (`source`, `document`, `pdf-page`) is then scoped to that row's
 * workspace by the reader's own guard, so a page of a document the caller cannot open is a 404 (#5116).
 */
import { z } from 'zod'
import * as inkRepo from '@learning-hub/db/repos/ink'
import {
  MAX_BATCH_STROKES,
  MAX_OWNER_ID,
  cleanPageSize,
  isInkOwnerType,
  validateStrokeBatch,
} from '@learning-hub/core/ink/page'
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
  width: z.number().optional(),
  height: z.number().optional(),
  background: z.string().max(32).optional(),
  append: z.array(z.unknown()).max(MAX_BATCH_STROKES).optional(),
  remove: z.array(z.string().max(64)).max(MAX_BATCH_STROKES).optional(),
})

const postSchema = z.object({ action: z.enum(['undo', 'redo']), page: pageNo })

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

export const GET = withRoute(async (req: Request, ctx: Ctx) => {
  const principal = requirePrincipal(req, { capability: 'ink.read' })
  const { ownerType, ownerId } = await owner(ctx)
  assertInkOwnerScope(principal, ownerType, ownerId, 'ink.read')
  const raw = new URL(req.url).searchParams.get('page')
  const n = raw === null || raw === '' ? 0 : Number(raw)
  if (!Number.isInteger(n) || n < 0 || n > 100000)
    throw new ApiError(400, 'Invalid page', undefined, 'bad_page')
  const view = inkRepo.getPage(ownerType, ownerId, n)
  if (!view)
    return Response.json(
      { error: 'not-found', code: 'not-found' },
      { status: 404, headers: noStore },
    )
  return Response.json(
    {
      page: {
        pageNo: view.page.pageNo,
        width: view.page.width,
        height: view.page.height,
        background: view.page.background,
        updatedAt: view.page.updatedAt,
      },
      strokes: view.strokes.map((s) => ({ id: s.id, payload: s.payload })),
    },
    { headers: noStore },
  )
})

export const PUT = withRoute(async (req: Request, ctx: Ctx) => {
  const principal = requirePrincipal(req, { capability: 'ink.write' })
  const { ownerType, ownerId } = await owner(ctx)
  assertInkOwnerScope(principal, ownerType, ownerId, 'ink.write')
  const body = await readJson(req, putSchema)
  let size: { width: number; height: number } | null = null
  if (body.width !== undefined || body.height !== undefined) {
    size = cleanPageSize(body.width, body.height)
    if (!size) throw new ApiError(400, 'Invalid page size', undefined, 'bad_size')
  }
  let append: Array<{ id: string; payload: unknown }> | undefined
  if (body.append && body.append.length > 0) {
    const checked = validateStrokeBatch(body.append)
    if (!checked.ok)
      return Response.json(
        { error: checked.error, code: checked.error, index: checked.index },
        { status: 400 },
      )
    append = checked.strokes.map((s) => ({ id: s.id, payload: s.payload }))
  }
  const result = inkRepo.savePageChecked({
    ownerType,
    ownerId,
    pageNo: body.page,
    ...(size ?? {}),
    ...(body.background !== undefined ? { background: body.background } : {}),
    ...(append ? { append } : {}),
    ...(body.remove ? { remove: body.remove } : {}),
    authorId: principal.actorId,
  })
  if (!result.ok) {
    const status = result.error === 'page-full' ? 413 : 400
    return Response.json({ error: result.error, code: result.error }, { status })
  }
  return Response.json(
    {
      ok: true,
      created: result.created,
      appended: result.appended,
      removed: result.removed,
      strokes: result.liveStrokes,
    },
    { status: result.created ? 201 : 200, headers: noStore },
  )
})

export const POST = withRoute(async (req: Request, ctx: Ctx) => {
  const principal = requirePrincipal(req, { capability: 'ink.write' })
  const { ownerType, ownerId } = await owner(ctx)
  assertInkOwnerScope(principal, ownerType, ownerId, 'ink.write')
  const body = await readJson(req, postSchema)
  const id =
    body.action === 'undo'
      ? inkRepo.undoLast(ownerType, ownerId, principal.actorId, body.page)
      : inkRepo.redoLast(ownerType, ownerId, principal.actorId, body.page)
  if (!id) return Response.json({ error: 'nothing-to-do', code: 'nothing-to-do' }, { status: 404 })
  return Response.json({ ok: true, id }, { headers: noStore })
})
