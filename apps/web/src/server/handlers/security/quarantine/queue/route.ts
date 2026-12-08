/**
 * POST /api/security/quarantine/queue — put a file in quarantine (PRM-590 rules 1 and 3). Every
 * upload calls this in the same transaction that writes the file row; until uploads exist, the
 * screen can queue one by id so the state and the serve rule can be exercised.
 */
import { z } from 'zod'
import { getFileScanWorkspace, queueFileScan } from '@learning-hub/db/repos/file-scans'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { assertClaim, requireKeyHolds, requirePrincipal, requireSeat } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'security.staff',
} as const

const bodySchema = z.object({
  fileId: z.string().trim().min(1).max(200),
  workspaceId: z.string().trim().min(1).max(200),
  actorId: z.string().trim().max(200).optional(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'security.staff')
  const body = await readJson(req, bodySchema)
  // Optional claim: the schema lets `actorId` be absent, and the route acts as the verified
  // principal when it is, so an absent claim is not a mismatch here.
  assertClaim(principal, body.actorId)
  // A file that is already queued keeps the workspace it was queued in. The row is addressed by file
  // id, so without this the body decided where a held file belonged, and a second call could name a
  // different workspace than the one holding it. A row queued without a workspace has no seat to
  // check, so it is refused rather than written over blind.
  const existing = getFileScanWorkspace(body.fileId)
  if (existing && (existing.workspaceId === null || existing.workspaceId !== body.workspaceId)) {
    throw new ApiError(403, 'Not allowed', undefined, 'wrong_workspace')
  }
  // The workspace this row is about comes from the request, so it is checked like any other named
  // workspace: a caller may queue into a workspace it is seated in. Until this was here the id in
  // the body was the only thing that decided where the row landed, and the write was the caller's
  // reach rather than its seat's.
  requirePrincipal(req, { workspaceId: body.workspaceId })
  requireSeat(principal, body.workspaceId)
  // The scan row records who queued it, and the body's claim is optional, so the principal is the
  // only value that is always there: passing the body through wrote `actor: null` for every client
  // that does not send the field. The claim above still refuses a body that names someone else.
  return Response.json(
    queueFileScan({
      fileId: body.fileId,
      workspaceId: body.workspaceId,
      actorId: principal.actorId,
    }),
    { status: 201 },
  )
})
