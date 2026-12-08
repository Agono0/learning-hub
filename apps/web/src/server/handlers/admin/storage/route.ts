/**
 * GET /api/admin/storage?workspaceId= — what this workspace holds, by kind (SBD-001, SBD-002).
 *
 * The numbers are measured here, from the rows and the files that own them: page text from the
 * stored pages, backups from the restore points on disk. Nothing is estimated and nothing is
 * stored; the breakdown's own rule checks the parts against the total and says whether they agree.
 *
 * The kinds this build does not meter are named in the response rather than shown as zero, because
 * a zero reads as "nothing there" and the honest answer is "not counted here".
 */
import { z } from 'zod'
import { getStoredPage, listStoredPages } from '@learning-hub/db/repos/pages'
import {
  STORAGE_MEMBER_DATA_NOTE,
  largestItems,
  storageBreakdown,
  type KindTotal,
  type StoredItem,
} from '@learning-hub/core/admin/storage-breakdown'
import { readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { appDataDir, nodeFs, nodePath } from '../../../backup-shared'
import { pageAction, requireWorkspaceOwner } from '../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'members.read',
} as const

const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })

const DAY_MS = 24 * 60 * 60 * 1000

async function restorePointBytes(workspaceId: string): Promise<number> {
  const { readdir, stat } = await nodeFs()
  const path = await nodePath()
  const dir = path.join(await appDataDir(), 'workspace-restore-points', workspaceId)
  let names: string[]
  try {
    names = await readdir(dir)
  } catch {
    return 0
  }
  let total = 0
  for (const name of names) {
    if (!name.endsWith('.zip')) continue
    total += (await stat(path.join(dir, name))).size
  }
  return total
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'members.read', allowMember: true })
  const { workspaceId } = readQuery(req, querySchema)
  requireWorkspaceOwner(req, workspaceId)

  const now = Date.now()
  // A workspace with no page-workspace row (a tenant created by `create-tenant` holds none until it
  // has pages) makes the page read throw a PageError. `pageAction` answers it as the 404 it is, from
  // the one status table (#7941); before that table existed this was a 500 for the owner too.
  const pages = await pageAction(() => listStoredPages(workspaceId))
  const items: StoredItem[] = pages.map((page) => ({
    id: page.id,
    kind: 'pages',
    bytes:
      Buffer.byteLength(page.title, 'utf8') +
      // A page row whose stored document cannot be resolved counts its title only, rather than
      // throwing a TypeError on `.markdown` that `withRoute` would turn into a 500. This is the one
      // crash path in the handler that a read can see (#4978); whether it is the 500 that issue
      // records needs the thrown error from a run.
      Buffer.byteLength(getStoredPage(page.id, workspaceId)?.markdown ?? '', 'utf8'),
    owningArea: `page: ${page.title}`,
    ageDays: Math.max(0, Math.floor((now - page.createdAt) / DAY_MS)),
    vault: false,
  }))
  const pageBytes = items.reduce((sum, item) => sum + item.bytes, 0)
  const backupBytes = await restorePointBytes(workspaceId)

  const totals: KindTotal[] = [
    { kind: 'pages', bytes: pageBytes },
    {
      kind: 'backups',
      bytes: backupBytes,
      retentionNote: 'Restore points are kept until the workspace is deleted.',
    },
  ]
  const meteredTotalBytes = pageBytes + backupBytes
  const breakdown = storageBreakdown({
    totals,
    meteredTotalBytes,
    computedAt: new Date(now).toISOString(),
  })
  const largest = largestItems(items)

  return Response.json({
    workspaceId,
    ...breakdown,
    largest,
    memberDataNote: STORAGE_MEMBER_DATA_NOTE,
    notMetered: [
      {
        kind: 'images',
        reason: 'Image bytes live in the media store, which this read does not open.',
      },
      {
        kind: 'audio',
        reason: 'Audio bytes live in the media store, which this read does not open.',
      },
      {
        kind: 'files',
        reason: 'Attached files live in the media store, which this read does not open.',
      },
      {
        kind: 'export_archives',
        reason: 'Export archives are metered by the export lane, not by this read.',
      },
    ],
  })
})
