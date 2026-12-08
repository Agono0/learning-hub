/**
 * GET /api/sites/:id/assets — the site's asset list, with sizes and licences (SIT-004).
 * POST — add an asset: a multipart file, or JSON `{ imageId }` to serve a workspace image
 * through the site (rule 6 for files: the site serves it, not a private path). A refusal names
 * the file and stores nothing (rule 2); a font without its licence line is refused (rule 3).
 */
import { z } from 'zod'
import { getImage } from '@learning-hub/db/repos/images'
import { workspaceStorageBytes } from '@learning-hub/db/repos/storage-usage'
import * as sitesRepo from '@learning-hub/db/repos/sites'
import { SITE_ASSET_LIMITS, SiteError } from '@learning-hub/core/sites'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { guardHostedWrite, recordHostedStorageLevel } from '@/server/plan-guard'
import { getImageStore } from '@/server/storage'
import { assertSiteWorkspace, guardSiteError, notFound, siteIdParam } from '../../guard'
import { emitSiteEvent } from '../../events'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

const jsonSchema = z.object({
  imageId: z.number().int().positive(),
  licence: z.string().max(SITE_ASSET_LIMITS.licenceChars).optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.read')
  const id = siteIdParam(req)
  const site = sitesRepo.getSite(id)
  if (!site) return notFound()
  assertSiteWorkspace(principal, site.workspaceId)
  return Response.json({ assets: sitesRepo.listSiteAssets(id) })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
  const id = siteIdParam(req)
  const site = sitesRepo.getSite(id)
  if (!site) return notFound()
  assertSiteWorkspace(principal, site.workspaceId)
  const ownHost = new URL(req.url).hostname
  const contentType = req.headers.get('content-type') ?? ''

  let file: { filename: string; mime: string; base64: string; licence?: string; source?: string }
  if (contentType.includes('multipart/form-data')) {
    const form = await req.formData()
    const upload = form.get('file')
    if (!(upload instanceof File)) throw new ApiError(400, 'file required (multipart)')
    const licence = form.get('licence')
    file = {
      filename: upload.name,
      mime: upload.type || 'application/octet-stream',
      base64: Buffer.from(await upload.arrayBuffer()).toString('base64'),
      ...(typeof licence === 'string' && licence.length > 0 ? { licence } : {}),
    }
  } else {
    const body = await readJson(req, jsonSchema)
    const image = getImage(body.imageId)
    if (!image) return notFound()
    const stored = await getImageStore().get(image.filename)
    if (!stored) return notFound()
    file = {
      filename: image.filename,
      mime: image.mime || stored.contentType,
      base64: Buffer.from(stored.bytes).toString('base64'),
      source: `/api/images/${image.id}`,
      ...(body.licence !== undefined ? { licence: body.licence } : {}),
    }
  }

  // Hosted storage is a plan level, and this route is the one that adds site-asset bytes
  // (ENT-003; PLN-006 counts hosted bytes). Checked before the write so a refusal stores nothing,
  // and the level is written after it so the usage screen shows the bytes that exist. Same shape
  // as the form upload path: the pending count is this file's bytes.
  const bytes = Buffer.from(file.base64, 'base64').length
  guardHostedWrite({
    workspaceId: site.workspaceId,
    limitKey: 'hosted_storage_bytes',
    usage: workspaceStorageBytes(site.workspaceId),
    pending: bytes,
    now: new Date().toISOString(),
  })

  return guardSiteError(() => {
    try {
      const asset = sitesRepo.addSiteAsset(id, file)
      recordHostedStorageLevel(site.workspaceId, Date.now())
      void emitSiteEvent(
        'site.asset.published',
        site.workspaceId,
        { siteId: id, assetId: asset.assetId, filename: asset.filename, kind: asset.kind },
        [ownHost],
      )
      return Response.json({ asset }, { status: 201 })
    } catch (error) {
      // A refusal (oversized, wrong type, font without licence) is an event too (SIT-004).
      if (error instanceof SiteError)
        void emitSiteEvent(
          'site.asset.refused',
          site.workspaceId,
          { siteId: id, filename: file.filename, reason: error.message },
          [ownHost],
        )
      throw error
    }
  })
})
