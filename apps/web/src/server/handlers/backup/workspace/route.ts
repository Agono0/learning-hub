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
  planWorkspaceRestore,
  readWorkspaceArchive,
  verifyReportText,
  verifyWorkspaceArchive,
} from '@learning-hub/core/pages/index'
import { markBackupRestored } from '@learning-hub/db/repos/backup-schedule'
import { purgedTitleMatches } from '@learning-hub/db/restore-purges'
import { storedLinkGraph } from '@learning-hub/db/repos/page-graph'
import { createStoredPage, getStoredPage, listStoredPages } from '@learning-hub/db/repos/pages'
import { readJson, withRoute } from '@/lib/api'
import { pageScope } from '../../pages/_collab'
import { requirePrincipal } from '@/lib/auth'
import { readablePageIds } from '@learning-hub/db/repos/page-access'
import { requireWorkspaceOwner } from '../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.read', 'settings.workspace'],
} as const

/** The schema number a backup records: bump when a restore would need a migration. */
export const BACKUP_SCHEMA_VERSION = 1

/**
 * The archive travels base64 in the body, so this is the archive size the schema declares, not
 * bytes on disk: 64 MiB of base64 is about 48 MiB of zip, a large but real workspace.
 */
const MAX_ARCHIVE_BASE64 = 64 * 1024 * 1024
/** Reader cap: the archive above plus the JSON wrapper around it. */
const MAX_ARCHIVE_BODY_BYTES = MAX_ARCHIVE_BASE64 + 64 * 1024

const archive = z.string().min(1).max(MAX_ARCHIVE_BASE64)
const body = z.discriminatedUnion('action', [
  z.object({ action: z.literal('verify'), archive }).strict(),
  z.object({ action: z.literal('restore'), archive, mode: z.literal('merge').optional() }).strict(),
])

export const GET = withRoute(async (req: Request) => {
  const workspaceId = pageScope(req, 'content.read')
  requireWorkspaceOwner(req, workspaceId)
  // Only the pages this caller may open go in the archive (the page resolver's answer).
  const all = listStoredPages(workspaceId)
  const readable = readablePageIds({
    workspaceId,
    pageIds: all.map((p) => p.id),
    principalId: requirePrincipal(req, { allowMember: true }).actorId,
  })
  const pages = all.filter((p) => readable.has(p.id))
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
    links: storedLinkGraph(workspaceId, undefined, readable),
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
  const workspaceId = pageScope(req, 'settings.workspace')
  const input = await readJson(req, body, { maxBytes: MAX_ARCHIVE_BODY_BYTES })
  const bytes = Uint8Array.from(Buffer.from(input.archive, 'base64'))
  if (input.action === 'restore') {
    // A restore refuses an archive it cannot verify: nothing is written on a failed check.
    const plan = planWorkspaceRestore(bytes)
    if (!plan.ok) return Response.json({ error: plan.reason, created: 0 }, { status: 409 })
    const created = plan.pages.map(
      (page) => createStoredPage({ workspaceId, title: page.title, markdown: page.markdown }).id,
    )
    // A restore restarts the 14 day reminder timer, so it counts as the newest healthy point.
    markBackupRestored(workspaceId, Date.now())
    // A purge is final, but this restore writes every page under a new id, so it cannot know that a
    // page it just created is one this workspace purged (#6092). It names the titles that match
    // instead: reported, never enforced, because a title is not identity and refusing on one would
    // block a restore over a page the person never purged.
    const purgedTitles = purgedTitleMatches(
      workspaceId,
      plan.pages.map((page) => page.title),
    )
    return Response.json({
      created: created.length,
      titles: plan.pages.map((page) => page.title),
      purgedTitles,
      mode: input.mode ?? 'merge',
    })
  }
  const report = verifyWorkspaceArchive(bytes)
  const read = readWorkspaceArchive(bytes)
  return Response.json({
    report,
    text: verifyReportText(report),
    pages: read.manifest?.pages ?? 0,
    createdAt: read.manifest?.createdAt ?? null,
  })
})
