/**
 * The glossary (spec 18.57, TXM-001 to TXM-008).
 *
 * GET  /api/terms?workspaceId=&text=&courseId=&documentId=&tag=   the terms a reader may see, with
 *                                                                  TXM-008's filters and counts
 * POST /api/terms?workspaceId= { action: ... }
 *   add     { term, definition?, documentId?, courseId?, tags?, anchor? }   add one term
 *   edit    { id, definition?, tags?, courseId?, anchor? }                  change its own fields
 *   delete  { id }                                                          drop it and its links
 *   link    { aId, bId }                                                    link two terms both ways
 *   unlink  { aId, bId }                                                    take that link back
 *
 * Every handler asks `requirePrincipal` first and then proves the caller holds a seat in the
 * workspace the request names, so a term list is never read across workspaces. The rules (one term
 * per folded spelling, a second add never overwriting a definition, deleting dropping links) live in
 * `@learning-hub/core/terms`; this handler only reads the workspace and writes back what changed.
 */
import { z } from 'zod'
import {
  addWorkspaceTerm,
  deleteWorkspaceTerm,
  editWorkspaceTerm,
  findTerms,
  getTerm,
  linkWorkspaceTerms,
  unlinkWorkspaceTerms,
} from '@learning-hub/db'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal, requireWorkspaceMember } from '@/lib/auth'

const WORKSPACE_ID = /^[0-9A-HJKMNP-TV-Z]{26}$/

const querySchema = z
  .object({
    workspaceId: z.string().regex(WORKSPACE_ID),
    text: z.string().max(200).optional(),
    courseId: z.string().max(128).optional(),
    documentId: z.string().max(128).optional(),
    tag: z.string().max(80).optional(),
  })
  .strict()

const anchorSchema = z
  .object({
    start: z.number().int().min(0),
    end: z.number().int().min(0),
    quote: z.string().max(400).optional(),
  })
  .strict()

const bodySchema = z.discriminatedUnion('action', [
  z
    .object({
      action: z.literal('add'),
      term: z.string().trim().min(1).max(120),
      definition: z.string().max(2000).optional(),
      documentId: z.string().max(128).nullable().optional(),
      courseId: z.string().max(128).nullable().optional(),
      tags: z.array(z.string().max(40)).max(20).optional(),
      anchor: anchorSchema.nullable().optional(),
    })
    .strict(),
  z
    .object({
      action: z.literal('edit'),
      id: z.string().min(1).max(80),
      term: z.string().trim().min(1).max(120).optional(),
      definition: z.string().max(2000).optional(),
      courseId: z.string().max(128).nullable().optional(),
      tags: z.array(z.string().max(40)).max(20).optional(),
      anchor: anchorSchema.nullable().optional(),
    })
    .strict(),
  z.object({ action: z.literal('delete'), id: z.string().min(1).max(80) }).strict(),
  z
    .object({
      action: z.literal('link'),
      aId: z.string().min(1).max(80),
      bId: z.string().min(1).max(80),
    })
    .strict(),
  z
    .object({
      action: z.literal('unlink'),
      aId: z.string().min(1).max(80),
      bId: z.string().min(1).max(80),
    })
    .strict(),
])

function workspaceOf(req: Request): string {
  const principal = requirePrincipal(req)
  const url = new URL(req.url)
  const workspaceId = url.searchParams.get('workspaceId') ?? ''
  if (!WORKSPACE_ID.test(workspaceId)) throw new ApiError(400, 'A valid workspaceId is required')
  requireWorkspaceMember(principal, workspaceId)
  return workspaceId
}

export const GET = withRoute(async (req: Request) => {
  const workspaceId = workspaceOf(req)
  const query = readQuery(req, querySchema)
  const result = findTerms(workspaceId, {
    text: query.text,
    courseId: query.courseId,
    documentId: query.documentId,
    tag: query.tag,
  })
  return Response.json({
    terms: result.items,
    counts: result.counts,
    filtered: Boolean(query.text ?? query.courseId ?? query.documentId ?? query.tag),
  })
})

export const POST = withRoute(async (req: Request) => {
  const workspaceId = workspaceOf(req)
  const input = await readJson(req, bodySchema)
  const now = new Date().toISOString()
  switch (input.action) {
    case 'add': {
      const result = addWorkspaceTerm(
        {
          workspaceId,
          now,
          term: {
            term: input.term,
            definition: input.definition,
            documentId: input.documentId ?? null,
            courseId: input.courseId ?? null,
            tags: input.tags,
            anchor: input.anchor ?? null,
          },
        },
      )
      return Response.json(
        { term: result.term, added: result.added },
        { status: result.added ? 201 : 200 },
      )
    }
    case 'edit': {
      const term = editWorkspaceTerm({
        workspaceId,
        id: input.id,
        now,
        patch: {
          term: input.term,
          definition: input.definition,
          courseId: input.courseId,
          tags: input.tags,
          anchor: input.anchor,
        },
      })
      if (!term) throw new ApiError(404, 'Term not found')
      return Response.json({ term, saved: true })
    }
    case 'delete': {
      const removed = deleteWorkspaceTerm({ workspaceId, id: input.id })
      if (!removed) throw new ApiError(404, 'Term not found')
      return Response.json({ removed: true })
    }
    case 'link': {
      const result = linkWorkspaceTerms({ workspaceId, aId: input.aId, bId: input.bId })
      if (!result.ok) throw new ApiError(422, 'Link refused', undefined, `terms.link.${result.reason}`)
      const a = getTerm(workspaceId, input.aId)
      const b = getTerm(workspaceId, input.bId)
      return Response.json({ a, b })
    }
    case 'unlink': {
      unlinkWorkspaceTerms({ workspaceId, aId: input.aId, bId: input.bId })
      return Response.json({
        a: getTerm(workspaceId, input.aId),
        b: getTerm(workspaceId, input.bId),
      })
    }
  }
})
