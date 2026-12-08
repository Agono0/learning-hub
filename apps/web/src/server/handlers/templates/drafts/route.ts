/**
 * /api/templates/drafts: the working documents of the visual template builder (spec 49).
 *
 * GET             lists every draft, newest edit first.
 * GET  `?id=`     returns one draft, 404 when it is gone.
 * POST `{ doc }`  saves (upserts) the draft and answers 201 with the stored record.
 * DELETE `?id=`   soft deletes the draft; its releases and installed copies stay.
 *
 * The document is validated by core on the way in (`TemplateStoreError` invalid → 400).
 */
import { z } from 'zod'
import {
  deleteTemplateDraft,
  getTemplateDraft,
  listTemplateDrafts,
  saveTemplateDraft,
} from '@learning-hub/db/repos/template-builder'
import type { TemplateDocument } from '@learning-hub/core/template-doc'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { mapTemplateStoreError } from '../store-error'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

const querySchema = z.object({ id: z.string().min(1).max(120).optional() })
const deleteSchema = z.object({ id: z.string().min(1).max(120) })
const bodySchema = z.object({ doc: z.unknown() })

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const { id } = readQuery(req, querySchema)
  if (id !== undefined) {
    const draft = getTemplateDraft(id)
    if (!draft) throw new ApiError(404, 'draft not found')
    return Response.json({ draft })
  }
  return Response.json({ drafts: listTemplateDrafts() })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, bodySchema)
  try {
    const draft = saveTemplateDraft(body.doc as TemplateDocument)
    return Response.json({ ok: true, draft }, { status: 201 })
  } catch (err) {
    return mapTemplateStoreError(err)
  }
})

export const DELETE = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.delete' })
  const { id } = readQuery(req, deleteSchema)
  if (!deleteTemplateDraft(id)) throw new ApiError(404, 'draft not found')
  return Response.json({ ok: true })
})
