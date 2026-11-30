/**
 * A workspace backup file (spec 04 PGS-340, PGS-343).
 *
 * GET  /api/backup/workspace?workspaceId=  a zip: manifest, one Markdown file per page, structure
 *      and links, as a download
 * POST /api/backup/workspace  { action: 'verify', archive: base64 }  the verify report for an
 *      archive, so a backup can be checked before anyone relies on it
 */
import { z } from 'zod'
import {
  buildWorkspaceArchive,
  pagePath,
  readWorkspaceArchive,
  verifyReportText,
  verifyWorkspaceArchive,
} from '@learning-hub/core/pages/index'
import { getStoredPage, listStoredPages, storedLinkGraph } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { pageScope } from '../../pages/_collab'

/** The schema number a backup records: bump when a restore would need a migration. */
export const BACKUP_SCHEMA_VERSION = 1

const body = z
  .object({
    action: z.literal('verify'),
    archive: z
      .string()
      .min(1)
      .max(64 * 1024 * 1024),
  })
  .strict()

export const GET = withRoute(async (req: Request) => {
  const workspaceId = pageScope(req)
  const pages = listStoredPages(workspaceId)
  const taken = new Set<string>()
  const documents = pages.map((page) => {
    const stored = getStoredPage(page.id, workspaceId)
    return { path: pagePath(page.title, page.id, taken), markdown: stored.markdown ?? '' }
  })
  const structure = {
    workspaceId,
    pages: pages.map((page) => ({
      id: page.id,
      parentId: page.parentId,
      title: page.title,
      position: page.position,
      icon: page.icon,
    })),
    links: storedLinkGraph(workspaceId),
  }
  const { bytes, manifest } = buildWorkspaceArchive({
    appVersion: 'learning-hub',
    schemaVersion: BACKUP_SCHEMA_VERSION,
    now: Date.now(),
    scope: { kind: 'workspace', id: workspaceId },
    pages: documents,
    structure,
  })
  return new Response(bytes.slice().buffer, {
    headers: {
      'content-type': 'application/zip',
      'content-disposition': `attachment; filename="workspace-backup-${new Date().toISOString().slice(0, 10)}.zip"`,
      'x-backup-pages': String(manifest.pages),
      'cache-control': 'no-store',
    },
  })
})

export const POST = withRoute(async (req: Request) => {
  pageScope(req)
  const input = await readJson(req, body)
  const bytes = Uint8Array.from(Buffer.from(input.archive, 'base64'))
  const report = verifyWorkspaceArchive(bytes)
  const read = readWorkspaceArchive(bytes)
  return Response.json({
    report,
    text: verifyReportText(report),
    pages: read.manifest?.pages ?? 0,
    createdAt: read.manifest?.createdAt ?? null,
  })
})
