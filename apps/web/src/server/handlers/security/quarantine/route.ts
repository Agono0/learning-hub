/**
 * GET /api/security/quarantine?workspaceId= — the files this workspace is holding and why
 * (PRM-590 to PRM-593), with the queue health the health check reports.
 *
 * POST /api/security/quarantine — apply one scan result (clean, blocked or unscannable). A file
 * that already finished is refused, so a late result cannot flip a blocked file.
 */
import { z } from 'zod'
import { listFileScans, recordScanResult, scanQueueHealth } from '@learning-hub/db/repos/file-scans'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal, requireSeat } from '@/lib/auth'

const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })

const bodySchema = z.object({
  fileId: z.string().trim().min(1).max(200),
  state: z.enum(['clean', 'blocked', 'unscannable']),
  reason: z.string().trim().max(300).optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const { workspaceId } = readQuery(req, querySchema)
  requireSeat(principal, workspaceId)
  return Response.json({
    scans: listFileScans(workspaceId),
    health: scanQueueHealth(workspaceId),
  })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  return Response.json(recordScanResult(body))
})
