/**
 * Plan lifecycle repository (bundle 9 slice 9f, spec 15.10/15.15/15.24).
 *
 * Stores the rows behind LIM-001 (versioned limits), LIM-002/003 (notices),
 * DGL-001/003 (over-limit events) and LMT-001/002 (approaching warnings).
 * All decisions live in core (`@learning-hub/core/plans`,
 * `@learning-hub/core/usage`, `@learning-hub/core/entitlements`); this repo
 * persists outcomes and composes storage with those pure functions.
 *
 * Invariants kept here:
 * - a limit version row and its `limit_changes` audit row commit in the same
 *   transaction, so the temporal table and the audit can never drift (LIM-001
 *   rules 1 and 2);
 * - warning fires and threshold resets are written from the metering path
 *   (LMT-001 rule 6): {@link evaluateWarningsForMeter} is called by the
 *   meter writers in `plans-usage.ts` with the just-written count;
 * - a change that affects nobody still writes one `notice_sends` row with an
 *   empty workspace id, so the absence of a notice has an answer (LIM-003
 *   rule 4);
 * - the over-limit STATE is never stored (DGL-001 Data); only the
 *   entered/cleared events are, with the usage at the time (DGL-003 rule 5).
 */
import { and, desc, eq } from 'drizzle-orm'
import {
  LIMIT_TABLE_VERSION,
  getLimit,
  validateVersionInput,
  parseVersionRow,
  type LimitVersion,
} from '@learning-hub/core/plans'
// `limitWarnings` is also the name of the drizzle table below, so the core reader is
// imported under a distinct name.
import {
  limitWarnings as readLimitWarnings,
  resetThresholds,
  type LimitWarning,
} from '@learning-hub/core/usage'
import { getDb, type LearningHubDB } from '../client'
import { ValidationError } from '../review-service'
import {
  limitChanges,
  limitVersions,
  limitWarnings,
  noticeDismissals,
  noticeSends,
  overLimitEvents,
  warningDismissals,
} from '../schema'
import { LOCAL_WORKSPACE_ID, resolveWorkspaceEntitlements } from './plans-usage'
import { withTransaction } from '../transaction'

/** Insert a limit version row plus its audit row, atomically (LIM-001). */
export function recordLimitVersion(
  input: {
    limitKey: string
    value: number | 'unlimited'
    effectiveFrom: string
    note: string
    author: string
  },
  opts: { db?: LearningHubDB } = {},
): void {
  const def = getLimit(input.limitKey)
  if (!def) throw new ValidationError(`recordLimitVersion: unknown limit key "${input.limitKey}"`)
  // Refuses a missing/invalid effective date and a unit change (rules 10, 5).
  validateVersionInput(
    {
      limitKey: input.limitKey,
      value: input.value,
      unit: def.unit,
      effectiveFrom: input.effectiveFrom,
      note: input.note,
    },
    def.unit,
  )
  const db = opts.db ?? getDb()
  withTransaction((tx) => {
    tx.insert(limitVersions)
      .values({
        limitKey: input.limitKey,
        value: String(input.value),
        unit: def.unit,
        effectiveFrom: input.effectiveFrom,
        note: input.note,
        author: input.author,
        createdAt: new Date().toISOString(),
      })
      .run()
    // The audit row names the table version it belongs to (LIM-001 rule 2).
    tx.insert(limitChanges)
      .values({
        tableVersion: LIMIT_TABLE_VERSION,
        limitKey: input.limitKey,
        field: 'value',
        oldValue: 'see limit_versions',
        newValue: String(input.value),
        reason: input.note,
        author: input.author,
        createdAt: new Date().toISOString(),
      })
      .run()
  }, db)
}

/** Read a limit's version history, oldest first, sentinel-parsed. */
export function listLimitVersions(
  limitKey: string,
  opts: { db?: LearningHubDB } = {},
): LimitVersion[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(limitVersions)
    .where(eq(limitVersions.limitKey, limitKey))
    .orderBy(limitVersions.effectiveFrom)
    .all()
    .map((row) => {
      // SQLite stores the value as TEXT; the core parser wants the number
      // back (or the sentinel verbatim). A non-numeric non-sentinel is
      // corrupt and throws here, loudly (rule 10).
      const value = row.value === 'unlimited' ? 'unlimited' : Number(row.value)
      if (value !== 'unlimited' && !Number.isFinite(value)) {
        throw new ValidationError(`corrupt limit version value "${row.value}"`)
      }
      return parseVersionRow({
        limitKey: row.limitKey,
        value,
        unit: row.unit,
        effectiveFrom: row.effectiveFrom,
        effectiveTo: null,
        note: row.note,
      })
    })
}

