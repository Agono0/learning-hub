/**
 * POST /api/admin/members/import/commit — the real import (CSV-002, spec 15.35).
 *
 * Runs the same dry run first and sends only the rows it classified as would-invite, one
 * invitation each, independently: a refused row is reported with its reason and does not
 * stop the rows after it. Rows the dry run refused are never sent.
 */
import { z } from 'zod'
import { dryRunImport, runImport } from '@learning-hub/core/admin/member-import'
import { memberIdForActor } from '@learning-hub/db'
import { csvDataRows, importInputs, seatLimit, sendImportInvite } from '@/server/admin-console'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

const bodySchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  csv: z.string().min(1).max(200_000),
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req)
  const body = await readJson(req, bodySchema)
  const principal = requirePrincipal(req, {
    capability: 'members.read',
    workspaceId: body.workspaceId,
  })
  // Sending an invitation is members.invite; the dry run's classification needs it too.
  requirePrincipal(req, { capability: 'members.invite', workspaceId: body.workspaceId })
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
  const result = runImport({
    dryRun,
    send: sendImportInvite({
      workspaceId: body.workspaceId,
      actorId: memberId,
      seatLimit: seatLimit(body.workspaceId, now),
    }),
  })
  return Response.json({ ...result, counts: dryRun.counts, seatNote: dryRun.seatNote })
})
