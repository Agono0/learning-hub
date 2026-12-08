/**
 * /api/operator/actions (spec 15.13 SUP-003 to SUP-005, spec 27.18 ENC-178).
 *
 * GET   the console's rows for one workspace: one per support action, carrying the catalogue's own
 *       effect, undo and precondition result, plus the count of attempts already recorded.
 * POST  run one of them. The route decides nothing about what an action is: `core/operator/console`
 *       refuses a name that is not on `SUPPORT_ACTIONS`, refuses a parameter whose name looks like a
 *       secret, and returns the record to store. A permanent action needs a second confirmation
 *       naming its effect, so the body has to say so explicitly.
 *
 * Both methods are owner-only. The console acts on workspaces rather than from inside one, so a
 * member session is 403 (`actor_not_owner`) and no credential is 401, the same gate the other
 * platform-level routes use.
 */
import { z } from 'zod'
import {
  CONTENT_ACTIONS,
  bulkSupported,
  findAction,
  needsSecondConfirmation,
  type SupportContext,
} from '@learning-hub/core/admin/support-actions'
import { consoleRows, runConsoleAction } from '@learning-hub/core/operator/console'
import { operatorActionCounts, recordOperatorAction } from '@learning-hub/db/repos/operator-actions'
import { getWorkspaceSettings, listMembers } from '@learning-hub/db/repos/workspace-admin'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal, requireSeat } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.edit', 'content.read'],
} as const

const noStore = { 'cache-control': 'no-store' }

const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })

const runSchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  action: z.string().trim().min(1).max(80),
  reason: z.string().trim().min(1).max(500),
  params: z.record(z.string(), z.union([z.string(), z.number(), z.boolean()])).optional(),
  /** Only a permanent action needs this, and it is the operator saying they read the effect. */
  confirmPermanent: z.boolean().optional(),
})

/** One stored workspace setting, or undefined. The console reads state, never a value. */
function setting(workspaceId: string, key: string): unknown {
  return getWorkspaceSettings(workspaceId).find((row) => row.key === key)?.value
}

/**
 * The readings the catalogue's preconditions run against. Each one is a stored fact about the
 * workspace, not a secret: whether it has an owner, when its trial ends, whether a job lock is set,
 * whether its domain is verified, and how many stale archives it holds.
 */
function supportContext(workspaceId: string, nowMs: number): SupportContext {
  const members = listMembers(workspaceId)
  const trialEndsAt = setting(workspaceId, 'admin.trialEndsAt')
  const staleArchives = setting(workspaceId, 'admin.staleArchives')
  const trialEndsAtMs =
    typeof trialEndsAt === 'number'
      ? trialEndsAt
      : typeof trialEndsAt === 'string' && Number.isFinite(Date.parse(trialEndsAt))
        ? Date.parse(trialEndsAt)
        : null
  return {
    workspaceId,
    hasOwner: members.some((member) => member.role === 'owner'),
    trialEndsAtMs,
    jobLocked: setting(workspaceId, 'admin.jobLocked') === true,
    domainVerified: setting(workspaceId, 'admin.domainVerified') === true,
    staleArchives: typeof staleArchives === 'number' ? staleArchives : 0,
    nowMs,
  }
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.read')
  const { workspaceId } = readQuery(req, querySchema)
  requireSeat(principal, workspaceId)
  const nowMs = Date.now()
  return Response.json(
    {
      rows: consoleRows(supportContext(workspaceId, nowMs)),
      /** Empty by rule: no action in the catalogue reads or writes user content (SUP-003 rule 7). */
      contentActions: CONTENT_ACTIONS,
      canBulk: bulkSupported(),
      counts: operatorActionCounts({ target: workspaceId }),
    },
    { headers: noStore },
  )
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
  const body = await readJson(req, runSchema)
  requireSeat(principal, body.workspaceId)
  const nowMs = Date.now()
  const context = supportContext(body.workspaceId, nowMs)
  const action = findAction(body.action)
  if (action && needsSecondConfirmation(action) && body.confirmPermanent !== true) {
    throw new ApiError(
      400,
      `${action.name} cannot be undone. Confirm the effect before running it.`,
      undefined,
      'confirmation_missing',
    )
  }
  const run = runConsoleAction({
    actionName: body.action,
    context,
    operatorId: principal.actorId,
    reason: body.reason,
    params: body.params,
    at: new Date(nowMs).toISOString(),
  })
  const record = recordOperatorAction(
    {
      id: crypto.randomUUID(),
      actor: run.record.actor,
      target: run.record.target,
      action: run.record.action,
      reason: run.record.reason,
      allowed: run.allowed,
      params: run.record.params,
    },
    { now: nowMs },
  )
  return Response.json(
    {
      run: {
        allowed: run.allowed,
        refusal: run.refusal,
        undoWindow: run.undoWindow,
        refusedParams: run.refusedParams,
      },
      record,
      counts: operatorActionCounts({ target: body.workspaceId }),
    },
    { status: run.allowed ? 200 : 409, headers: noStore },
  )
})
