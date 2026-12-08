/**
 * /api/templates/installs: the installed copies of released templates (spec 49, VTB-450).
 *
 * GET                  lists every installed copy.
 * POST `{ id, install, recipient? }`  saves (upserts) one installed copy and answers 201.
 *                      A brand-new copy id sent with `recipient` (`{ level, licence }`, the licence
 *                      line as it was shown) must pass the install rules: 403 for a view-only
 *                      recipient, 409 when the template is already installed on this device
 *                      (the body names the existing copy), 400 for a malformed choice. Updates to
 *                      an existing copy id, and device copies synced without a recipient, skip
 *                      these checks (VTB-435, VTB-440). A POST whose id already belongs to a
 *                      different template answers 409 `id-taken` and leaves that copy untouched
 *                      (#8319); the same id with the same template is the update path and is not
 *                      refused. A new copy whose release needs a newer
 *                      app answers 422 `update-the-app` (VTB-420). `contentMapping` is cut to the
 *                      references the release declares.
 * DELETE `?id=`        removes the copy and its update history, 404 when it is gone.
 */
import { z } from 'zod'
import {
  listTemplateInstalls,
  removeTemplateInstall,
  saveTemplateInstall,
} from '@learning-hub/db/repos/template-builder'
import {
  TEMPLATE_APP_VERSION,
  checkInstallable,
  computeNeeds,
  currentAppOffer,
  planInstall,
  pruneMapping,
  type InstalledTemplate,
} from '@learning-hub/core/template-package'
import { parseTemplateDocument } from '@learning-hub/core/template-doc'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.delete', 'content.edit', 'content.read'],
} as const

const deleteSchema = z.object({ id: z.string().min(1).max(120) })
const bodySchema = z.object({
  id: z.string().min(1).max(120),
  install: z.unknown(),
  recipient: z.unknown().optional(),
})

const REFUSAL_STATUS: Record<string, number> = {
  'view-only': 403,
  duplicate: 409,
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  return Response.json({ installs: listTemplateInstalls() })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, bodySchema)
  const install = body.install as InstalledTemplate
  const existing = listTemplateInstalls()
  const isNewCopy = !existing.some((r) => r.id === body.id)

  // A copy id that already exists is the update path the studio relies on, and it stays one only for
  // the same template: a POST reusing an id that belongs to another template rewrote that row's
  // template_id, version and install_json (#8319). Refuse it and name the template that owns the id,
  // so the caller can choose another id instead of clobbering a copy it never meant to touch.
  const stored = existing.find((r) => r.id === body.id)
  if (stored && stored.install.templateId !== install.templateId) {
    throw new ApiError(
      409,
      'copy id already used by another template',
      { existingTemplateId: stored.install.templateId },
      'id-taken',
    )
  }

  let toSave: InstalledTemplate = install
  // A new copy sent with a recipient choice goes through the install rules. A new copy without one
  // is a device copy being synced (saveServerInstall in TemplateStudio), kept as before.
  if (isNewCopy && body.recipient !== undefined) {
    const plan = planInstall({
      copyId: body.id,
      templateId: install.templateId,
      recipient: body.recipient,
      existing: existing.map((r) => ({ id: r.id, templateId: r.install.templateId })),
    })
    if (!plan.ok) {
      const status = REFUSAL_STATUS[plan.code] ?? 400
      throw new ApiError(
        status,
        'install refused',
        plan.existingId ? { existingId: plan.existingId } : undefined,
        plan.code,
      )
    }
    toSave = { ...install, recipient: { level: plan.level, licence: plan.licence } }
  }

  // VTB-420: a copy the app cannot draw is refused with the update-the-app state, and a content
  // mapping only keeps references the release names, so a stored copy cannot reach a deck the
  // template never declared.
  const parsedDoc = parseTemplateDocument(toSave?.doc)
  if (parsedDoc.ok) {
    const { needs } = computeNeeds(parsedDoc.doc)
    if (isNewCopy) {
      const fit = checkInstallable(needs, currentAppOffer(TEMPLATE_APP_VERSION))
      if (!fit.ok)
        throw new ApiError(
          422,
          'this template needs a newer app',
          { missing: fit.missing },
          fit.state,
        )
    }
    if (toSave.contentMapping)
      toSave = { ...toSave, contentMapping: pruneMapping(needs, toSave.contentMapping) }
  }

  const record = saveTemplateInstall(body.id, toSave)
  return Response.json({ ok: true, install: record }, { status: isNewCopy ? 201 : 200 })
})

export const DELETE = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.delete' })
  const { id } = readQuery(req, deleteSchema)
  if (!removeTemplateInstall(id)) throw new ApiError(404, 'installed copy not found')
  return Response.json({ ok: true })
})
