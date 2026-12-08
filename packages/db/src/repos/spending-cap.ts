/**
 * The spending cap: the row and the decisions (SCP-001 to SCP-003, spec 15.51, migration 799).
 *
 * The decisions are the core's (`billing/spending-cap`): who may change the cap, what a change is
 * called, when a currency change refuses to carry the number over, which thresholds have just been
 * crossed. This file never re-decides them. It gives each decision a row and an audit entry in the
 * same transaction.
 *
 * The alert state carries the period it belongs to, so a row written in the last period reads as
 * "nothing told yet" without a write on the read path: a GET stays a GET.
 */
import { eq } from 'drizzle-orm'
import {
  capAlerts,
  decideCapChange,
  type CapAlertState,
  type CapAlerts,
  type SpendingCap,
} from '@learning-hub/core/billing/spending-cap'
import { getDb, type LearningHubDB } from '../client'
import { ValidationError } from '../review-service'
import { spendingCaps } from '../schema'
import { appendAuditEvent } from './workspace-audit-trail'
import { withTransaction } from '../transaction'

type Opts = { db?: LearningHubDB; now?: string }
type Row = typeof spendingCaps.$inferSelect

export interface CapState {
  cap: SpendingCap
  periodStart: string
  periodEnd: string
  alerts: CapAlertState
  /** False when no row exists yet, so a screen can tell "no cap" from "never set". */
  stored: boolean
}

/** The cap as stored, with the alert state only when it belongs to the period asked about. */
export function readCap(
  workspaceId: string,
  period: { start: string; end: string },
  opts: Opts = {},
): CapState {
  const db = opts.db ?? getDb()
  const row = db.select().from(spendingCaps).where(eq(spendingCaps.workspaceId, workspaceId)).get()
  if (!row)
    return {
      cap: { capMinor: null, currency: '' },
      periodStart: period.start,
      periodEnd: period.end,
      alerts: { toldThisPeriod: [], ceilingTold: false },
      stored: false,
    }
  const samePeriod = row.periodStart === period.start
  return {
    cap: { capMinor: row.capMinor, currency: row.currency },
    periodStart: period.start,
    periodEnd: period.end,
    alerts: samePeriod
      ? { toldThisPeriod: row.toldThresholds ?? [], ceilingTold: row.ceilingTold }
      : { toldThisPeriod: [], ceilingTold: false },
    stored: true,
  }
}

export interface SetCapInput {
  workspaceId: string
  actorId: string
  actorIsOwner: boolean
  reauthenticated: boolean
  capMinor: number | null
  currency: string
  period: { start: string; end: string }
}

/** Set, raise, lower or remove the cap. Owner-only, re-authenticated, and every change is audited. */
export function setCap(
  input: SetCapInput,
  opts: Opts = {},
): { action: 'set' | 'raised' | 'lowered' | 'removed' | 'unchanged'; cap: SpendingCap } {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  return withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const row: Row | undefined = t
      .select()
      .from(spendingCaps)
      .where(eq(spendingCaps.workspaceId, input.workspaceId))
      .get()
    const current: SpendingCap = row
      ? { capMinor: row.capMinor, currency: row.currency }
      : { capMinor: null, currency: input.currency }
    const decided = decideCapChange(
      current,
      { capMinor: input.capMinor, currency: input.currency },
      { actorIsOwner: input.actorIsOwner, reauthenticated: input.reauthenticated },
    )
    if (!decided.ok) throw new ValidationError(decided.reason)
    const next: SpendingCap = { capMinor: input.capMinor, currency: input.currency }
    if (decided.action === 'unchanged') return { action: decided.action, cap: next }

    const values = {
      workspaceId: input.workspaceId,
      capMinor: input.capMinor,
      currency: input.currency,
      periodStart: input.period.start,
      periodEnd: input.period.end,
      toldThresholds: [] as number[],
      ceilingTold: false,
      updatedAt: now,
      updatedBy: input.actorId,
    }
    if (row) t.update(spendingCaps).set(values).where(eq(spendingCaps.workspaceId, input.workspaceId)).run()
    else t.insert(spendingCaps).values(values).run()

    appendAuditEvent(t, {
      workspaceId: input.workspaceId,
      actor: input.actorId,
      action: 'billing.spending_cap.changed',
      target: input.workspaceId,
      oldValue: { capMinor: current.capMinor, currency: current.currency },
      newValue: { capMinor: input.capMinor, currency: input.currency, change: decided.action },
      at: now,
    })
    return { action: decided.action, cap: next }
  })
}

/**
 * Which alerts this spend just crossed, and record the ones it did.
 *
 * The message itself belongs to the mail path; this records that it was due, so the next read does
 * not offer the same warning again. At the ceiling the ceiling message replaces a late threshold
 * alert, which is the core's rule and not this file's.
 */
export function takeCapAlerts(
  input: {
    workspaceId: string
    actorId: string
    period: { start: string; end: string }
    spentMinor: number
  },
  opts: Opts = {},
): CapAlerts {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  const state = readCap(input.workspaceId, input.period, { db })
  const alerts = capAlerts(state.cap, input.spentMinor, state.alerts)
  if (alerts.newThresholds.length === 0 && !alerts.ceilingNow) return alerts
  withTransaction((tx) => {
    const t = tx as unknown as LearningHubDB
    const told = alerts.ceilingNow
      ? state.alerts.toldThisPeriod
      : [...state.alerts.toldThisPeriod, ...alerts.newThresholds]
    t.update(spendingCaps)
      .set({
        periodStart: input.period.start,
        periodEnd: input.period.end,
        toldThresholds: [...told],
        ceilingTold: state.alerts.ceilingTold || alerts.ceilingNow,
        updatedAt: now,
        updatedBy: input.actorId,
      })
      .where(eq(spendingCaps.workspaceId, input.workspaceId))
      .run()
  })
  return alerts
}
