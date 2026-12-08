/**
 * /api/home/note?workspaceId= — the workspace home note (spec 04.44 PGS-553).
 *
 * PUT    { text, link?, expiresAt?, showToGuests? }  the owner writes or replaces the note. The
 *        core's `validateNote` decides: owner only, 300 characters, http(s) link or none.
 * DELETE  the note is gone for everyone.
 * POST   { dismiss: true }  the caller dismisses the current note; a replacement note (new id)
 *        shows again, because dismissal is per person per note id.
 */
import { z } from 'zod'
import { getHomePrefs, setHomePrefs } from '@learning-hub/db/repos/home-prefs'
import {
  clearWorkspaceHomeNote,
  getWorkspaceHomeNote,
  setWorkspaceHomeNote,
} from '@learning-hub/db/repos/workspace-home-notes'
import { noteVisible, validateNote } from '@learning-hub/core/pages/home-layout'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { pageScope, requireWorkspaceOwner } from '../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.read',
} as const

const putSchema = z
  .object({
    text: z.string().max(1000),
    link: z.string().max(2000).nullable().optional(),
    expiresAt: z.number().int().positive().nullable().optional(),
    showToGuests: z.boolean().optional(),
  })
  .strict()

export const PUT = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  const body = await readJson(req, putSchema)
  // validateNote owns the admin-only rule; the seat check here answers the same for the API.
  requireWorkspaceOwner(req, workspaceId)
  const verdict = validateNote({ text: body.text, link: body.link ?? null }, true)
  if (!verdict.ok) throw new ApiError(400, `That note cannot be saved: ${verdict.reason}`)
  const now = Date.now()
  const note = {
    workspaceId,
    id: `note-${now.toString(36)}`,
    text: body.text.trim(),
    link: body.link ?? null,
    authorId: principal.actorId,
    createdAt: now,
    expiresAt: body.expiresAt ?? null,
    showToGuests: body.showToGuests === true,
  }
  setWorkspaceHomeNote(note)
  return Response.json({ note })
})

export const DELETE = withRoute(async (req: Request) => {
  requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  requireWorkspaceOwner(req, workspaceId)
  clearWorkspaceHomeNote(workspaceId)
  return Response.json({ note: null })
})

const postSchema = z.object({ dismiss: z.literal(true) }).strict()

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const workspaceId = pageScope(req, 'content.read')
  await readJson(req, postSchema)
  const note = getWorkspaceHomeNote(workspaceId)
  const prefs = getHomePrefs(workspaceId, principal.actorId)
  const dismissed = prefs?.dismissedNoteIds ?? []
  if (note && !dismissed.includes(note.id)) {
    setHomePrefs(workspaceId, principal.actorId, { dismissedNoteIds: [...dismissed, note.id] })
  }
  return Response.json({
    visible: noteVisible(note, {
      now: Date.now(),
      dismissedIds: note && !dismissed.includes(note.id) ? [...dismissed, note.id] : dismissed,
      isGuest: false,
    }),
  })
})