/** Every limit key with at least one version row (for the history view). */
export function listVersionedLimitKeys(opts: { db?: LearningHubDB } = {}): string[] {
  const db = opts.db ?? getDb()
  const rows = db.select({ key: limitVersions.limitKey }).from(limitVersions).all()
  return [...new Set(rows.map((row) => row.key))].sort()
}

/** What one metering pass decided: the warning that fired, and the shares it reset. */
export interface MeterWarningDecision {
  fire: LimitWarning | null
  resetShares: number[]
}

/**
 * Evaluate the warning thresholds for a just-written meter value and persist
 * the outcome (LMT-001 rule 6: called from the metering path only). Returns
 * the core decision so the caller/tests can assert it; the rows written are
 * the fire (at most one, the higher crossed threshold) and the resets of
 * thresholds the usage dropped back below (rule 4).
 */
export function evaluateWarningsForMeter(
  input: {
    workspaceId?: string
    limitKey: string
    usage: number
    cycle: string
    now?: string
  },
  opts: { db?: LearningHubDB } = {},
): MeterWarningDecision {
  const db = opts.db ?? getDb()
  const workspaceId = input.workspaceId ?? LOCAL_WORKSPACE_ID
  const now = input.now ?? new Date().toISOString()
  const entitlements = resolveWorkspaceEntitlements(now, { db, workspaceId })
  const limitValue = entitlements.set.limits[input.limitKey]
  // The resolved set carries Infinity for unlimited, which the reading models as a
  // null limit (rule 3: an unlimited limit never warns). An unknown key warns about
  // nothing for the same reason.
  const reading = {
    limitKey: input.limitKey,
    count: input.usage,
    limit: limitValue === undefined || limitValue === Number.POSITIVE_INFINITY ? null : limitValue,
  }
  const fired = db
    .select({ share: limitWarnings.share })
    .from(limitWarnings)
    .where(
      and(
        eq(limitWarnings.workspaceId, workspaceId),
        eq(limitWarnings.limitKey, input.limitKey),
        eq(limitWarnings.cycle, input.cycle),
      ),
    )
    .all()
    .map((row) => ({ periodId: input.cycle, limitKey: input.limitKey, threshold: row.share }))
  const warning =
    readLimitWarnings({ reading, periodId: input.cycle, alreadyFired: fired })[0] ?? null
  // Rule 4: the shares usage has dropped back below reset for the cycle. The core
  // helper returns the rows that stay fired; the rest are the ones to clear.
  const kept = new Set(
    resetThresholds({ reading, periodId: input.cycle, fired }).map((row) => row.threshold),
  )
  const resetShares = fired.map((row) => row.threshold).filter((share) => !kept.has(share))
  withTransaction((tx) => {
    if (warning && reading.limit !== null) {
      tx.insert(limitWarnings)
        .values({
          workspaceId,
          limitKey: input.limitKey,
          share: warning.threshold,
          cycle: input.cycle,
          usage: input.usage,
          limitValue: reading.limit,
          firedAt: now,
        })
        .onConflictDoNothing()
        .run()
    }
    for (const share of resetShares) {
      tx.delete(limitWarnings)
        .where(
          and(
            eq(limitWarnings.workspaceId, workspaceId),
            eq(limitWarnings.limitKey, input.limitKey),
            eq(limitWarnings.share, share),
            eq(limitWarnings.cycle, input.cycle),
          ),
        )
        .run()
    }
  }, db)
  return { fire: warning, resetShares }
}

/** The fired warnings for a cycle (the banner's data source, LMT-002). */
export function listWarningFires(
  workspaceId: string = LOCAL_WORKSPACE_ID,
  cycle: string,
  opts: { db?: LearningHubDB } = {},
) {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(limitWarnings)
    .where(and(eq(limitWarnings.workspaceId, workspaceId), eq(limitWarnings.cycle, cycle)))
    .orderBy(desc(limitWarnings.firedAt))
    .all()
}

