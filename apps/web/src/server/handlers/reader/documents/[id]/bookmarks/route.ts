/**
 * /api/reader/documents/:documentId/bookmarks (spec 18/02 PDF-004; migration 389).
 *
 * GET -> { bookmarks }: the reader's own marks in reading order.
 * POST { key, page, fraction?, label? } -> { ok, bookmark, created }: the same key twice changes nothing,
 *      so a retried save never doubles a mark. 201 the first time, 200 after. 409 when the key already
 *      belongs to another reader, because `bookmark_key` is unique across readers and answering with
 *      that row would hand this reader someone else's mark.
 * DELETE { key } -> { ok }: 404 when it was already gone.
 *
 * A member session is admitted and the row decides: `sourceFor` checks the caller's seat and role
 * in the source's workspace. GET reads with `content.read` and POST writes with `content.edit`.
 * DELETE names only a key, and the row it removes is the caller's own
 * (`removeBookmark(key, principal.actorId)`), so there is no document to check a seat against: the
 * mark was seat-checked when it was made. The author is the verified actor.
 *
 * DELETE is a session and nothing else. It names no capability, because a member session holds none
 * and the row is the caller's own, and a route that names no capability bounds a key by nothing: a
 * key minted for any scope at all would delete the owner's bookmarks. So a key answers 403
 * `session_required` here, the same answer the key-management routes give.
 */
import { z } from 'zod'
import * as readingStateRepo from '@learning-hub/db/repos/reading-state'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireSessionOnly } from '../../../../api-keys/_session'
import { sourceFor } from '../../../../reading/guard'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const noStore = { 'cache-control': 'no-store' }
const keySchema = z.string().min(1).max(64)
const postSchema = z.object({
  key: keySchema,
  page: z.number().int().min(1).max(1000000),
  fraction: z.number().min(0).max(1).optional(),
  label: z.string().max(200).nullable().optional(),
})
const deleteSchema = z.object({ key: keySchema })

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
  return Response.json(
    { bookmarks: readingStateRepo.listBookmarks(id, principal.actorId) },
    { headers: noStore },
  )
})

export const POST = withRoute(async (req: Request, ctx: Ctx) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const { id: documentId } = await ctx.params
  const id = documentIdOf(documentId)
  sourceFor(principal, id, 'content.edit')
  const body = await readJson(req, postSchema)
  const { bookmark, created, conflict } = readingStateRepo.addBookmark({
    key: body.key,
    documentId: id,
    page: body.page,
    fraction: body.fraction ?? 0,
    label: body.label ?? null,
    authorId: principal.actorId,
  })
  if (conflict)
    throw new ApiError(409, 'That bookmark key belongs to another reader', undefined, 'key_taken')
  return Response.json(
    { ok: true, bookmark, created },
    { status: created ? 201 : 200, headers: noStore },
  )
})

export const DELETE = withRoute(async (req: Request) => {
  // The row is the caller's own (`removeBookmark` filters on the verified actor), so identity is
  // the whole check and no capability is named: a member's capabilities live in their seat, and
  // this method carries no document to read a seat from. A session-only guard, because no
  // capability means nothing would bound a key here.
  const principal = requireSessionOnly(req, { allowMember: true })
  const body = await readJson(req, deleteSchema)
  if (!readingStateRepo.removeBookmark(body.key, principal.actorId))
    return Response.json({ error: 'not-found', code: 'not-found' }, { status: 404 })
  return Response.json({ ok: true }, { headers: noStore })
})
