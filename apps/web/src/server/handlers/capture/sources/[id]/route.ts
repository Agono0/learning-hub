/**
 * /api/capture/sources/[id] (spec 17.29, REF-001).
 *
 * PATCH -> { ok, source }: replace a source's fields. 400 with the validation problems; 404 for
 *         an unknown or deleted source.
 * DELETE -> { ok: true }: delete a source. The row becomes a tombstone so sync carries the
 *          deletion; the captures attached to it are untouched.
 */
import { z } from 'zod'
import * as captureOrganizeRepo from '@learning-hub/db/repos/capture-organize'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'capture.rules' } as const

type Ctx = { params: Promise<{ id: string }> }

const sourceSchema = z.object({
  kind: z.enum(['web', 'book', 'article', 'document']),
  title: z.string().min(1).max(400),
  authors: z.array(z.string().max(200)).max(50).default([]),
  year: z.number().int().min(0).max(9999).nullable().default(null),
  url: z.string().max(2000).nullable().default(null),
  publisher: z.string().max(200).nullable().default(null),
  container: z.string().max(200).nullable().default(null),
  doi: z.string().max(200).nullable().default(null),
  isbn: z.string().max(20).nullable().default(null),
  pages: z.string().max(40).nullable().default(null),
  captureIds: z.array(z.number().int().positive()).max(500).optional(),
})

async function readId(ctx: Ctx): Promise<number | null> {
  const id = Number((await ctx.params).id)
  return Number.isInteger(id) && id > 0 ? id : null
}

export const PATCH = withRoute(async (req: Request, ctx: Ctx) => {
  requirePrincipal(req, { capability: 'capture.rules' })
  const id = await readId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  const input = await readJson(req, sourceSchema)
  const result = captureOrganizeRepo.updateSource(id, input)
  if (!result.ok) return Response.json({ error: result.error }, { status: result.status })
  return Response.json({ ok: true, source: result.value })
})

export const DELETE = withRoute(async (req: Request, ctx: Ctx) => {
  requirePrincipal(req, { capability: 'capture.rules' })
  const id = await readId(ctx)
  if (id === null) return Response.json({ error: 'Invalid id' }, { status: 400 })
  if (!captureOrganizeRepo.removeSource(id)) {
    return Response.json({ error: 'No source with that id.' }, { status: 404 })
  }
  return Response.json({ ok: true })
})
