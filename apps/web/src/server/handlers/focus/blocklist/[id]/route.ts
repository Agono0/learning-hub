/**
 * /api/focus/blocklist/:id — edit or remove one entry.
 */
import { z } from 'zod'
import { BLOCKLIST_LIMITS } from '@learning-hub/core/focus-lock'
import { deleteBlockEntry, updateBlockEntry } from '@learning-hub/db/repos/focus-blocklist'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'study.state' } as const

const patchSchema = z.object({
  pattern: z.string().trim().min(1).max(BLOCKLIST_LIMITS.entryMaxLength).optional(),
  scope: z.enum(['host', 'suffix']).optional(),
  note: z.string().trim().max(BLOCKLIST_LIMITS.noteMaxLength).optional(),
})

/** PATCH /api/focus/blocklist/:id — change the pattern, the scope or the note. */
export const PATCH = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'study.state' })
  const { id } = await ctx.params
  const numericId = Number(id)
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return Response.json({ ok: false, error: 'invalid-id' }, { status: 400 })
  }
  const body = await readJson(req, patchSchema)
  const result = updateBlockEntry(numericId, body, { actorId: principal.actorId })
  if (!result.ok) {
    const status = result.error === 'missing' ? 404 : 400
    return Response.json({ ok: false, error: result.error }, { status })
  }
  return Response.json({ ok: true, entry: result.entry })
})

/** DELETE /api/focus/blocklist/:id — remove one entry. */
export const DELETE = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'study.state' })
  const { id } = await ctx.params
  const numericId = Number(id)
  if (!Number.isInteger(numericId) || numericId <= 0) {
    return Response.json({ ok: false, error: 'invalid-id' }, { status: 400 })
  }
  const deleted = deleteBlockEntry(numericId, { actorId: principal.actorId })
  if (!deleted) return Response.json({ ok: false, error: 'missing' }, { status: 404 })
  return Response.json({ ok: true })
})
