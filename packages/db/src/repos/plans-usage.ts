/**
 * Plans and usage repository (bundle 9 slice 9e, spec 15.2/15.3).
 *
 * Owns the workspace's plan inputs (`workspace_entitlements`), the meters
 * (`usage_meters`), and the two audit surfaces (`usage_corrections`,
 * `limit_changes`, `seat_count_snapshots`). Resolution and window math stay
 * in core; this repo stores inputs and values and composes the two.
 *
 * Invariants kept here:
 * - a meter's value is monotonic within its window except through
 *   {@link correctMeter}, which always writes a correction row in the same
 *   transaction as the value change (USE-001 rule 4, USE-005 rule 1);
 * - a level meter (storage, seats, published pages) is set absolutely, and
 *   only event meters increment;
 * - the resolver's grace and fallback rules (ENT-002 rules 3 and 4) decide
 *   which stored inputs a resolve reads; this repo records the source it used.
 */
import { and, desc, eq } from 'drizzle-orm'
import {
  cachedResolveSource,
  resolveEntitlements,
  trialGrants,
  type CachedResolveSource,
  type EntitlementGrant,
  type EntitlementRestriction,
  type EntitlementSet,
} from '@learning-hub/core/plans'
import { buildCorrection, type UsageCorrectionRecord } from '@learning-hub/core/usage'
import { getDb, type LearningHubDB } from '../client'
import { evaluateWarningsForMeter } from './plan-lifecycle'
import { ValidationError } from '../review-service'
import {
  limitChanges,
  seatCountSnapshots,
  usageCorrections,
  usageMeters,
  workspaceEntitlements,
} from '../schema'
import { withTransaction } from '../transaction'

/** The local app has one workspace row; hosted rows join by id later. */
export const LOCAL_WORKSPACE_ID = 'local'

/**
 * Whether a workspace value names the INSTALL's own scope.
 *
 * The install's content is written under two spellings while the backfill is pending: `null` where
 * the writer takes `writeScope`'s answer, and `'local'` in the reading and exam families, whose
 * scope helpers still answer the sentinel. They are one scope, so a reader that tests for one
 * spelling misses every row written in the other - a row that exists, looks right, and is invisible.
 *
 * This is the one predicate for the question. Every reader asks it; the writers and the backfill
 * that removes the second spelling are a separate change (#8304).
 */
export function isInstallScope(
  workspaceId: string | null | undefined,
): workspaceId is null | undefined | typeof LOCAL_WORKSPACE_ID {
  return workspaceId === null || workspaceId === undefined || workspaceId === LOCAL_WORKSPACE_ID
}

export interface EntitlementInputs {
  workspaceId: string
  planId: string
  grants: EntitlementGrant[]
  restrictions: EntitlementRestriction[]
  resolvedAt: string | null
  source: string
  hadTrial: boolean
}

/** Read the stored plan inputs, or the free-plan defaults when none exist. */
export function getEntitlementInputs(
  workspaceId: string = LOCAL_WORKSPACE_ID,
  opts: { db?: LearningHubDB } = {},
): EntitlementInputs {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(workspaceEntitlements)
    .where(eq(workspaceEntitlements.workspaceId, workspaceId))
    .limit(1)
    .get()
  if (!row) {
    return {
      workspaceId,
      planId: 'free',
      grants: [],
      restrictions: [],
      resolvedAt: null,
      source: 'local-default',
      hadTrial: false,
    }
  }
  return {
    workspaceId,
    planId: row.planId,
    grants: (row.grants ?? []) as EntitlementGrant[],
    restrictions: (row.restrictions ?? []) as EntitlementRestriction[],
    resolvedAt: row.resolvedAt,
    source: row.source,
    hadTrial: row.hadTrial,
  }
}

