/**
 * /api/operator/grants (spec 15.18, BGL-001 and BGL-002).
 *
 * GET  the break-glass grants opened on one workspace, newest first, with their read summaries.
 *      A grant is reconstructed from the operator action records that opened it: the log is
 *      append-only and outside the grant, so the records are the storage and nothing here can be
 *      edited after the fact.
 * POST open one. The rules live in `core/operator/grants`: one workspace, one operator, one reason
 *      from the closed list, an expiry in hours with a maximum, a second person who is never the
 *      requester, and a refusal recorded the same way an opening is. Every attempt, opened or
 *      refused, lands in the operator action log.
 *
 * No grant reads or writes a secret or any content: `readThroughGrant` refuses the 'secret' kind
 * whatever the reason, and this route exposes no read endpoint at all yet. Owner-only, the same
 * gate the other platform-level operator routes use.
 */
import { z } from 'zod'
import {
  GRANT_MAX_HOURS,
  GRANT_REASONS,
  grantSummary,
  openGrant,
  type Grant,
} from '@learning-hub/core/operator/grants'
import { listOperatorActions, recordOperatorAction } from '@learning-hub/db/repos/operator-actions'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal, requireSeat } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

const noStore = { 'cache-control': 'no-store' }

const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })

const openSchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  reason: z.string().trim().min(1).max(80),
  hours: z.number().int().positive().max(GRANT_MAX_HOURS),
  /** The second person. BGL-002 rule 1: never the requester; the core rule refuses it too. */
  approverId: z.string().trim().min(1).max(200),
})

const OPENED = 'operator.grant.opened'
const REFUSED = 'operator.grant.refused'

/** The grants on one workspace, rebuilt from the records that opened them. */
function grantsFromRecords(workspaceId: string): Grant[] {
  return listOperatorActions({ target: workspaceId, limit: 200 })
    .filter((row) => row.action === OPENED && row.allowed)
    .map((row) => ({
      id: String(row.params.grantId ?? row.id),
      workspaceId,
      operatorId: row.actor,
      reason: row.reason as Grant['reason'],
      openedAt: new Date(row.at).toISOString(),
      expiresAt: String(row.params.expiresAt ?? new Date(row.at).toISOString()),
      readOnly: true as const,
      approverId: String(row.params.approverId ?? ''),
    }))
}

/** The recorded reads per grant, rebuilt from the log: kind and count, never content. */
function readsByGrant(workspaceId: string): Map<string, { kind: string; count: number }[]> {
  const byGrant = new Map<string, { kind: string; count: number }[]>()
  for (const row of listOperatorActions({ target: workspaceId, limit: 200 })) {
    if (row.action !== 'operator.grant.read' || !row.allowed) continue
    const grantId = String(row.params.grantId ?? '')
    if (!grantId) continue
    const reads = byGrant.get(grantId) ?? []
    reads.push({ kind: String(row.params.kind ?? ''), count: Number(row.params.count ?? 0) })
    byGrant.set(grantId, reads)
  }
  return byGrant
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.read')
  const { workspaceId } = readQuery(req, querySchema)
  requireSeat(principal, workspaceId)
  const grants = grantsFromRecords(workspaceId)
  const reads = readsByGrant(workspaceId)
  return Response.json(
    {
      grants: grants.map((grant) => ({
        ...grant,
        /** BGL-002 rule 5: opened and never used is itself a fact, and so is every read. */
        summary: grantSummary(grant, reads.get(grant.id) ?? []),
      })),
      reasons: GRANT_REASONS,
      maxHours: GRANT_MAX_HOURS,
    },
    { headers: noStore },
  )
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
  const body = await readJson(req, openSchema)
  requireSeat(principal, body.workspaceId)
  const nowMs = Date.now()
  const grantId = crypto.randomUUID()
  const result = openGrant({
    id: grantId,
    workspaceId: body.workspaceId,
    operatorId: principal.actorId,
    operatorUnderInvestigation: false,
    reason: body.reason,
    hours: body.hours,
    openedAt: new Date(nowMs).toISOString(),
    approverId: body.approverId,
  })
  if (!result.ok) {
    recordOperatorAction(
      {
        id: crypto.randomUUID(),
        actor: principal.actorId,
        target: body.workspaceId,
        action: REFUSED,
        reason: result.reason,
        allowed: false,
        params: { grantId, requestedReason: body.reason, hours: body.hours },
      },
      { now: nowMs },
    )
    throw new ApiError(409, result.reason, undefined, 'grant_refused')
  }
  recordOperatorAction(
    {
      id: crypto.randomUUID(),
      actor: principal.actorId,
      target: body.workspaceId,
      action: OPENED,
      reason: result.grant.reason,
      allowed: true,
      params: {
        grantId,
        reason: result.grant.reason,
        hours: body.hours,
        expiresAt: result.grant.expiresAt,
        approverId: result.grant.approverId,
      },
    },
    { now: nowMs },
  )
  return Response.json({ grant: result.grant }, { status: 201, headers: noStore })
})
