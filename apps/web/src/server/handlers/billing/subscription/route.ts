import './subscription-lane-catalogs'
/**
 * The workspace subscription (SUB-1): the period end, the renewal date, and the three changes that
 * move them.
 *
 * GET  /api/billing/subscription?workspaceId=
 *      the row, the one date line the screen states, the days left, and what each action would
 *      decide right now - so a button that will be refused says so before it is pressed.
 * POST /api/billing/subscription   { action: 'cancel' | 'uncancel' | 'pause' | 'resume', ... }
 *
 * Why this route exists. Eight billing modules held the rules for ending, pausing and reminding and
 * had nothing to read: plans in this tree are entitlements with no renewal date. This route is where
 * the `workspace_subscriptions` row (migration 672) meets those modules, through
 * `packages/core/src/billing/subscription-row.ts`, so there is one answer to "when do we charge
 * again" and no second source.
 *
 * What protects a money write here in 0.1: the seat in the workspace and the owner role from
 * `resolveBillingWorkspace`, `requireKeyHolds(principal, 'billing.manage')` for a key, the rule
 * module's own decision for the action, and the audit row the write appends in its transaction.
 * A fresh proof of identity sits in front of all four actions (`requireStepUp`, action
 * `billing.subscription`). Nothing in this tree can verify a credential yet (#3127), so all four are
 * refused with `stepup.required` and the screen can say why: that is the refusal this route owes
 * while the proof cannot be produced, and it replaces a write that trusted a session cookie.
 *
 * Two honest gaps, stated rather than papered over:
 * - There is no payment provider in this tree, so a pause is executed by our own scheduling
 *   (`pause.ts`'s `app-skips-the-charge`), never by a provider suspending collection.
 * - No payment method is stored anywhere, so `decideUncancel`'s "the method no longer stands" check
 *   has nothing to read. The subscription is prepaid for its period and renewal is our own
 *   scheduling, so the method is treated as standing while the period runs; the moment a provider
 *   lands, this is the line that must read the stored method instead.
 */
import { z } from 'zod'
import { decideCancel, decideUncancel } from '@learning-hub/core/billing/cancellation'
import { decidePause, decideResume } from '@learning-hub/core/billing/pause'
import {
  applyCancel,
  applyPause,
  applyResume,
  applyUncancel,
  cancelInput,
  pauseInput,
  renewsOn,
  subscriptionLine,
  subscriptionSummary,
  uncancelInput,
} from '@learning-hub/core/billing/subscription-row'
import { pauseOffer } from '@learning-hub/core/billing/pause-subscription'
import { subscriptionNotice } from '@learning-hub/core/billing/subscription-row'
import { createAppTranslator } from '@/lib/app-translator'
import { evaluateDelivery } from '@learning-hub/core/notification-center'
import { getNotificationPrefs, logNotification } from '@learning-hub/db/repos/notification-center'
import {
  markSubscriptionNotice,
  saveWorkspaceSubscription,
  settleWorkspaceSubscription,
} from '@learning-hub/db/repos/subscriptions'
import type { LearningHubDB } from '@learning-hub/db/client'
import { appendAuditEvent } from '@learning-hub/db/repos/workspace-audit-trail'
import { withTransaction } from '@learning-hub/db/transaction'
import { ApiError, readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { requireStepUp } from '@/server/step-up-gate'
import { resolveBillingWorkspace } from '../workspace'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['billing.manage', 'billing.view'],
} as const

const querySchema = z.object({ workspaceId: z.string().min(1).max(64).optional() }).strict()

// The scope rides on the body as well as the query: the screen posts to one address and names the
// workspace it is changing, the same shape every other page action here takes.
const scopeShape = { workspaceId: z.string().trim().min(1).max(200).optional() }

