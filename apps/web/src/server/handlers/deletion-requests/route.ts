/**
 * /api/deletion-requests — the account deletion request (spec 22.17, REL-1901 and REL-1903).
 *
 * GET   -> what this account would delete and keep, with counts, and the request it already has
 * POST  { scope } -> files the request and states the date it will run
 *
 * The screen and the run read the same registry, so the counts on the screen are the counts the run
 * will act on (REL-1902 rule 6). Nothing here deletes anything: the request records a date, and
 * cancelling it before that date loses nothing (REL-1903 rules 3 and 4).
 */
import { z } from 'zod'
import {
  currentDeletionPause,
  currentDeletionRequest,
  deletionPlanFor,
  fileDeletionRequest,
  toDomain,
  unownedCoursesWithLearners,
  type DeletionRequestRow,
} from '@learning-hub/db/repos/account-deletion'
import {
  backupStatement,
  noLegalHoldStatement,
  DEFAULT_BACKUP_WINDOW_DAYS,
} from '@learning-hub/core/deletion/restore'
import { pauseStatement, unownedCoursesLine } from '@learning-hub/core/deletion/pauses'
import { planTotals, type DeletionPlan } from '@learning-hub/core/deletion/registry'
import {
  DELETION_SCOPES,
  scheduledLine,
  type DeletionScope,
} from '@learning-hub/core/deletion/request'
import { readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

/** The window this build states. A deployment that changes it changes this one line. */
export const BACKUP_WINDOW_DAYS = DEFAULT_BACKUP_WINDOW_DAYS

export interface DeletionPlanPayload {
  readonly deletes: readonly { table: string; count: number; reason: string }[]
  readonly anonymises: readonly { table: string; count: number; reason: string }[]
  readonly keeps: readonly { table: string; count: number; reason: string }[]
  readonly totals: { deleted: number; anonymised: number; kept: number }
}

/** One shape for the screen and for the POST answer, so the two cannot drift. */
export function planPayload(plan: DeletionPlan): DeletionPlanPayload {
  const line = (entry: DeletionPlan['deletes'][number]) => ({
    table: entry.table,
    count: entry.count,
    reason: entry.reason,
  })
  return {
    deletes: plan.deletes.map(line),
    anonymises: plan.anonymises.map(line),
    keeps: plan.keeps.map(line),
    totals: planTotals(plan),
  }
}

export interface DeletionStatePayload {
  readonly request: DeletionRequestRow | null
  readonly plan: DeletionPlanPayload
  readonly scheduledLine: string | null
  readonly pauseStatement: readonly string[]
  /** #3991: courses that record no owner pause nothing, and the statement says so rather than leaving it unsaid. */
  readonly unownedCoursesLine: string | null
  readonly pause: { reason: string; raisedAt: string; resolveAfter: string } | null
  readonly backupStatement: string
  readonly noLegalHold: string
  readonly scopes: readonly DeletionScope[]
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.read')
  const request = currentDeletionRequest(principal.actorId)
  const plan = deletionPlanFor(principal.actorId)
  const pause = request ? currentDeletionPause(request.id) : null
  const payload: DeletionStatePayload = {
    request,
    plan: planPayload(plan),
    scheduledLine:
      request && request.state === 'scheduled' ? scheduledLine(toDomain(request)) : null,
    pauseStatement: pauseStatement(),
    unownedCoursesLine: unownedCoursesLine(unownedCoursesWithLearners()),
    pause: pause
      ? { reason: pause.reason, raisedAt: pause.raisedAt, resolveAfter: pause.resolveAfter }
      : null,
    backupStatement: backupStatement(BACKUP_WINDOW_DAYS),
    noLegalHold: noLegalHoldStatement(BACKUP_WINDOW_DAYS),
    scopes: DELETION_SCOPES,
  }
  return Response.json({ ok: true, ...payload })
})

const postSchema = z.object({
  scope: z.enum(DELETION_SCOPES).default('account'),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'content.edit')
  const body = await readJson(req, postSchema)
  const result = fileDeletionRequest({
    accountId: principal.actorId,
    authenticated: true,
    scope: body.scope,
    requestedAt: new Date().toISOString(),
  })
  if (!result.ok) {
    const status = result.reason === 'request-already-open' ? 409 : 400
    return Response.json(
      {
        ok: false,
        error:
          result.reason === 'request-already-open'
            ? 'A deletion request is already open.'
            : result.reason === 'scope-not-deletable'
              ? 'Nothing in that group belongs to this account, so there is nothing to delete.'
              : 'The request was refused.',
        code: result.reason,
        openRequest: result.openRequest ?? null,
      },
      { status },
    )
  }
  return Response.json({
    ok: true,
    request: result.request,
    plan: planPayload(result.plan),
    scheduledLine: scheduledLine(toDomain(result.request)),
  })
})
