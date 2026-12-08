/**
 * POST /api/admin/members/import/commit — the real import (CSV-002, spec 15.35).
 *
 * Runs the same dry run first and sends only the rows it classified as would-invite, one
 * invitation each, independently: a refused row is reported with its reason and does not
 * stop the rows after it. Rows the dry run refused are never sent.
 */
import { z } from 'zod'
import { dryRunImport, runImport } from '@learning-hub/core/admin/member-import'
import { memberIdForActor } from '@learning-hub/db/repos/workspace-admin'
import { csvDataRows, importInputs, seatLimit, sendImportInvite } from '@/server/admin-console'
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
  const principal = requirePrincipal(req, {
    capability: 'members.read',
    workspaceId: body.workspaceId,
  })
  // Sending an invitation is members.invite; the dry run's classification needs it too.
  requirePrincipal(req, { capability: 'members.invite', workspaceId: body.workspaceId })
  // Committing an import seats people: new hosted work (SUS-001 rule 2).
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
  // The invitation link is the only way an admin can hand this invitation over, because this
  // surface sends no email, so each created row keeps its own link.
  //
  // The token in that link is a bearer secret: it is returned once in this response, held in the
  // page's memory for the session and never persisted, never written to the URL bar, and never
  // logged (the route logger records path, method, duration and status, not bodies).
  const links = new Map<string, string>()
  const send = sendImportInvite({
    workspaceId: body.workspaceId,
    actorId: memberId,
    seatLimit: seatLimit(body.workspaceId, now),
  })
  const result = runImport({
    dryRun,
    send: (address, role) => {
      const outcome = send(address, role)
      if (outcome.ok && outcome.link) links.set(address, outcome.link)
      return { ok: outcome.ok, invitationId: outcome.invitationId, reason: outcome.reason }
    },
  })
  return Response.json({
    ...result,
    sent: result.sent.map((row) => ({ ...row, link: links.get(row.address) ?? null })),
    counts: dryRun.counts,
    seatNote: dryRun.seatNote,
  })
})