const bodySchema = z.discriminatedUnion('action', [
  // The exit question is the enumerated choice and nothing else. The free text is not collected:
  // there is no store for the cancellation event, so a sentence typed at the door was dropped at
  // the write (owner ruling, 2026-12-08). The body stays `.strict()`, so a caller that still sends
  // `reasonText` is refused with the same 400 as any other unknown field instead of being accepted
  // as if the sentence meant something.
  z
    .object({
      ...scopeShape,
      action: z.literal('cancel'),
      reasonChoice: z
        .enum(['price', 'missing-feature', 'switching-tool', 'project-ended', 'other'])
        .nullable()
        .optional(),
    })
    .strict(),
  z.object({ ...scopeShape, action: z.literal('uncancel') }).strict(),
  z
    .object({
      ...scopeShape,
      action: z.literal('pause'),
      periods: z.union([z.literal(1), z.literal(2), z.literal(3)]),
    })
    .strict(),
  z.object({ ...scopeShape, action: z.literal('resume'), early: z.boolean().optional() }).strict(),
  // The notice run: the renewal reminder, the trial mails, the resume notice or the end of a
  // cancelled period, delivered once and recorded on the row so it is not sent twice.
  z.object({ ...scopeShape, action: z.literal('notify') }).strict(),
])

/** The pause periods the screen offers (PSB-001: one, two or three whole periods). */
const PROVIDER_SUPPORTS_PAUSE = false

/**
 * One audit row per money write, in the same transaction as the row it changed: the subscription row
 * says what the state is now, and this says who changed it and which change it was. Step-up is out of
 * 0.1 (#3127), so this row is what the trail has to say a change was made on the record.
 */
