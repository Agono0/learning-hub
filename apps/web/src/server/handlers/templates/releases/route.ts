/**
 * /api/templates/releases: the immutable saved copies of a template (spec 49, VTB-400).
 *
 * GET  `?templateId=`          lists the template's releases, newest first. A row whose stored
 *                              document no longer matches its hash is skipped.
 * PUT  `{ templateId, version, at? }` records when the creator confirmed rights on a release
 *                              (VTB-430). Set once; answers 404 when the release is not saved.
 * POST `{ doc, version }`      adds a release and answers 201. A version must look like 1.2.3,
 *                              an existing version is a 409, an invalid document is a 400.
 */
import { z } from 'zod'
import {
  addTemplateRelease,
  confirmTemplateReleaseRights,
  listTemplateReleases,
} from '@learning-hub/db/repos/template-builder'
import type { TemplateDocument } from '@learning-hub/core/template-doc'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { mapTemplateStoreError } from '../store-error'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const querySchema = z.object({ templateId: z.string().min(1).max(120) })
const bodySchema = z.object({
  doc: z.unknown(),
  version: z.string().trim().min(1).max(40),
  createdAt: z.number().int().positive().optional(),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  const { templateId } = readQuery(req, querySchema)
  return Response.json({ releases: listTemplateReleases(templateId) })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, bodySchema)
  try {
    const release = addTemplateRelease({
      doc: body.doc as TemplateDocument,
      version: body.version,
      createdAt: body.createdAt,
    })
    return Response.json({ ok: true, release }, { status: 201 })
  } catch (err) {
    return mapTemplateStoreError(err)
  }
})

const confirmSchema = z.object({
  templateId: z.string().min(1).max(120),
  version: z.string().trim().min(1).max(40),
  at: z.number().int().positive().optional(),
})

export const PUT = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, confirmSchema)
  const result = confirmTemplateReleaseRights(body)
  if (!result.ok) return Response.json({ ok: false, code: 'release-not-found' }, { status: 404 })
  return Response.json({ ok: true, rightsConfirmedAt: result.rightsConfirmedAt })
})
