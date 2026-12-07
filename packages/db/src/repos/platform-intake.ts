/**
 * Learning HUB, platform intake repository (migrations 409 and 410, spec 25).
 *
 * Storage for two device-local things: the diagnostics log of links, shares and imports the platform layer
 * set aside (counts and reason codes only, never content), and the import batch manifests that let an
 * interrupted import resume per file. The rules live in `@learning-hub/core/platform-intake`.
 */
import { and, asc, desc, eq, isNull, lt, sql } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import {
  importManifests,
  platformIntakeLog,
  type ImportManifestRow,
  type PlatformIntakeLogRow,
} from '../schema'

type Opts = { db?: LearningHubDB; now?: Date }

/** Rows kept in the diagnostics log. Older rows are trimmed on write. */
export const INTAKE_LOG_CAP = 200
/** Import manifests kept after they finish. Unfinished ones are never trimmed. */
export const FINISHED_MANIFEST_CAP = 20

export const INTAKE_KINDS = ['deep_link', 'share', 'import'] as const
export type IntakeKind = (typeof INTAKE_KINDS)[number]
export const INTAKE_OUTCOMES = ['rejected', 'dropped', 'held', 'expired', 'failed'] as const
export type IntakeOutcome = (typeof INTAKE_OUTCOMES)[number]

export interface IntakeLogInput {
  /** The principal the row belongs to. Every read and write here is scoped to one actor. */
  ownerId: string
  kind: IntakeKind
  outcome: IntakeOutcome
  /** A short code such as `unknown_action` or `too_large`. Never a link, a name or content. */
  reason: string
  platform?: string
  /** How many events this row stands for, for example a dropped flood. */
  count?: number
}

export function recordIntakeEvent(input: IntakeLogInput, opts: Opts = {}): PlatformIntakeLogRow {
  const db = opts.db ?? getDb()
  const row = db
    .insert(platformIntakeLog)
    .values({
      ownerId: input.ownerId,
      at: (opts.now ?? new Date()).toISOString(),
      kind: input.kind,
      outcome: input.outcome,
      reason: input.reason,
      platform: input.platform ?? 'web',
      count: Math.max(1, Math.floor(input.count ?? 1)),
    })
    .returning()
    .get()
  // The cap is per actor: one principal's flood cannot evict another principal's rows.
  const cutoff = db
    .select({ id: platformIntakeLog.id })
    .from(platformIntakeLog)
    .where(eq(platformIntakeLog.ownerId, input.ownerId))
    .orderBy(desc(platformIntakeLog.id))
    .limit(1)
    .offset(INTAKE_LOG_CAP)
    .get()
  if (cutoff)
    db.delete(platformIntakeLog)
      .where(
        and(eq(platformIntakeLog.ownerId, input.ownerId), lt(platformIntakeLog.id, cutoff.id + 1)),
      )
      .run()
  return row
}

export function listIntakeEvents(
  ownerId: string,
  opts: Opts & { limit?: number } = {},
): PlatformIntakeLogRow[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(platformIntakeLog)
    .where(eq(platformIntakeLog.ownerId, ownerId))
    .orderBy(desc(platformIntakeLog.id))
    .limit(Math.min(Math.max(opts.limit ?? 50, 1), INTAKE_LOG_CAP))
    .all()
}

/** Totals by kind, outcome and reason, for the diagnostics summary. */
export function intakeTotals(
  ownerId: string,
  opts: Opts = {},
): { kind: string; outcome: string; reason: string; total: number }[] {
  const db = opts.db ?? getDb()
  return db
    .select({
      kind: platformIntakeLog.kind,
      outcome: platformIntakeLog.outcome,
      reason: platformIntakeLog.reason,
      total: sql<number>`sum(${platformIntakeLog.count})`,
    })
    .from(platformIntakeLog)
    .where(eq(platformIntakeLog.ownerId, ownerId))
    .groupBy(platformIntakeLog.kind, platformIntakeLog.outcome, platformIntakeLog.reason)
    .orderBy(desc(sql`sum(${platformIntakeLog.count})`))
    .all()
}

