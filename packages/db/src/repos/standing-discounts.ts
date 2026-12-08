/**
 * Standing discounts: the rows, and what the rules make of them (DSC-001 to DSC-003, spec 15.69,
 * migration 803).
 *
 * The rules are the core's (`billing/standing-discount`): the terms and the written reason, the team
 * act with its audit entry, the owner's line on their billing screen, one discount at a time, and the
 * entitlement set untouched. This file never re-decides them. It gives each decision a row and an
 * audit entry in the same transaction, so the screen can never show a discount the trail does not have.
 *
 * Two facts are read rather than stored:
 *
 * - **Whether a discount is active** is `ended_at IS NULL` and today not past `ends_at`. A stored
 *   flag would need a job to flip it, and an end date that passed would keep reading active.
 * - **What a discount takes off** is `discountAmountMinor` against the invoice's own net, at the
 *   moment it is asked. Nothing here holds an amount due or a net price: a discount plus a list price
 *   is a price, and PLN-005 keeps prices out of this tree.
 *
 * Who reads `discountAmountMinor`: the operator route's preview (what this discount would take off a
 * stated net) and, when one exists, the writer that issues an invoice. Nothing in this tree charges a
 * renewal, so there is no renewal writer to serve.
 */
import { and, desc, eq, isNull } from 'drizzle-orm'
import { randomUUID } from 'node:crypto'
import {
  attachDiscount,
  discountAmountMinor,
  endDiscount,
  ownerDiscountLine,
  type DiscountKind,
  type DiscountTerms,
} from '@learning-hub/core/billing/standing-discount'
import { getDb, type LearningHubDB } from '../client'
import { ValidationError } from '../review-service'
import { standingDiscounts } from '../schema'
import { appendAuditEvent } from './workspace-audit-trail'
import { withTransaction } from '../transaction'

type Opts = { db?: LearningHubDB; now?: string }
type Row = typeof standingDiscounts.$inferSelect

export interface StandingDiscountView {
  id: string
  kind: DiscountKind
  value: number
  currency: string
  reason: string
  endsAt: string | null
  attachedBy: string
  attachedAt: string
  endedAt: string | null
  endedBy: string | null
  endedReason: string | null
  /** Rule 3: the owner-facing line, in the module's words. */
  ownerLine: string
}

function toTerms(row: Row): DiscountTerms {
  return { kind: row.kind as DiscountKind, value: row.value, reason: row.reason, endsAt: row.endsAt }
}

function toView(row: Row): StandingDiscountView {
  return {
    id: row.id,
    kind: row.kind as DiscountKind,
    value: row.value,
    currency: row.currency,
    reason: row.reason,
    endsAt: row.endsAt,
    attachedBy: row.attachedBy,
    attachedAt: row.attachedAt,
    endedAt: row.endedAt,
    endedBy: row.endedBy,
    endedReason: row.endedReason,
    ownerLine: ownerDiscountLine({ terms: toTerms(row) }) ?? '',
  }
}

/** The workspace's active discount: not ended, and not past its own end date. */
export function activeStandingDiscount(
  workspaceId: string,
  opts: Opts = {},
): StandingDiscountView | null {
  const db = opts.db ?? getDb()
  const today = (opts.now ?? new Date().toISOString()).slice(0, 10)
  const row = db
    .select()
    .from(standingDiscounts)
    .where(and(eq(standingDiscounts.workspaceId, workspaceId), isNull(standingDiscounts.endedAt)))
    .orderBy(desc(standingDiscounts.attachedAt))
    .get()
  if (!row) return null
  if (row.endsAt !== null && today > row.endsAt) return null
  return toView(row)
}

/** Every discount the workspace has carried, newest first, ended ones included. */
export function listStandingDiscounts(workspaceId: string, opts: Opts = {}): StandingDiscountView[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(standingDiscounts)
    .where(eq(standingDiscounts.workspaceId, workspaceId))
    .orderBy(desc(standingDiscounts.attachedAt))
    .all()
    .map(toView)
}

export interface AttachStandingDiscountInput {
  workspaceId: string
  actorId: string
  /** Rule 2: a standing discount is attached by our team, never from the workspace itself. */
  actorIsTeam: boolean
  kind: DiscountKind
  value: number
  currency: string
  reason: string
  endsAt: string | null
  today: string
}

