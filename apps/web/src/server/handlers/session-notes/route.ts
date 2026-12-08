/**
 * Session notes (bundle 5 slice 5k, spec 08 file 26).
 *
 * GET  /api/session-notes?session=&q=&limit= — newest first, with local
 *      search folded for case and Arabic spelling variants (AMB-2602).
 * POST /api/session-notes — one note or reflection. Plain text, 2000
 *      characters at most; blank text answers 204 and saves nothing
 *      (a skipped reflection is not recorded, AMB-2601 rule 2).
 *
 * Notes never appear on shared surfaces (AMB-2600 rule 8): this route
 * is the only reader and the session record endpoint does not embed them.
 * No analytics event is emitted with note text (AMB-2606).
 */
import { z } from 'zod'
import { NOTE_MAX_CHARS } from '@learning-hub/core/focus/session-notes'
import { createSessionNote, listSessionNotes } from '@learning-hub/db/repos/session-notes'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const postSchema = z.object({
  id: z.string().min(8).max(80).optional(),
  text: z.string().max(NOTE_MAX_CHARS),
  kind: z.enum(['note', 'reflection']).default('note'),
  offsetSeconds: z
    .number()
    .min(0)
    .max(7 * 24 * 3600),
  inBreak: z.boolean().optional(),
  sessionId: z.string().max(80).nullable().optional(),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const limit = Number(url.searchParams.get('limit') ?? 200)
  const notes = listSessionNotes({
    sessionId: url.searchParams.get('session') ?? undefined,
    query: url.searchParams.get('q') ?? undefined,
    limit: Number.isFinite(limit) ? limit : 200,
  })
  return Response.json({ notes })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, postSchema)
  const note = createSessionNote(body)
  if (!note) return new Response(null, { status: 204 })
  return Response.json({ note }, { status: 201 })
})