function recordSubscriptionChange(
  db: LearningHubDB,
  input: {
    workspaceId: string
    memberId: string
    change: string
    id: number | string
    at: string
  },
): void {
  appendAuditEvent(db, {
    workspaceId: input.workspaceId,
    actor: input.memberId,
    action: 'billing.subscription.changed',
    target: String(input.id),
    newValue: { change: input.change },
    at: input.at,
  })
}

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const query = readQuery(req, querySchema)
  const { workspaceId, role } = resolveBillingWorkspace(principal, query.workspaceId ?? null)
  const now = new Date().toISOString()
  const row = settleWorkspaceSubscription(workspaceId, now)

  if (row === null) {
    return Response.json({
      workspaceId,
      subscription: null,
      renewalOn: null,
      line: null,
      daysLeft: null,
      pause: { periods: [1, 2, 3], providerSupportsPause: PROVIDER_SUPPORTS_PAUSE, note: null },
      // No row means no paid period has opened, so nothing will be charged and the screen says so
      // instead of showing an empty renewal date.
      statement: 's6l.billing.noRenewal',
    })
  }

  const summary = subscriptionSummary(row, {
    now,
    actorIsOwner: role === 'owner',
    reauthenticated: true,
    periods: 1,
    providerSupportsPause: PROVIDER_SUPPORTS_PAUSE,
  })
  return Response.json({
    workspaceId,
    subscription: row,
    renewalOn: renewsOn(row),
    line: subscriptionLine(row),
    daysLeft: summary.daysLeft,
    paidFeaturesActive: summary.paidFeaturesActive,
    renewalPaused: summary.renewalPaused,
    pause: {
      periods: [1, 2, 3],
      providerSupportsPause: PROVIDER_SUPPORTS_PAUSE,
      note: pauseOffer({ providerSupportsPause: PROVIDER_SUPPORTS_PAUSE }).note,
    },
    statement: null,
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const query = readQuery(req, querySchema)
  const input = await readJson(req, bodySchema)
  const { workspaceId, memberId, role } = resolveBillingWorkspace(
    principal,
    input.workspaceId ?? query.workspaceId ?? null,
    'billing.manage',
  )
  const now = new Date().toISOString()

  const row = settleWorkspaceSubscription(workspaceId, now)
  if (row === null) {
    throw new ApiError(
      409,
      'This workspace has no subscription to change',
      undefined,
      'billing.subscription.none',
    )
  }
  // All four actions move when the next charge lands, so all four sit behind one proof key
  // (`billing.subscription`, SUB-1 and B3). Asked after the seat check, so a caller who may not write
  // here is refused for that reason first.
  requireStepUp(principal, 'billing.subscription')
  const actorIsOwner = role === 'owner'

  if (input.action === 'cancel') {
    const decision = decideCancel(
      cancelInput(row, {
        actorIsOwner,
        reauthenticated: true,
        now,
        pendingPlanChange: null,
      }),
    )
    if (!decision.allowed) {
      throw new ApiError(422, decision.reason, undefined, 'billing.subscription.refused')
    }
    const applied = applyCancel(row, decision, {
      at: now,
      reasonChoice: input.reasonChoice ?? null,
    })
    // The row and its audit entry are one transaction.
    withTransaction((tx) => {
      const t = tx as unknown as LearningHubDB
      const saved = saveWorkspaceSubscription(applied.row, now, t)
      recordSubscriptionChange(t, {
        workspaceId,
        memberId,
        change: input.action,
        id: saved.id,
        at: now,
      })
    })
    return Response.json({
      ok: true,
      action: 'cancel',
      effectiveAt: decision.effectiveAt,
      confirm: decision.confirm,
      subscription: applied.row,
      event: applied.event,
    })
  }

  if (input.action === 'uncancel') {
    const decision = decideUncancel(
      uncancelInput(row, {
        actorIsOwner,
        reauthenticated: true,
        now,
        // No provider and no stored method: renewal is our own scheduling while the period runs.
        paymentMethodStillValid: row.periodEnd > now,
      }),
    )
    if (!decision.allowed) {
      throw new ApiError(422, decision.reason, undefined, 'billing.subscription.refused')
    }
    const next = applyUncancel(row, decision, { at: now })
    withTransaction((tx) => {
      const t = tx as unknown as LearningHubDB
      const saved = saveWorkspaceSubscription(next, now, t)
      recordSubscriptionChange(t, {
        workspaceId,
        memberId,
        change: input.action,
        id: saved.id,
        at: now,
      })
    })
    return Response.json({ ok: true, action: 'uncancel', subscription: next })
  }

  if (input.action === 'pause') {
    const decision = decidePause(
      pauseInput(row, {
        actorIsOwner,
        reauthenticated: true,
        periods: input.periods,
        providerSupportsPause: PROVIDER_SUPPORTS_PAUSE,
      }),
    )
    if (!decision.allowed) {
      throw new ApiError(422, decision.reason, undefined, 'billing.subscription.refused')
    }
    const next = applyPause(row, decision, { at: now })
    withTransaction((tx) => {
      const t = tx as unknown as LearningHubDB
      const saved = saveWorkspaceSubscription(next, now, t)
      recordSubscriptionChange(t, {
        workspaceId,
        memberId,
        change: input.action,
        id: saved.id,
        at: now,
      })
    })
    return Response.json({
      ok: true,
      action: 'pause',
      resumeAt: decision.resumeAt,
      mechanism: decision.mechanism,
      mechanismNote: decision.mechanismNote,
      onSilence: decision.onSilence,
      limitsWhilePaused: decision.limitsWhilePaused,
      retentionLine: decision.retentionLine,
      reminderOn: decision.reminderOn,
      subscription: next,
    })
  }

  if (input.action === 'notify') {
    const notice = subscriptionNotice(row, now)
    if (notice === null) return Response.json({ ok: true, sent: null })
    const { t } = createAppTranslator('en', 'latn')
    const prefs = getNotificationPrefs()
    // The ledger records the decision, which is what `/notifications` shows; the OS delivery itself
    // belongs to the client, exactly as the weekly digest run does it.
    logNotification({
      channel: 'billing_renewal',
      title: t('s6l.billing.noticeTitle'),
      body: t(notice.key, { date: notice.date }),
      actionUrl: '/billing',
      // The daily cap counts OS deliveries already made today; the stored prefs carry that count,
      // the same field the platform reminder run reads.
      decision: evaluateDelivery('billing_renewal', prefs, {
        now: new Date(now),
        deliveredToday: (prefs as { deliveredToday?: number }).deliveredToday ?? 0,
      }),
      createdAt: now,
    })
    markSubscriptionNotice({
      workspaceId,
      kind: notice.kind,
      at: now,
      renewalAt: row.renewalAt,
    })
    return Response.json({ ok: true, sent: notice })
  }

  const decision = decideResume({
    now,
    resumeAt: row.pauseUntil ?? row.renewalAt ?? row.periodEnd,
    ...(input.early === true ? { early: { actorIsOwner, reauthenticated: true } } : {}),
  })
  if (!decision.resume) {
    throw new ApiError(422, decision.reason, undefined, 'billing.subscription.refused')
  }
  const next = applyResume(row, decision, { now })
  withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const saved = saveWorkspaceSubscription(next, now, t)
    recordSubscriptionChange(t, {
      workspaceId,
      memberId,
      change: input.action,
      id: saved.id,
      at: now,
    })
  })
  return Response.json({
    ok: true,
    action: 'resume',
    kind: decision.kind,
    chargesFrom: decision.chargesFrom,
    subscription: next,
  })
})