/**
 * Empty one actor's log. Scoped, not global: a caller can only empty the rows it wrote.
 *
 * Rows written before the owner column existed carry the install owner's id, written by migration
 * 750, so the owner still clears its own history after the upgrade.
 */
export function clearIntakeLog(ownerId: string, opts: Opts = {}): number {
  const db = opts.db ?? getDb()
  return db
    .delete(platformIntakeLog)
    .where(eq(platformIntakeLog.ownerId, ownerId))
    .run().changes
}

/** Create or replace the manifest of one batch. `finished` stamps `finished_at` the first time. */
export function saveImportManifest(
  ownerId: string,
  batchId: string,
  manifestJson: string,
  startedAt: string,
  finished: boolean,
  opts: Opts = {},
): ImportManifestRow | null {
  const db = opts.db ?? getDb()
  const at = (opts.now ?? new Date()).toISOString()
  const prev = getImportManifest(ownerId, batchId, { db })
  // A batch id is a client-chosen string, so a second principal naming an existing one is refused
  // rather than allowed to replace or take over the first principal's batch. `batch_id` is this
  // table's primary key, so the id is global while ownership is per principal, and the lookup above
  // is owner-scoped: it cannot see another principal's row, so ask by id alone. Without that the
  // insert reaches the unique index and throws where the contract says refuse.
  const claimed = prev
    ? undefined
    : db.select().from(importManifests).where(eq(importManifests.batchId, batchId)).get()
  if (claimed && claimed.ownerId !== ownerId) return null
  const finishedAt = finished ? (prev?.finishedAt ?? at) : null
  const row = prev
    ? db
        .update(importManifests)
        .set({ manifest: manifestJson, updatedAt: at, finishedAt })
        .where(and(eq(importManifests.ownerId, ownerId), eq(importManifests.batchId, batchId)))
        .returning()
        .get()
    : db
        .insert(importManifests)
        .values({
          ownerId,
          batchId,
          manifest: manifestJson,
          startedAt,
          updatedAt: at,
          finishedAt,
        })
        .returning()
        .get()
  const finishedRows = db
    .select({ batchId: importManifests.batchId })
    .from(importManifests)
    .where(
      and(eq(importManifests.ownerId, ownerId), sql`${importManifests.finishedAt} is not null`),
    )
    .orderBy(desc(importManifests.finishedAt))
    .all()
  for (const old of finishedRows.slice(FINISHED_MANIFEST_CAP)) {
    db.delete(importManifests)
      .where(and(eq(importManifests.ownerId, ownerId), eq(importManifests.batchId, old.batchId)))
      .run()
  }
  return row!
}

export function getImportManifest(
  ownerId: string,
  batchId: string,
  opts: Opts = {},
): ImportManifestRow | undefined {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(importManifests)
    .where(and(eq(importManifests.ownerId, ownerId), eq(importManifests.batchId, batchId)))
    .get()
}

/** The newest batch that has not finished, or undefined. This is what the resume prompt reads. */
export function latestUnfinishedManifest(
  ownerId: string,
  opts: Opts = {},
): ImportManifestRow | undefined {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(importManifests)
    .where(and(eq(importManifests.ownerId, ownerId), isNull(importManifests.finishedAt)))
    .orderBy(desc(importManifests.startedAt))
    .limit(1)
    .get()
}

export function listImportManifests(ownerId: string, opts: Opts = {}): ImportManifestRow[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(importManifests)
    .where(eq(importManifests.ownerId, ownerId))
    .orderBy(asc(importManifests.startedAt))
    .all()
}

/** Drop a batch the user chose not to resume. Returns false for an unknown batch. */
export function discardImportManifest(ownerId: string, batchId: string, opts: Opts = {}): boolean {
  const db = opts.db ?? getDb()
  return (
    db
      .delete(importManifests)
      .where(and(eq(importManifests.ownerId, ownerId), eq(importManifests.batchId, batchId)))
      .run().changes > 0
  )
}
