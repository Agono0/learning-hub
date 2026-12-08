/**
 * POST /api/vault/import?workspaceId=... : preview or write a vault `.zip`.
 *
 * Without `fingerprint` the archive is read and planned, nothing is written, and the
 * response is the preview (counts, tree, link report, issues, and the fingerprint to
 * confirm with). With a `fingerprint` that matches a fresh plan of the same archive and
 * options, the plan is written in one transaction and the import run id is returned
 * for Undo. A fingerprint mismatch (archive, options or the workspace's pages changed
 * since the preview) is refused with 409 so a stale preview never writes.
 */
import { z } from 'zod'
import { listStoredPages } from '@learning-hub/db/repos/pages'
import {
  blockedPageIds,
  importStoredVault,
  livePageIds,
  purgedPageIds,
} from '@learning-hub/db/repos/vault'
import {
  VaultReadError,
  planVaultImport,
  summarizePlan,
  unresolvedLinks,
} from '@learning-hub/core/vault/index'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { decodeBase64 } from '../../notes/import/base64'
import { pageAction, pageScope } from '../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

/** 32 MiB of JSON: a zipped vault as base64, matching the notes import limit. */
const MAX_VAULT_BODY_BYTES = 32 * 1024 * 1024

const schema = z
  .object({
    archiveBase64: z.string().min(1).max(30_000_000),
    onExisting: z.enum(['skip', 'overwrite', 'copy']).default('skip'),
    parentId: z
      .string()
      .regex(/^[0-9A-HJKMNP-TV-Z]{26}$/)
      .nullable()
      .default(null),
    fingerprint: z
      .string()
      .regex(/^[0-9a-f]{16}$/)
      .optional(),
  })
  .strict()

/** Trim the plan to what the preview shows; page bodies and file bytes stay on the server. */
function previewOf(plan: ReturnType<typeof planVaultImport>, purged: ReadonlySet<string>) {
  return {
    // A page the person purged stays purged (#6092). The preview names what the write will leave out
    // rather than counting pages the commit will not create.
    purged: plan.pages
      .filter((p) => purged.has(p.id))
      .map((p) => ({ id: p.id, path: p.path, title: p.title })),
    fingerprint: plan.fingerprint,
    summary: summarizePlan(plan),
    links: plan.links,
    unresolved: unresolvedLinks(plan).slice(0, 100),
    totalBytes: plan.totalBytes,
    pages: plan.pages.slice(0, 500).map((p) => ({
      id: p.id,
      path: p.path,
      title: p.title,
      parentId: p.parentId,
      action: p.action,
      placeholder: p.placeholder,
    })),
    files: plan.files.slice(0, 200).map((f) => ({
      name: f.name,
      path: f.path,
      bytes: f.bytes.length,
      referenced: f.referenced,
    })),
    canvases: plan.canvases.map((c) => ({
      path: c.path,
      title: c.title,
      cards: c.doc.nodes.length,
    })),
    issues: plan.issues.slice(0, 200),
    skipped: plan.skipped.slice(0, 100),
  }
}

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, schema, { maxBytes: MAX_VAULT_BODY_BYTES })
  const workspaceId = pageScope(req, 'content.edit')
  const bytes = decodeBase64(body.archiveBase64)
  if (!bytes) throw new ApiError(400, 'The archive is not valid base64')
  return pageAction(() => {
    // The parent must be a live page of this workspace.
    if (body.parentId && !listStoredPages(workspaceId).some((p) => p.id === body.parentId))
      throw new ApiError(404, 'Parent page not found')
    let plan: ReturnType<typeof planVaultImport>
    try {
      plan = planVaultImport(bytes, {
        onExisting: body.onExisting,
        parentId: body.parentId,
        existingPageIds: livePageIds(workspaceId),
        blockedPageIds: blockedPageIds(workspaceId),
      })
    } catch (e) {
      if (e instanceof VaultReadError) throw new ApiError(400, e.message)
      throw e
    }
    if (body.fingerprint === undefined)
      return Response.json({
        committed: false,
        preview: previewOf(plan, purgedPageIds(workspaceId)),
      })
    if (body.fingerprint !== plan.fingerprint)
      throw new ApiError(
        409,
        'The archive or the workspace changed. Preview again before importing.',
        {
          code: 'stale_import',
        },
      )
    const result = importStoredVault(workspaceId, plan)
    return Response.json({ committed: true, result }, { status: 201 })
  })
})