/** Store plan inputs; the resolve time moves only when the source re-resolved. */
export function saveEntitlementInputs(
  input: Omit<EntitlementInputs, 'hadTrial'> & { hadTrial?: boolean },
  opts: { db?: LearningHubDB } = {},
): void {
  const db = opts.db ?? getDb()
  const now = new Date().toISOString()
  const existing = getEntitlementInputs(input.workspaceId, opts)
  db.insert(workspaceEntitlements)
    .values({
      workspaceId: input.workspaceId,
      planId: input.planId,
      grants: input.grants,
      restrictions: input.restrictions,
      resolvedAt: input.resolvedAt ?? now,
      source: input.source,
      hadTrial: input.hadTrial ?? existing.hadTrial,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: workspaceEntitlements.workspaceId,
      set: {
        planId: input.planId,
        grants: input.grants,
        restrictions: input.restrictions,
        resolvedAt: input.resolvedAt ?? now,
        source: input.source,
        hadTrial: input.hadTrial ?? existing.hadTrial,
        updatedAt: now,
      },
    })
    .run()
}

export interface ResolvedWorkspace {
  set: EntitlementSet
  source: CachedResolveSource | 'local-default'
  inputs: EntitlementInputs
}

/**
 * Resolve the workspace's entitlement set (ENT-002).
 *
 * Which inputs the resolve reads follows the cache rules (rules 3 and 4): a
 * fresh stored resolve is reused; past the window with billing reachable the
 * stored inputs re-resolve; with billing unreachable the last set survives
 * for the grace period, then the workspace falls back to free — never to
 * paid, and reads are never blocked (rule 5, PLN-001). `billingReachable`
 * defaults to true because the local app has no billing service yet; a hosted
 * caller passes the real probe result.
 */
export function resolveWorkspaceEntitlements(
  now: string,
  opts: { workspaceId?: string; billingReachable?: boolean; db?: LearningHubDB } = {},
): ResolvedWorkspace {
  const workspaceId = opts.workspaceId ?? LOCAL_WORKSPACE_ID
  const inputs = getEntitlementInputs(workspaceId, opts)
  if (!inputs.resolvedAt) {
    const set = resolveEntitlements({
      planId: inputs.planId,
      grants: inputs.grants,
      restrictions: inputs.restrictions,
      now,
    })
    return { set, source: 'local-default', inputs }
  }
  const source = cachedResolveSource(inputs.resolvedAt, now, opts.billingReachable ?? true)
  if (source === 'fallback-free') {
    const set = resolveEntitlements({ planId: 'free', now })
    set.warnings.push('billing unreachable past the grace period; resolved as free')
    return { set, source, inputs }
  }
  const set = resolveEntitlements({
    planId: inputs.planId,
    grants: inputs.grants,
    restrictions: inputs.restrictions,
    now,
  })
  return { set, source, inputs }
}

/**
 * Start a trial (ENT-005). Refuses a second trial by default; a support
 * override carries its reason into every grant it creates, which is the
 * audit record (rule 5). Sets `hadTrial` so the default refusal holds later.
 */
export function startTrial(
  input: { now: string; requestedBy: string; supportOverride?: { author: string; reason: string } },
  opts: { workspaceId?: string; db?: LearningHubDB } = {},
): { ok: boolean; reason?: string; grants?: EntitlementGrant[] } {
  const workspaceId = opts.workspaceId ?? LOCAL_WORKSPACE_ID
  const current = getEntitlementInputs(workspaceId, opts)
  const grants = trialGrants({
    now: input.now,
    hadTrialBefore: current.hadTrial,
    supportOverride: input.supportOverride,
    requestedBy: input.requestedBy,
  })
  if (grants.length === 0) {
    return { ok: false, reason: 'this workspace already had a trial' }
  }
  saveEntitlementInputs(
    {
      workspaceId,
      planId: current.planId,
      grants: [...current.grants, ...grants],
      restrictions: current.restrictions,
      resolvedAt: input.now,
      source: 'trial',
      hadTrial: true,
    },
    opts,
  )
  return { ok: true, grants }
}

