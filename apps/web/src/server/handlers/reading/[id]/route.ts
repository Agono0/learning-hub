/**
 * /api/reading/[id] — one source: read (with highlights), patch reading
 * position / priority / status / exact word position, delete.
 *
 * `positionWord` is the exact character offset the reader stopped at. It is saved with the
 * rounded `position` percent and wins on the next read, so "continue reading" lands on the word
 * the reader left, not on the start of the paragraph that percent rounds to (spec 18.75).
 * Every handler calls `requirePrincipal` with `allowMember` and its capability - `content.read` on GET,
 * `content.edit` on POST, `content.delete` on DELETE. The capability has to be named at the identity
 * call as well as at the guard: a bare `requirePrincipal` refuses every key with `key_route_ungated`
 * before `sourceFor` reads the row, which told a key with no seat here that the row exists - the one
 * thing this route's 404 is there to hide. A member session is a
 * principal, and whether it may act on THIS row is `sourceFor`'s question, because the workspace is
 * the row's rather than the request's. Each method then names the capability it needs, and
 * `sourceFor` reads it from the caller's seat and role in the row's workspace (a key's scopes are
 * translated through `SCOPE_CAPABILITIES` before that, so a narrow key is refused there).
 */
import { z } from 'zod'
import { deleteSource, getSourceDetail, updateSource } from '@learning-hub/db/repos/reading'
import { sourceFor } from '../guard'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

const patchSourceSchema = z.object({
  position: z.number().min(0).max(100).optional(),
  // Character offset into the source content; the column is nullable, so `null` clears a stale
  // offset when the reader saves a percent without one.
  positionWord: z.number().int().min(0).nullable().optional(),
  priority: z.number().min(0).max(100).optional(),
  status: z.string().optional(),
})

function parseId(id: string): number {
  const sourceId = Number(id)
  if (!Number.isInteger(sourceId) || sourceId <= 0)
    throw new ApiError(400, 'invalid id', undefined, 'invalid_id')
  return sourceId
}

export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { allowMember: true, capability: 'content.read' })
  const { id } = await ctx.params
  const sourceId = parseId(id)
  // One row, so the row's own workspace is the scope: `sourceFor` has already decided that this
  // caller may act on it there. A request scope on top of that can only subtract a row the guard
  // just admitted - which is how an unpinned owner lost every source in a shared workspace, since
  // their request scope is `local`. The request scope belongs on the reads that have no row (a
  // list, a create); here the row is the answer.
  const source = sourceFor(principal, sourceId, 'content.read')
  const detail = getSourceDetail(sourceId, { workspaceId: source.workspaceId })
  if (!detail) return Response.json({ error: 'not found', code: 'not_found' }, { status: 404 })
  return Response.json(detail)
})

export const PATCH = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { allowMember: true, capability: 'content.edit' })
  const { id } = await ctx.params
  const sourceId = parseId(id)
  const source = sourceFor(principal, sourceId, 'content.edit')
  const body = await readJson(req, patchSourceSchema)

  const updated = updateSource(sourceId, body, { workspaceId: source.workspaceId })
  if (!updated) return Response.json({ error: 'not found', code: 'not_found' }, { status: 404 })
  return Response.json({ ok: true, source: updated })
})

export const DELETE = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { allowMember: true, capability: 'content.delete' })
  const { id } = await ctx.params
  const sourceId = parseId(id)
  const source = sourceFor(principal, sourceId, 'content.delete')
  deleteSource(sourceId, { workspaceId: source.workspaceId })
  return Response.json({ ok: true })
})
