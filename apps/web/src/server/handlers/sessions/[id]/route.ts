/**
 * Session edits and removal (AMB-900 rule 4).
 *
 * PATCH /api/sessions/:id — length (endedAt/focusedSeconds), rating and
 * wrap-up note (noteId) edits. Inside the 7-day window they apply directly; afterwards the
 * change is kept and stamped `corrected_at`, and the response carries
 * `correction: true` so the log can mark it. Unknown id answers 404.
 * DELETE /api/sessions/:id — soft-delete tombstone the next sync
 * propagates; a deleted task never deletes the session (rule 7).
 *
 * Both act only inside the caller's workspace (#5493). An id that belongs to another workspace
 * answers the same 404 an id that does not exist does: the route never confirms that a record it
 * will not touch is there, which is the contract `requireOwnedRow` states for an id-addressed
 * resource. The scope is `writeScope`, the same rule the column's writer uses.
 */
import { z } from 'zod'
import { deleteSessionRecord, editSessionRecord } from '@learning-hub/db/repos/sessions'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'session.manage' } as const

const patchSessionSchema = z.object({
  endedAt: z.string().min(10).max(40).optional(),
  focusedSeconds: z
    .number()
    .int()
    .min(0)
    .max(24 * 3600)
    .optional(),
  rating: z.number().int().min(1).max(5).nullable().optional(),
  /** Wrap-up note link (AMB-1601); null unlinks. */
  noteId: z.string().max(80).nullable().optional(),
})

type Params = { params: Promise<{ id: string }> }

export const PATCH = withRoute(async (req: Request, ctx?: unknown) => {
  const principal = requirePrincipal(req, { capability: 'session.manage' })
  const { id } = await (ctx as Params).params
  const body = await readJson(req, patchSessionSchema)
  // Out-of-range values are refused by `patchSessionSchema` above, so this repo call has no
  // validation failure to map: a throw here is a fault and must reach the 500 path. Mapping it to a
  // 400 with its message told the client what the store said.
  const updated = editSessionRecord(id, body, writeScope(principal).workspaceId)
  if (!updated) return Response.json({ error: 'Session not found.' }, { status: 404 })
  return Response.json({ session: updated.record, correction: updated.correction })
})

export const DELETE = withRoute(async (req: Request, ctx?: unknown) => {
  const principal = requirePrincipal(req, { capability: 'session.manage' })
  const { id } = await (ctx as Params).params
  if (!deleteSessionRecord(id, writeScope(principal).workspaceId)) {
    return Response.json({ error: 'Session not found.' }, { status: 404 })
  }
  return new Response(null, { status: 204 })
})
