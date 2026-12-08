/**
 * GET /api/admin/storage?workspaceId= — what this workspace holds, by kind (SBD-001, SBD-002).
 *
 * The numbers are measured here, from the rows and the files that own them: page text from the
 * stored pages, backups from the restore points on disk. Nothing is estimated and nothing is
 * stored; the breakdown's own rule checks the parts against the total and says whether they agree.
 *
 * The kinds this build does not meter are named in the response rather than shown as zero, because
 * a zero reads as "nothing there" and the honest answer is "not counted here". The same rule covers
 * a restore-point directory that exists and cannot be read: the read refuses rather than reporting
 * zero bytes for it (#7983).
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
import { ApiError, readQuery, withRoute } from '@/lib/api'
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

/**
 * The code a filesystem error carries, or undefined when the thrown thing is not one (#7983).
 * `nodeFs()` hands back the module's own functions, so the error is whatever Node threw.
 */
function fsErrorCode(err: unknown): string | undefined {
  if (typeof err !== 'object' || err === null || !('code' in err)) return undefined
  const code = (err as { code?: unknown }).code
  return typeof code === 'string' ? code : undefined
}

/**
 * The bytes of this workspace's restore points, measured from the files that hold them.
 *
 * A missing directory is a workspace with no restore points yet, and `0` is the truth there. Any
 * other read failure - `EACCES`, `EIO` - means the directory is there and could not be read, and
 * answering `0` would put a number nobody measured on the panel, where zero bytes is a value a
 * workspace really can have. That case refuses instead (#7983). A file that disappears between
 * `readdir` and `stat` is skipped rather than taking the whole panel with it, because the count is
 * of what is there now.
 */
async function restorePointBytes(workspaceId: string): Promise<number> {
  const { readdir, stat } = await nodeFs()
  const path = await nodePath()
  const dir = path.join(await appDataDir(), 'workspace-restore-points', workspaceId)
  let names: string[]
  try {
    names = await readdir(dir)
  } catch (err) {
    if (fsErrorCode(err) === 'ENOENT') return 0
    throw new ApiError(
      500,
      'The restore points for this workspace could not be read, so their size is unknown.',
      { cause: fsErrorCode(err) },
      'restore_points_unreadable',
    )
  }
  let total = 0
  for (const name of names) {
    if (!name.endsWith('.zip')) continue
    try {
      total += (await stat(path.join(dir, name))).size
    } catch (err) {
      if (fsErrorCode(err) === 'ENOENT') continue
      throw new ApiError(
        500,
        'A restore point for this workspace could not be read, so the total is unknown.',
        { cause: fsErrorCode(err) },
        'restore_points_unreadable',
      )
    }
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
