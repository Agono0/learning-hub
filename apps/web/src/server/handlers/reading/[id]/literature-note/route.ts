/**
 * /api/reading/[id]/literature-note — the one literature note for a source (spec 18/06 RWF-006).
 *
 * GET answers the note the source already has, with the two things the note's own page needs to be
 * honest: whether the source still exists (rule 4) and whether its citation moved since the note was
 * written (rule 3).
 *
 * POST creates the note in one action with the template, optionally inserting the kept highlights in
 * the same action (rules 1 and 2). A source that already has a note gets that note back rather than a
 * second one.
 */
import { z } from 'zod'
import * as literatureNoteRepo from '@learning-hub/db/repos/literature-note'
import { getSourceDetail } from '@learning-hub/db/repos/reading'
import { sourceLinkState } from '@learning-hub/core/reading/literature-note'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { sourceFor } from '../../guard'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read', 'reading.read'],
} as const

const createSchema = z.object({
  insertHighlights: z.boolean().optional().default(true),
  format: z.enum(['plain', 'apa', 'mla']).optional().default('plain'),
})

function parseId(raw: string): number {
  const id = Number(raw)
  if (!Number.isInteger(id) || id <= 0)
    throw new ApiError(400, 'invalid id', undefined, 'invalid_id')
  return id
}

export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { capability: 'reading.read', allowMember: true })
  const { id } = await ctx.params
  const sourceId = parseId(id)
  const source = sourceFor(principal, sourceId, 'content.read')
  const note = literatureNoteRepo.literatureNoteForSource(sourceId, {
    workspaceId: source.workspaceId,
  })
  if (!note) return Response.json({ note: null })
  const exists = Boolean(getSourceDetail(sourceId, { workspaceId: source.workspaceId }))
  const change = literatureNoteRepo.literatureCitationChange(note.id, {
    workspaceId: source.workspaceId,
  })
  return Response.json({
    note,
    linkState: sourceLinkState({ sourceId: String(sourceId) }, exists),
    citation: change,
  })
})

export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  const sourceId = parseId(id)
  const source = sourceFor(principal, sourceId, 'content.edit')
  const body = await readJson(req, createSchema)
  const result = literatureNoteRepo.createLiteratureNoteForSource(sourceId, {
    format: body.format,
    insertHighlights: body.insertHighlights,
    workspaceId: source.workspaceId,
  })
  if (!result) return Response.json({ error: 'not found', code: 'not_found' }, { status: 404 })
  return Response.json({ ok: true, ...result }, { status: 201 })
})
