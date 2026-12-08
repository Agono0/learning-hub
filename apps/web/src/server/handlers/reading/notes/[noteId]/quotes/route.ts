/**
 * POST /api/reading/notes/[noteId]/quotes — insert the source's kept highlights into its literature
 * note (spec 18/06 RWF-006 rule 2).
 *
 * One action, under the quotes heading, with the note's other sections left as they were written. The
 * answer says how many quotes went in and how many were skipped, so the surface can report the count
 * instead of claiming success for a note that had nothing kept yet.
 */
import { z } from 'zod'
import * as literatureNoteRepo from '@learning-hub/db/repos/literature-note'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { sourceFor } from '../../../guard'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'reading.write'],
} as const

const bodySchema = z.object({
  highlightIds: z.array(z.number().int().positive()).max(500).optional(),
})

function parseId(raw: string): number {
  const id = Number(raw)
  if (!Number.isInteger(id) || id <= 0)
    throw new ApiError(400, 'invalid id', undefined, 'invalid_id')
  return id
}

export const POST = withRoute(
  async (req: Request, ctx: { params: Promise<{ noteId: string }> }) => {
    const principal = requirePrincipal(req, { allowMember: true, capability: 'reading.write' })
    const { noteId } = await ctx.params
    const id = parseId(noteId)
    const sourceId = literatureNoteRepo.literatureNoteSourceId(id)
    if (sourceId === null) {
      return Response.json({ error: 'not found', code: 'not_found' }, { status: 404 })
    }
    const source = sourceFor(principal, sourceId, 'content.edit')
    const body = await readJson(req, bodySchema)
    const result = literatureNoteRepo.insertKeptQuotesIntoNote(id, {
      sourceId,
      workspaceId: source.workspaceId,
      highlightIds: body.highlightIds,
    })
    if (!result) return Response.json({ error: 'not found', code: 'not_found' }, { status: 404 })
    return Response.json({ ok: true, inserted: result.inserted, skipped: result.skipped })
  },
)
