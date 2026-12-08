/**
 * Restore plan (spec 04 PGS-344).
 *
 * POST /api/backup/restore-plan?workspaceId=  { source }
 *   Reads a backup already on disk and plans the restore into this workspace: new ids for pages
 *   whose id already exists, links rewritten to the new ids, links to pages that are not in the
 *   backup kept as dead links. A backup from a newer schema is refused. Nothing is written.
 */
import { z } from 'zod'
import { listStoredPages } from '@learning-hub/db/repos/pages'
import {
  checkBackupSchema,
  planRestore,
  type BackupManifest,
} from '@learning-hub/core/pages/backup-plan'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { pageScope } from '../../pages/_collab'
import {
  SCHEMA_VERSION,
  nodeFs,
  nodePath as loadPath,
  type BackupIndexPage,
} from '../../../backup-shared'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'settings.workspace',
} as const

const bodySchema = z.object({ source: z.string() }).strict()

export const POST = withRoute(async (req: Request) => {
  // The source is a path on the server and the plan reads it, so this both probes the filesystem
  // and discloses the contents of whatever backup it is pointed at.
  const workspaceId = pageScope(req, 'settings.workspace')
  const { source } = await readJson(req, bodySchema)
  const { readFile } = await nodeFs()
  const nodePath = await loadPath()
  const dir = nodePath.resolve(source)
  const read = (name: string) =>
    readFile(nodePath.join(/*turbopackIgnore: true*/ dir, name), 'utf8')
  let manifest: BackupManifest
  try {
    manifest = JSON.parse(await read('manifest.json')) as BackupManifest
  } catch {
    throw new ApiError(404, 'No manifest in that folder', {
      messageId: 'backup.restore.no-manifest',
    })
  }
  const check = checkBackupSchema(manifest.schemaVersion, SCHEMA_VERSION)
  if (check.kind === 'refuse-newer') {
    throw new ApiError(409, 'The backup is newer than this app', {
      messageId: 'backup.restore.refuse-newer',
    })
  }
  let index: { pages: BackupIndexPage[] }
  try {
    index = JSON.parse(await read('index.json')) as {
      pages: BackupIndexPage[]
    }
  } catch {
    throw new ApiError(404, 'No page index in that folder', {
      messageId: 'backup.restore.no-index',
    })
  }
  const existing = new Set(listStoredPages(workspaceId, true).map((p) => p.id))
  const plan = planRestore(
    index.pages.map((p) => ({ id: p.id, parentId: p.parentId, links: p.links })),
    existing,
    (old) => `${old}-restored`,
  )
  return Response.json({
    schema: check,
    pages: plan.pages.length,
    renamed: plan.idMap.size,
    deadLinks: plan.deadLinks.length,
    deadLinkList: plan.deadLinks,
    idMap: [...plan.idMap],
    manifest: {
      appVersion: manifest.appVersion,
      schemaVersion: manifest.schemaVersion,
      createdAt: manifest.createdAt,
      pages: manifest.pages,
      files: manifest.files.length,
    },
  })
})
