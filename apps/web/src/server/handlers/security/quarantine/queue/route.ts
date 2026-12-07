/**
 * POST /api/security/quarantine/queue — put a file in quarantine (PRM-590 rules 1 and 3). Every
 * upload calls this in the same transaction that writes the file row; until uploads exist, the
 * screen can queue one by id so the state and the serve rule can be exercised.
 */
import { z } from 'zod'
import { queueFileScan } from '@learning-hub/db/repos/file-scans'
import { readJson, withRoute } from '@/lib/api'
import { assertClaim, requireKeyHolds, requirePrincipal } from '@/lib/auth'

const bodySchema = z.object({
  fileId: z.string().trim().min(1).max(200),
  workspaceId: z.string().trim().min(1).max(200),
  actorId: z.string().trim().max(200).optional(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'security.staff')
  const body = await readJson(req, bodySchema)
  assertClaim(principal, body.actorId)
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
