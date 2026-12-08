/**
 * One session note (bundle 5 slice 5k).
 *
 * PATCH  /api/session-notes/:id — `{ text }` edits (marks edited_at),
 *        `{ subject }` attaches or detaches (null) a subject, and
 *        `{ restore: true }` undoes a delete inside the UI's 10 second
 *        window (AMB-2602). Unknown id answers 404.
 * DELETE /api/session-notes/:id — tombstone.
 */
import { z } from 'zod'
import { NOTE_MAX_CHARS } from '@learning-hub/core/focus/session-notes'
import {
  deleteSessionNote,
  editSessionNote,
  restoreSessionNote,
  setSessionNoteSubject,
} from '@learning-hub/db/repos/session-notes'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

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
  requirePrincipal(req, { capability: 'content.edit' })
  const { id } = await (ctx as Params).params
  const body = await readJson(req, patchSchema)
  try {
    let note = body.restore ? restoreSessionNote(id) : undefined
    if (body.text !== undefined) note = editSessionNote(id, body.text)
    if (body.subject !== undefined) note = setSessionNoteSubject(id, body.subject)
    if (!note) return Response.json({ error: 'Note not found.' }, { status: 404 })
    return Response.json({ note })
  } catch (err) {
    return Response.json({ error: (err as Error).message }, { status: 400 })
  }
})

export const DELETE = withRoute(async (req: Request, ctx?: unknown) => {
  requirePrincipal(req, { capability: 'content.delete' })
  const { id } = await (ctx as Params).params
  deleteSessionNote(id)
  return new Response(null, { status: 204 })
})