export interface MeterRow {
  limitKey: string
  windowStart: string
  windowEnd: string | null
  memberId: string
  value: number
  unit: string
  updatedAt: string
}

/** Read one meter row; null when nothing was ever recorded (USE-001 rule 5). */
export function readMeter(
  key: { workspaceId?: string; limitKey: string; windowStart: string; memberId?: string },
  opts: { db?: LearningHubDB } = {},
): MeterRow | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(usageMeters)
    .where(
      and(
        eq(usageMeters.workspaceId, key.workspaceId ?? LOCAL_WORKSPACE_ID),
        eq(usageMeters.limitKey, key.limitKey),
        eq(usageMeters.windowStart, key.windowStart),
        eq(usageMeters.memberId, key.memberId ?? ''),
      ),
    )
    .limit(1)
    .get()
  if (!row) return null
  return {
    limitKey: row.limitKey,
    windowStart: row.windowStart,
    windowEnd: row.windowEnd,
    memberId: row.memberId,
    value: row.value,
    unit: row.unit,
    updatedAt: row.updatedAt,
  }
}

/**
 * Add to an event meter. The value only grows within a window (USE-001 rule
 * 4); corrections go through {@link correctMeter}.
 */
export function incrementMeter(
  input: {
    workspaceId?: string
    limitKey: string
    windowStart: string
    windowEnd: string | null
    unit: string
    memberId?: string
    by?: number
  },
  opts: { db?: LearningHubDB } = {},
): MeterRow {
  const by = input.by ?? 1
  if (by <= 0) throw new ValidationError('incrementMeter needs a positive amount')
  const db = opts.db ?? getDb()
  const existing = readMeter(input, opts)
  const now = new Date().toISOString()
  const value = (existing?.value ?? 0) + by
  upsertMeter(db, input, value, now)
  // Warnings fire from the metering path, never a separate poller (LMT-001 rule 6).
  evaluateWarningsForMeter(
    {
      workspaceId: input.workspaceId,
      limitKey: input.limitKey,
      usage: value,
      cycle: input.windowStart,
      now,
    },
    opts,
  )
  return { ...readMeter(input, opts)! }
}

/** Set a level meter absolutely (storage bytes, seats, published pages). */
export function setLevelMeter(
  input: {
    workspaceId?: string
    limitKey: string
    windowStart: string
    windowEnd: string | null
    unit: string
    memberId?: string
    value: number
  },
  opts: { db?: LearningHubDB } = {},
): MeterRow {
  if (input.value < 0) throw new ValidationError('a meter cannot go below zero')
  const db = opts.db ?? getDb()
  const now = new Date().toISOString()
  upsertMeter(db, input, input.value, now)
  // Level meters warn too; a drop below a threshold resets it (LMT-001 rule 4).
  evaluateWarningsForMeter(
    {
      workspaceId: input.workspaceId,
      limitKey: input.limitKey,
      usage: input.value,
      cycle: input.windowStart,
      now,
    },
    opts,
  )
  return { ...readMeter(input, opts)! }
}

function upsertMeter(
  db: LearningHubDB,
  input: {
    workspaceId?: string
    limitKey: string
    windowStart: string
    windowEnd: string | null
    unit: string
    memberId?: string
  },
  value: number,
  now: string,
): void {
  const workspaceId = input.workspaceId ?? LOCAL_WORKSPACE_ID
  const memberId = input.memberId ?? ''
  db.insert(usageMeters)
    .values({
      workspaceId,
      limitKey: input.limitKey,
      windowStart: input.windowStart,
      windowEnd: input.windowEnd,
      memberId,
      value,
      unit: input.unit,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: [
        usageMeters.workspaceId,
        usageMeters.limitKey,
        usageMeters.windowStart,
        usageMeters.memberId,
      ],
      set: { value, windowEnd: input.windowEnd, updatedAt: now },
    })
    .run()
}

/**
 * Correct a meter (USE-005). The correction row and the value change commit
 * together (rule 1); the recorded old value is read inside the same
 * transaction so the record always says what the user actually saw.
 */
