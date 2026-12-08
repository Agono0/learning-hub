/**
 * POST /api/admin/members/import — the CSV dry run (CSV-001, spec 15.35).
 *
 * Classifies every row: would invite, already a member, already invited, invalid address,
 * unknown role, with the counts and the seat note. It creates nothing and is idempotent,
 * so the screen can show the same answer as often as the admin edits the file.
 */
import { z } from 'zod'
import {
  IMPORT_DEFAULT_ROLE,
  IMPORT_FILE_EXAMPLE,
  dryRunImport,
} from '@learning-hub/core/admin/member-import'
import { memberIdForActor } from '@learning-hub/db/repos/workspace-admin'
import { csvDataRows, importInputs } from '@/server/admin-console'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { assertHostedWorkAllowed } from '@/server/workspace-rules'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['members.invite', 'members.read'],
} as const

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  csv: z.string().min(1).max(200_000),
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  // The classification names existing members and pending invites, and reading the invite
  // list needs members.invite, so both are required before a row is judged.
  const principal = requirePrincipal(req, {
    capability: 'members.read',
    workspaceId: body.workspaceId,
  })
  requirePrincipal(req, { capability: 'members.invite', workspaceId: body.workspaceId })
  // An import seats people: new hosted work (SUS-001 rule 2).
  assertHostedWorkAllowed(body.workspaceId)
  // The repositories act as the member row, so an actor with no live seat has nothing to act as.
  const memberId = memberIdForActor(body.workspaceId, principal.actorId)
  if (!memberId)
    return Response.json(
      { error: 'You hold no seat in this workspace, so there is nobody to import as.' },
      { status: 403 },
    )

  const now = new Date().toISOString()
  const dryRun = dryRunImport({
    rows: csvDataRows(body.csv),
    ...importInputs({ workspaceId: body.workspaceId, actorId: memberId, now }),
  })
  return Response.json({
    ...dryRun,
    example: IMPORT_FILE_EXAMPLE,
    defaultRole: IMPORT_DEFAULT_ROLE,
  })
})
