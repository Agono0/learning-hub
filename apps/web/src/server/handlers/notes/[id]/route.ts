/**
 * /api/notes/[id] — read (with backlinks + bullets), update (re-sync wikilink
 * links + bullet sync plan), delete.
 *
 * The id comes from the address, so the capability each method asks for says what the caller may do
 * in their workspace and says nothing about this row. Read and delete therefore go through the
 * scoped repository calls: a note in another workspace answers 404, the same as one that is not
 * there, and the delete removes nothing (#7089).
 */
import { z } from 'zod'
import { logDeletion } from '@learning-hub/db/deletion-log'
import {
  deleteNoteInScope,
  getNoteDetailInScope,
  updateNoteInScope,
} from '@learning-hub/db/repos/notes'
import * as inkRegionsRepo from '@learning-hub/db/repos/ink-regions'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

const patchNoteSchema = z.object({
  title: z.string().optional(),
  content: z.string().optional(),
  supertag: z
    .enum(['BIBLIDEF', 'DEFINITION', 'THEOREM', 'PERSON', 'BOOK', 'CORNELL'])
    .nullable()
    .optional(),
  fields: z.record(z.string(), z.string()).nullable().optional(),
  status: z.enum(['inbox', 'project', 'area', 'resource', 'archive']).optional(),
})

export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  // A member reaches the detail for the same reason the list reaches them: the read below is
  // `getNoteDetailInScope`, so a note in another workspace answers 404 exactly as a missing one does
  // (#7089). Without this flag the list answered a member 200 and the row it returned could not be
  // opened.
  const principal = requirePrincipal(req, { capability: 'content.read', allowMember: true })
  const { id } = await ctx.params
  const noteId = Number(id)
  const detail = getNoteDetailInScope(writeScope(principal), noteId)
  if (!detail) return Response.json({ error: 'not found' }, { status: 404 })
  return Response.json(detail)
})

export const PATCH = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const { id } = await ctx.params
  const noteId = Number(id)
  const body = await readJson(req, patchNoteSchema)

  const res = updateNoteInScope(writeScope(principal), noteId, body)
  if (!res.note) return Response.json({ error: 'not found' }, { status: 404 })

  return Response.json({
    ok: true,
    bulletsPlan: res.bulletsPlan,
    linksCreated: res.linksCreated,
  })
})

export const DELETE = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'content.delete' })
  const { id } = await ctx.params
  const noteId = Number(id)
  const scope = writeScope(principal)
  const detail = getNoteDetailInScope(scope, noteId)
  if (!detail) return Response.json({ error: 'not found' }, { status: 404 })
  deleteNoteInScope(scope, noteId)
  // ZNE-005 rule 2: no ink region keeps a link to the note that was just deleted.
  inkRegionsRepo.dropNoteLinks(String(noteId))
  // HIS-073: note deletes are hard deletes with no trash entry, so the row is permanent.
  logDeletion({ itemType: 'note', itemId: id, title: detail.note.title, permanent: true })
  return Response.json({ ok: true })
})
