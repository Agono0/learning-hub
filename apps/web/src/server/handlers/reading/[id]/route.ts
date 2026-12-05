/**
 * /api/reading/[id] — one source: read (with highlights), patch reading
 * position / priority / status / exact word position, delete.
 *
 * `positionWord` is the exact character offset the reader stopped at. It is saved with the
 * rounded `position` percent and wins on the next read, so "continue reading" lands on the word
 * the reader left, not on the start of the paragraph that percent rounds to (spec 18.75).
 * Every handler calls `requirePrincipal(req)` first. A bare gate only refuses a caller with no
 * principal, so it cannot tell a narrow key from a wide one: each method names the capability it
 * needs, and a key's scopes are translated through `SCOPE_CAPABILITIES` before the answer.
 */
import { z } from 'zod'
import { deleteSource, getSourceDetail, updateSource } from '@learning-hub/db'
import { sourceFor } from '../guard'
import { sourcesWorkspace } from '../_workspace'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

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
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const { id } = await ctx.params
  const sourceId = parseId(id)
  // Door then scope, and they answer different questions. `sourceFor` is the door: does this caller
  // hold a seat where this row lives, and if not the answer is the 404 a missing row gets.
  // `sourcesWorkspace` is the scope: which workspace THIS request acts in, which is the pin, or the
  // install's own workspace for the unpinned owner, and nothing else. A row outside it is not found.
  sourceFor(principal, sourceId)
  const workspaceId = sourcesWorkspace(principal)
  const detail = getSourceDetail(sourceId, { workspaceId })
  if (!detail) return Response.json({ error: 'not found', code: 'not_found' }, { status: 404 })
  return Response.json(detail)
})

export const PATCH = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const { id } = await ctx.params
  const sourceId = parseId(id)
  sourceFor(principal, sourceId)
  const workspaceId = sourcesWorkspace(principal)
  const body = await readJson(req, patchSourceSchema)

  const updated = updateSource(sourceId, body, { workspaceId })
  if (!updated) return Response.json({ error: 'not found', code: 'not_found' }, { status: 404 })
  return Response.json({ ok: true, source: updated })
})

export const DELETE = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'content.delete' })
  const { id } = await ctx.params
  const sourceId = parseId(id)
  sourceFor(principal, sourceId)
  deleteSource(sourceId, { workspaceId: sourcesWorkspace(principal) })
  return Response.json({ ok: true })
})
