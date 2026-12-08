/**
 * /api/notes — list + create notes. On create, [[wikilinks]] to existing notes
 * become note_links and markdown bullets become note_bullets rows.
 */
import { z } from 'zod'
import { createNote, listNotesInScope } from '@learning-hub/db/repos/notes'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireDeckInWorkspace } from '@/server/deck-scope'
import { writeScope } from '@/server/write-scope'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.create', 'content.read'],
} as const

const createNoteSchema = z.object({
  title: z.string().trim().min(1, 'title required'),
  content: z.string().optional(),
  supertag: z.enum(['BIBLIDEF', 'DEFINITION', 'THEOREM', 'PERSON', 'BOOK', 'CORNELL']).optional(),
  fields: z.record(z.string(), z.string()).optional(),
  status: z.enum(['inbox', 'project', 'area', 'resource', 'archive']).optional(),
  deckId: z.number().int().positive().optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.read', allowMember: true })
  const url = new URL(req.url)
  const q = url.searchParams.get('q')
  // S3-93: ?projectId=7 filters to notes linked to that task project
  // (fields.projectId, maintained by the notes PATCH fields path).
  const projectIdRaw = url.searchParams.get('projectId')
  const projectId =
    projectIdRaw !== null && /^\d+$/.test(projectIdRaw) ? Number(projectIdRaw) : undefined
  // The list is the caller's workspace, not the install's notes (#7089).
  const rows = listNotesInScope(writeScope(principal), { query: q, projectId, limit: 100 })
  return Response.json({ notes: rows })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.create', allowMember: true })
  const body = await readJson(req, createNoteSchema)
  // A note may name the deck it is filed against, and that deck is the caller's (#2421).
  if (body.deckId !== undefined && body.deckId !== null)
    requireDeckInWorkspace(body.deckId, principal.workspaceId)
  const res = createNote(writeScope(principal), {
    title: body.title,
    content: body.content,
    supertag: body.supertag,
    fields: body.fields,
    status: body.status,
    deckId: body.deckId,
  })
  return Response.json({ ok: true, note: res.note, links: res.links, bullets: res.bulletsCount })
})
