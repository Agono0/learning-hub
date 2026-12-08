/**
 * One session note (bundle 5 slice 5k).
 *
 * PATCH  /api/session-notes/:id — `{ text }` edits (marks edited_at),
 *        `{ subject }` attaches or detaches (null) a subject, and
 *        `{ restore: true }` undoes a delete inside the UI's 10 second
 *        window (AMB-2602). Unknown id answers 404.
 * DELETE /api/session-notes/:id — tombstone.
 *
 * Both act only inside the caller's workspace (#5493). An id that belongs to another workspace
 * answers the same 404 an id that does not exist does - the route never confirms that a note it will
 * not touch is there - and the tombstone is scoped the same way, so a foreign id is left exactly as
 * it was. `DELETE` still answers 204 for an id it did not touch: a delete of something already gone
 * is not an error to the person pressing it, and the row is the evidence, not the status code.
 */
import { z } from 'zod'
import { NOTE_MAX_CHARS } from '@learning-hub/core/focus/session-notes'
import {
  deleteSessionNote,
  editSessionNote,
  restoreSessionNote,
  setSessionNoteSubject,
  SessionNoteInputError,
} from '@learning-hub/db/repos/session-notes'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit'],
} as const

const patchSchema = z.object({
  text: z.string().max(NOTE_MAX_CHARS).optional(),
  subject: z
    .object({
      kind: z.enum(['deck', 'course', 'reading']),
      id: z.string().min(1).max(80),
      label: z.string().min(1).max(200),
    })
    .nullable()
    .optional(),
  restore: z.boolean().optional(),
})

type Params = { params: Promise<{ id: string }> }

export const PATCH = withRoute(async (req: Request, ctx?: unknown) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const scope = writeScope(principal).workspaceId
  const { id } = await (ctx as Params).params
  const body = await readJson(req, patchSchema)
  try {
    let note = body.restore ? restoreSessionNote(id, scope) : undefined
    if (body.text !== undefined) note = editSessionNote(id, body.text, scope)
    if (body.subject !== undefined) note = setSessionNoteSubject(id, body.subject, scope)
    if (!note) return Response.json({ error: 'Note not found.' }, { status: 404 })
    return Response.json({ note })
  } catch (err) {
    // Only a refused input is the caller's to see. A database fault must reach the 500 path, and its
    // message must not be the body of a 400: that tells a client what the store said.
    if (err instanceof SessionNoteInputError)
      return Response.json({ error: err.message }, { status: 400 })
    throw err
  }
})

export const DELETE = withRoute(async (req: Request, ctx?: unknown) => {
  const principal = requirePrincipal(req, { capability: 'content.delete' })
  const { id } = await (ctx as Params).params
  deleteSessionNote(id, writeScope(principal).workspaceId)
  return new Response(null, { status: 204 })
})
