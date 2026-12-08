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
 *
 * Whose notes these are (#5493). Both methods scope to the caller's workspace: a note belongs to the
 * workspace that wrote it, and `null` is the install's own. Before this, `GET` answered with every
 * note in the install and `POST` upserted onto any id a caller named, so a key pinned to one
 * workspace could read another workspace's private note text and overwrite it by id. A note written
 * while its session is still running has no session record yet, so it carries the writer's scope; a
 * note that names a session has to name one of the caller's, and an id that exists outside the
 * caller's scope is refused rather than overwritten. Who may call this route is unchanged -
 * `requirePrincipal` refuses a member session before any scoping runs - so this narrows reach and
 * does not widen it.
 */
import { z } from 'zod'
import { NOTE_MAX_CHARS } from '@learning-hub/core/focus/session-notes'
import { createSessionNote, listSessionNotes } from '@learning-hub/db/repos/session-notes'
import { getSessionRecord } from '@learning-hub/db/repos/sessions'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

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
  const principal = requirePrincipal(req, { capability: 'content.read' })
  const url = new URL(req.url)
  const limit = Number(url.searchParams.get('limit') ?? 200)
  const notes = listSessionNotes(
    {
      sessionId: url.searchParams.get('session') ?? undefined,
      query: url.searchParams.get('q') ?? undefined,
      limit: Number.isFinite(limit) ? limit : 200,
    },
    writeScope(principal).workspaceId,
  )
  return Response.json({ notes })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const scope = writeScope(principal).workspaceId
  const body = await readJson(req, postSchema)
  // A session id that is not the caller's answers the same 404 a missing one does, so the route
  // never confirms that a record it will not touch is there.
  if (body.sessionId && !getSessionRecord(body.sessionId, scope)) {
    return Response.json({ error: 'Session not found.' }, { status: 404 })
  }
  const created = createSessionNote(body, scope)
  if (created.kind === 'blank') return new Response(null, { status: 204 })
  if (created.kind === 'id-taken') {
    return Response.json({ error: 'That note id is already in use.' }, { status: 409 })
  }
  return Response.json({ note: created.note }, { status: 201 })
})
