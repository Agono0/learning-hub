/**
 * Template packs (spec 04 PGS-125, PGS-876, PGS-877).
 *
 * POST   /api/templates/pack/import?workspaceId=  { packBase64, fingerprint? }
 *   Without a fingerprint the pack is validated and the response is the preview: the manifest, the
 *   template list, the problems that refuse it, the warnings, and the fingerprint to confirm with.
 *   With the matching fingerprint the templates are written in one step and the import id comes back
 *   for Undo. A fingerprint that does not match a fresh plan is refused with 409, so a preview that
 *   went stale never writes.
 * DELETE /api/templates/pack/import?workspaceId=&importId=
 *   Undo: every template the import created is removed, in one step.
 *
 * Validation runs fully before any write, so a pack with a script, an external fetch, an absolute or
 * parent path, a missing file or an unknown version writes nothing at all.
 */
import { z } from 'zod'
import {
  deletePageTemplatesWithPrefix,
  listPageTemplates,
  savePageTemplate,
} from '@learning-hub/db/repos/page-templates'
import {
  packImportRows,
  packReport,
  planPackImport,
  type PackPlan,
} from '@learning-hub/core/templates/pack'
import { templateFormVariables } from '@learning-hub/core/templates/variables'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { decodeBase64 } from '../../../notes/import/base64'
import { pageScope } from '../../../pages/_collab'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.create', 'content.delete'],
} as const

/** 70 MiB of JSON: a 50 MiB pack as base64 plus the envelope. */
const MAX_PACK_BODY_BYTES = 70 * 1024 * 1024

const body = z
  .object({
    packBase64: z.string().min(1).max(68_000_000),
    fingerprint: z
      .string()
      .regex(/^[0-9a-f]{16}$/)
      .optional(),
  })
  .strict()

const undoQuery = z
  .object({ workspaceId: z.string().optional(), importId: z.string().min(1).max(40) })
  .strict()

/** What the preview shows: names, counts and problems, never a template body. */
function previewOf(plan: PackPlan, rows: ReturnType<typeof packImportRows>) {
  return {
    fingerprint: plan.fingerprint,
    pack: plan.manifest
      ? {
          name: plan.manifest.name,
          author: plan.manifest.author ?? null,
          license: plan.manifest.license ?? null,
          formatVersion: plan.manifest.formatVersion,
          templates: plan.manifest.templates.length,
        }
      : null,
    templates: rows.map((row) => ({
      title: row.title,
      category: row.category,
      description: row.description,
      copy: row.copy,
      // The form asks for the declared variables and for any name the body uses undeclared.
      variables: templateFormVariables(row.body, row.variables).map((variable) => variable.name),
    })),
    assets: plan.assets.map((asset) => asset.entry),
    problems: plan.problems,
    warnings: plan.warnings,
    bytes: plan.bytes,
  }
}

export const POST = withRoute(async (req: Request) => {
  // An import writes the pack's templates into the workspace.
  const workspaceId = pageScope(req, 'content.create')
  const input = await readJson(req, body, { maxBytes: MAX_PACK_BODY_BYTES })
  const bytes = decodeBase64(input.packBase64)
  if (!bytes) throw new ApiError(400, 'The pack is not valid base64')
  const plan = planPackImport(bytes)
  const existing = listPageTemplates(workspaceId).map((template) => template.title)
  const rows = plan.ok ? packImportRows(plan, existing) : []

  if (input.fingerprint === undefined) {
    return Response.json({ committed: false, preview: previewOf(plan, rows) })
  }
  if (!plan.ok) {
    throw new ApiError(400, 'The pack was refused', {
      messageId: 'template.pack.refused',
      problems: plan.problems.map((problem) => problem.detail),
    })
  }
  if (input.fingerprint !== plan.fingerprint) {
    throw new ApiError(409, 'The pack or the workspace changed. Preview again before importing.', {
      code: 'stale_import',
    })
  }
  const importId = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
  const created: string[] = []
  rows.forEach((row, index) => {
    const template = savePageTemplate({
      id: `tpl-${importId}-${index}`,
      workspaceId,
      title: row.title,
      category: row.category,
      body: row.body,
      variables: row.variables,
    })
    created.push(template.id)
  })
  return Response.json(
    {
      committed: true,
      importId,
      created: created.length,
      copies: rows.filter((row) => row.copy).length,
      ids: created,
      report: packReport(rows, plan.assets.length),
      warnings: plan.warnings,
    },
    { status: 201 },
  )
})

export const DELETE = withRoute(async (req: Request) => {
  // Undo deletes every template the import created.
  const workspaceId = pageScope(req, 'content.delete')
  const query = readQuery(req, undoQuery)
  const deleted = deletePageTemplatesWithPrefix(`tpl-${query.importId}-`, workspaceId)
  if (deleted === 0) throw new ApiError(404, 'That import created no templates in this workspace')
  return Response.json({ deleted })
})
