/**
 * GET /api/security/quarantine?workspaceId= — the files this workspace is holding and why
 * (PRM-590 to PRM-593), with the queue health the health check reports.
 *
 * POST /api/security/quarantine — apply one scan result (clean, blocked or unscannable). A file
 * that already finished is refused, so a late result cannot flip a blocked file.
 */
import { z } from 'zod'
import {
  getFileScanWorkspace,
  listFileScans,
  recordScanResult,
  scanQueueHealth,
} from '@learning-hub/db/repos/file-scans'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal, requireSeat } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'security.staff',
} as const

const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })

const bodySchema = z.object({
  fileId: z.string().trim().min(1).max(200),
  state: z.enum(['clean', 'blocked', 'unscannable']),
  reason: z.string().trim().max(300).optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'security.staff', allowMember: true })
  const { workspaceId } = readQuery(req, querySchema)
  requireSeat(principal, workspaceId)
  return Response.json({
    scans: listFileScans(workspaceId),
    health: scanQueueHealth(workspaceId),
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'security.staff', allowMember: true })
  const body = await readJson(req, bodySchema)
  // The row is addressed by file id, so the workspace comes from the row: a scan result is a write
  // on one workspace's state, and a key minted in another workspace must not be able to move it -
  // `clean` least of all, because that is what un-holds a file. The read beside this one is scoped
  // the same way, through the seat, and so is the write now.
  const scan = getFileScanWorkspace(body.fileId)
  if (scan) {
    // A row queued without a workspace has no seat to check, so it is refused rather than written
    // blind. A file with no row at all falls through to `recordScanResult`, which says so.
    if (scan.workspaceId === null) {
      throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
    }
    requirePrincipal(req, { workspaceId: scan.workspaceId })
    requireSeat(principal, scan.workspaceId)
  }
  return Response.json(recordScanResult(body))
})
