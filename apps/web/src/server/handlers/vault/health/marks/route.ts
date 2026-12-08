/**
 * GET /api/vault/health/marks?workspaceId= — the shared-secret groups the person accepted, so the
 * device-side check stops listing them (ENC-1229 rule 5).
 *
 * POST /api/vault/health/marks — accept one group, or take the acceptance back with
 * `{ forget: true }`. Nothing here receives a secret: the body is a group key and item ids.
 * Both verbs resolve the caller first: the workspace comes from the request, so a caller with no
 * session could otherwise read or write another workspace's marks.
 *
 * Both verbs also ask the capability their effect names. `requireSeat` answers for a key's OWNER
 * (`requireWorkspaceMember`), so a key minted for any surface reached these rows in its owner's
 * name: a check that refuses something other than the credential is not a check on the credential.
 */
import { z } from 'zod'
import {
  acceptHealthGroup,
  forgetHealthGroup,
  listHealthMarks,
} from '@learning-hub/db/repos/vault-health'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal, requireSeat } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['vault.read', 'vault.write'],
} as const

const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  groupKey: z.string().trim().min(1).max(2000),
  itemIds: z.array(z.string().trim().min(1).max(200)).max(200).default([]),
  forget: z.boolean().optional(),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const { workspaceId } = readQuery(req, querySchema)
  requireSeat(principal, workspaceId)
  // No scope grants `vault.read` (`SCOPE_CAPABILITIES`), so a key is refused here however it was
  // minted; a session is untouched.
  requireKeyHolds(principal, 'vault.read')
  return Response.json({ marks: listHealthMarks(workspaceId) })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  requireSeat(principal, body.workspaceId)
  // No scope grants `vault.write` either, and this verb changes what the workspace's device-side
  // check skips, so a key is refused however it was minted.
  requireKeyHolds(principal, 'vault.write')
  if (body.forget) {
    return Response.json(
      forgetHealthGroup({ workspaceId: body.workspaceId, groupKey: body.groupKey }),
    )
  }
  return Response.json(
    acceptHealthGroup({
      workspaceId: body.workspaceId,
      groupKey: body.groupKey,
      itemIds: body.itemIds,
    }),
  )
})
