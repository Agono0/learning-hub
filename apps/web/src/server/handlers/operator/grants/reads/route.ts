/**
 * /api/operator/grants/reads (spec 15.18, BGL-002 rules 3 and 6).
 *
 * POST record one read through an open break-glass grant. The rule lives in
 * `core/operator/grants.readThroughGrant`: the grant must be inside its window, it never reaches
 * another workspace, and the 'secret' kind is refused whatever the reason. A read is recorded as
 * kind and count, never as content; a refused read is recorded as an attempt. Both land in the
 * operator action log, which is append-only and outside the grant.
 */
import { z } from 'zod'
import { readThroughGrant, type Grant } from '@learning-hub/core/operator/grants'
import { listOperatorActions, recordOperatorAction } from '@learning-hub/db/repos/operator-actions'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal, requireSeat } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capability: 'content.edit',
} as const

const noStore = { 'cache-control': 'no-store' }

const readSchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  grantId: z.string().trim().min(1).max(200),
  kind: z.enum(['content', 'member', 'secret', 'settings']),
  count: z.number().int().positive().max(1_000_000),
})

/** Rebuild one grant from the record that opened it, or null when it was never opened. */
function findGrant(workspaceId: string, grantId: string): Grant | null {
  const row = listOperatorActions({ target: workspaceId, limit: 200 }).find(
    (entry) =>
      entry.action === 'operator.grant.opened' &&
      entry.allowed &&
      String(entry.params.grantId ?? entry.id) === grantId,
  )
  if (!row) return null
  return {
    id: String(row.params.grantId ?? row.id),
    workspaceId,
    operatorId: row.actor,
    reason: row.reason as Grant['reason'],
    openedAt: new Date(row.at).toISOString(),
    expiresAt: String(row.params.expiresAt ?? new Date(row.at).toISOString()),
    readOnly: true,
    approverId: String(row.params.approverId ?? ''),
  }
}

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
  const body = await readJson(req, readSchema)
  requireSeat(principal, body.workspaceId)
  const nowMs = Date.now()
  const grant = findGrant(body.workspaceId, body.grantId)
  if (!grant) throw new ApiError(404, 'No open grant with that id.', undefined, 'grant_not_found')
  const read = readThroughGrant({
    grant,
    at: new Date(nowMs).toISOString(),
    targetWorkspaceId: body.workspaceId,
    kind: body.kind,
    count: body.count,
  })
  recordOperatorAction(
    {
      id: crypto.randomUUID(),
      actor: principal.actorId,
      target: body.workspaceId,
      action: read.ok ? 'operator.grant.read' : 'operator.grant.attempt',
      reason: read.ok ? `${body.kind} read through grant ${body.grantId}` : read.reason,
      allowed: read.ok,
      params: { grantId: body.grantId, kind: body.kind, count: body.count },
    },
    { now: nowMs },
  )
  if (!read.ok) {
    throw new ApiError(409, read.reason, undefined, 'grant_read_refused')
  }
  return Response.json(
    { read: { kind: read.kind, count: read.count }, log: read.log },
    { headers: noStore },
  )
})