export function correctMeter(
  input: Omit<UsageCorrectionRecord, 'workspaceId' | 'oldValue'> & { workspaceId?: string },
  opts: { db?: LearningHubDB } = {},
): UsageCorrectionRecord {
  const db = opts.db ?? getDb()
  const workspaceId = input.workspaceId ?? LOCAL_WORKSPACE_ID
  return withTransaction((tx) => {
    const existing = readMeter(
      {
        workspaceId,
        limitKey: input.limitKey,
        windowStart: input.windowStart ?? '1970-01-01T00:00:00.000Z',
      },
      { db: tx as unknown as LearningHubDB },
    )
    const record = buildCorrection({
      ...input,
      workspaceId,
      oldValue: existing?.value ?? 0,
    })
    tx.insert(usageCorrections)
      .values({
        workspaceId,
        limitKey: record.limitKey,
        windowStart: record.windowStart,
        oldValue: record.oldValue,
        newValue: record.newValue,
        reason: record.reason,
        author: record.author,
        source: record.source,
        createdAt: record.createdAt,
      })
      .run()
    if (existing) {
      tx.update(usageMeters)
        .set({ value: record.newValue, updatedAt: record.createdAt })
        .where(
          and(
            eq(usageMeters.workspaceId, workspaceId),
            eq(usageMeters.limitKey, input.limitKey),
            eq(usageMeters.windowStart, input.windowStart ?? '1970-01-01T00:00:00.000Z'),
            eq(usageMeters.memberId, ''),
          ),
        )
        .run()
    }
    return record
  }, db)
}

/** A meter's recent corrections, newest first (rule 9). */
export function listCorrections(
  workspaceId: string = LOCAL_WORKSPACE_ID,
  limitKey?: string,
  opts: { db?: LearningHubDB } = {},
): UsageCorrectionRecord[] {
  const db = opts.db ?? getDb()
  const rows = db
    .select()
    .from(usageCorrections)
    .where(
      limitKey
        ? and(
            eq(usageCorrections.workspaceId, workspaceId),
            eq(usageCorrections.limitKey, limitKey),
          )
        : eq(usageCorrections.workspaceId, workspaceId),
    )
    .orderBy(desc(usageCorrections.createdAt))
    .limit(50)
    .all()
  return rows.map((row) => ({
    workspaceId: row.workspaceId,
    limitKey: row.limitKey,
    windowStart: row.windowStart,
    oldValue: row.oldValue,
    newValue: row.newValue,
    reason: row.reason,
    author: row.author,
    source: row.source as UsageCorrectionRecord['source'],
    createdAt: row.createdAt,
  }))
}

/** Audit a limit-table change (ENT-001 rule 9). */
export function recordLimitChange(
  input: {
    tableVersion: number
    limitKey: string
    field: string
    oldValue: string
    newValue: string
    reason: string
    author: string
  },
  opts: { db?: LearningHubDB } = {},
): void {
  const db = opts.db ?? getDb()
  db.insert(limitChanges)
    .values({ ...input, createdAt: new Date().toISOString() })
    .run()
}

/** List limit-table audit rows, newest first. */
export function listLimitChanges(opts: { db?: LearningHubDB } = {}) {
  const db = opts.db ?? getDb()
  return db.select().from(limitChanges).orderBy(desc(limitChanges.createdAt)).limit(50).all()
}

/** Store a seat count with the breakdown that produced it (ENT-004 rule 8). */
export function snapshotSeats(
  input: { workspaceId?: string; count: number; breakdown: unknown[]; takenAt: string },
  opts: { db?: LearningHubDB } = {},
): void {
  const db = opts.db ?? getDb()
  db.insert(seatCountSnapshots)
    .values({
      workspaceId: input.workspaceId ?? LOCAL_WORKSPACE_ID,
      count: input.count,
      breakdown: input.breakdown,
      takenAt: input.takenAt,
    })
    .run()
}