/**
 * Attach a discount, replacing the active one.
 *
 * Rule 4 is one act: the previous row is ended with the reason `replaced` and the next is inserted in
 * the same transaction, so there is no moment at which the workspace carries two active discounts and
 * none at which it carries none.
 */
export function attachStandingDiscount(
  input: AttachStandingDiscountInput,
  opts: Opts = {},
): { id: string; replaced: string | null } {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const current = t
      .select()
      .from(standingDiscounts)
      .where(and(eq(standingDiscounts.workspaceId, input.workspaceId), isNull(standingDiscounts.endedAt)))
      .orderBy(desc(standingDiscounts.attachedAt))
      .get()
    const decided = attachDiscount({
      actorIsTeam: input.actorIsTeam,
      actorId: input.actorId,
      current: current ? toTerms(current) : null,
      next: {
        kind: input.kind,
        value: input.value,
        reason: input.reason,
        endsAt: input.endsAt,
      },
      today: input.today,
    })
    if (!decided.ok) throw new ValidationError(decided.reason)
    if (current) {
      t.update(standingDiscounts)
        .set({ endedAt: now, endedBy: input.actorId, endedReason: 'replaced' })
        .where(eq(standingDiscounts.id, current.id))
        .run()
    }
    const id = `dsc_${randomUUID()}`
    t.insert(standingDiscounts)
      .values({
        id,
        workspaceId: input.workspaceId,
        kind: decided.terms.kind,
        value: decided.terms.value,
        currency: input.currency.trim().toUpperCase(),
        reason: decided.terms.reason,
        endsAt: decided.terms.endsAt,
        attachedBy: input.actorId,
        attachedAt: now,
        endedAt: null,
        endedBy: null,
        endedReason: null,
        createdAt: now,
      })
      .run()
    appendAuditEvent(t, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: decided.audit.action === 'discount.replaced' ? 'billing.discount.replaced' : 'billing.discount.attached',
      target: id,
      newValue: {
        terms: decided.audit.terms,
        replacedTerms: decided.audit.replacedTerms,
        currency: input.currency.trim().toUpperCase(),
        changesEntitlements: decided.changesEntitlements,
      },
      at: now,
    })
    return { id, replaced: current?.id ?? null }
  })
}

export interface EndStandingDiscountInput {
  workspaceId: string
  actorId: string
  actorIsTeam: boolean
  reason: string
  today: string
}

/** End the active discount with a reason. Invoices already issued keep theirs (DSC-003). */
export function endStandingDiscount(
  input: EndStandingDiscountInput,
  opts: Opts = {},
): { endedAt: string } {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const current = t
      .select()
      .from(standingDiscounts)
      .where(and(eq(standingDiscounts.workspaceId, input.workspaceId), isNull(standingDiscounts.endedAt)))
      .orderBy(desc(standingDiscounts.attachedAt))
      .get()
    const decided = endDiscount({
      actorIsTeam: input.actorIsTeam,
      actorId: input.actorId,
      current: current ? toTerms(current) : null,
      reason: input.reason,
      today: input.today,
    })
    if (!decided.ok) throw new ValidationError(decided.reason)
    t.update(standingDiscounts)
      .set({ endedAt: now, endedBy: input.actorId, endedReason: input.reason.trim() })
      .where(eq(standingDiscounts.id, current!.id))
      .run()
    appendAuditEvent(t, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'billing.discount.ended',
      target: current!.id,
      newValue: { reason: input.reason.trim(), appliesToFutureInvoicesOnly: decided.appliesToFutureInvoicesOnly },
      at: now,
    })
    return { endedAt: decided.endedAt }
  })
}

/** What the active discount takes off a stated net, from the module. The operator preview's answer. */
export function standingDiscountPreview(input: {
  workspaceId: string
  netMinor: number
  today: string
  db?: LearningHubDB
}): { amountMinor: number; active: boolean; reason: string } {
  const active = activeStandingDiscount(input.workspaceId, { db: input.db })
  return discountAmountMinor({
    terms: active
      ? { kind: active.kind, value: active.value, reason: active.reason, endsAt: active.endsAt }
      : null,
    netMinor: input.netMinor,
    today: input.today,
  })
}