/** Remember a banner dismissal per member per threshold per cycle (LMT-002 rule 3). */
export function dismissWarning(
  input: {
    workspaceId?: string
    memberId?: string
    limitKey: string
    share: number
    cycle: string
  },
  opts: { db?: LearningHubDB } = {},
): void {
  const db = opts.db ?? getDb()
  db.insert(warningDismissals)
    .values({
      workspaceId: input.workspaceId ?? LOCAL_WORKSPACE_ID,
      memberId: input.memberId ?? 'local',
      limitKey: input.limitKey,
      share: input.share,
      cycle: input.cycle,
      dismissedAt: new Date().toISOString(),
    })
    .onConflictDoNothing()
    .run()
}

export function listWarningDismissals(
  workspaceId: string = LOCAL_WORKSPACE_ID,
  cycle: string,
  opts: { db?: LearningHubDB } = {},
) {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(warningDismissals)
    .where(and(eq(warningDismissals.workspaceId, workspaceId), eq(warningDismissals.cycle, cycle)))
    .all()
}

/**
 * Record a notice send, or the recorded absence when `workspaceId` is ''
 * (LIM-003 rules 3 and 4). The frequency decision (first send, resend only
 * on a date change) is core's `decideNoticeSend`; callers pass the dates
 * from {@link listNoticeSends}.
 */
export function recordNoticeSend(
  input: {
    workspaceId: string
    changeKey: string
    limitKey: string
    oldValue: string
    newValue: string
    effectiveDate: string
    cause: 'scheduled' | 'date-changed'
  },
  opts: { db?: LearningHubDB } = {},
): void {
  const db = opts.db ?? getDb()
  db.insert(noticeSends)
    .values({ ...input, sentAt: new Date().toISOString() })
    .run()
}

/** Dates this change already notified for (the rule-5 frequency input). */
export function listNoticeSends(
  changeKey: string,
  opts: { db?: LearningHubDB } = {},
): { workspaceId: string; effectiveDate: string; cause: string; sentAt: string }[] {
  const db = opts.db ?? getDb()
  return db
    .select({
      workspaceId: noticeSends.workspaceId,
      effectiveDate: noticeSends.effectiveDate,
      cause: noticeSends.cause,
      sentAt: noticeSends.sentAt,
    })
    .from(noticeSends)
    .where(eq(noticeSends.changeKey, changeKey))
    .orderBy(noticeSends.sentAt)
    .all()
}

/** Remember a notice dismissal per admin (LIM-003 rule 2). */
export function dismissNotice(
  input: { workspaceId?: string; adminId?: string; changeKey: string },
  opts: { db?: LearningHubDB } = {},
): void {
  const db = opts.db ?? getDb()
  db.insert(noticeDismissals)
    .values({
      workspaceId: input.workspaceId ?? LOCAL_WORKSPACE_ID,
      adminId: input.adminId ?? 'local',
      changeKey: input.changeKey,
      dismissedAt: new Date().toISOString(),
    })
    .onConflictDoNothing()
    .run()
}

export function listNoticeDismissals(
  workspaceId: string = LOCAL_WORKSPACE_ID,
  opts: { db?: LearningHubDB } = {},
) {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(noticeDismissals)
    .where(eq(noticeDismissals.workspaceId, workspaceId))
    .all()
}

/** Record an over-limit enter/clear event with the usage at the time (DGL-003 rule 5). */
export function recordOverLimitEvent(
  input: {
    workspaceId?: string
    kind: 'entered' | 'cleared'
    usageByLimit: Record<string, number>
    at?: string
  },
  opts: { db?: LearningHubDB } = {},
): void {
  const db = opts.db ?? getDb()
  const at = input.at ?? new Date().toISOString()
  if (Number.isNaN(Date.parse(at)))
    throw new ValidationError('over-limit event needs a valid clock')
  db.insert(overLimitEvents)
    .values({
      workspaceId: input.workspaceId ?? LOCAL_WORKSPACE_ID,
      kind: input.kind,
      usageJson: JSON.stringify(input.usageByLimit),
      at,
    })
    .run()
}

/** The latest over-limit event, so the API can say whether the state was seen. */
export function latestOverLimitEvent(
  workspaceId: string = LOCAL_WORKSPACE_ID,
  opts: { db?: LearningHubDB } = {},
) {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(overLimitEvents)
    .where(eq(overLimitEvents.workspaceId, workspaceId))
    .orderBy(desc(overLimitEvents.at))
    .limit(1)
    .get()
}
