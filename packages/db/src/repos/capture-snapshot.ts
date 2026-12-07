/**
 * The kept cleaned source (SNAP-1): the reader and the writer for `capture_source_snapshots`, the
 * per-workspace opt-in in `capture_snapshot_settings`, and the audit in `capture_snapshot_purges`.
 *
 * The rules are in `packages/core/src/convert/snapshot-retention.ts`; this file holds the rows. Three
 * things it guarantees, because they are the ones a privacy surface gets wrong:
 *
 * - Nothing is stored while the workspace's opt-in is off. `storeCaptureSnapshot` asks the policy
 *   first and returns `{ kept: false }` with the reason, so a caller cannot store by accident.
 * - A delete removes the document and writes its audit row in one transaction. There is no state
 *   where the bytes are gone and the record of deleting them is not, or the reverse.
 * - A purge run only touches rows whose stored expiry has passed, so running it twice, or hourly,
 *   deletes nothing extra.
 */
import { and, eq, lte } from 'drizzle-orm'
import type { ConversionState } from '@learning-hub/core/convert/loss'
import {
  snapshotDaysLeft,
  snapshotKeepDecision,
  snapshotPurgeAudit,
  snapshotPurgeDue,
  snapshotRecord,
  type SnapshotSetting,
} from '@learning-hub/core/convert/snapshot-retention'
import { getDb, type LearningHubDB } from '../client'
import { assertScopeHeld } from './scope-guard'
import { captureSnapshotPurges, captureSnapshotSettings, captureSourceSnapshots } from '../schema'
import { withTransaction } from '../transaction'

/** The opt-in, with the default (off) when the workspace never opened the setting. */
export function getCaptureSnapshotSetting(
  workspaceId: string,
  db: LearningHubDB = getDb(),
): SnapshotSetting {
  const row = db
    .select()
    .from(captureSnapshotSettings)
    .where(eq(captureSnapshotSettings.workspaceId, workspaceId))
    .get()
  if (!row) {
    return { workspaceId, keepSource: false, updatedAt: '', updatedBy: null }
  }
  return {
    workspaceId: row.workspaceId,
    keepSource: row.keepSource,
    updatedAt: row.updatedAt,
    updatedBy: row.updatedBy,
  }
}

/** Turn the opt-in on or off. The row keeps who changed it and when. */
export function setCaptureSnapshotSetting(input: {
  workspaceId: string
  keepSource: boolean
  actorId: string
  now?: string
}): SnapshotSetting {
  const now = input.now ?? new Date().toISOString()
  getDb()
    .insert(captureSnapshotSettings)
    .values({
      workspaceId: input.workspaceId,
      keepSource: input.keepSource,
      updatedAt: now,
      updatedBy: input.actorId,
    })
    .onConflictDoUpdate({
      target: captureSnapshotSettings.workspaceId,
      set: { keepSource: input.keepSource, updatedAt: now, updatedBy: input.actorId },
    })
    .run()
  return {
    workspaceId: input.workspaceId,
    keepSource: input.keepSource,
    updatedAt: now,
    updatedBy: input.actorId,
  }
}

/**
 * Store the cleaned source of one capture, if the policy keeps it. `state` is the conversion's own
 * state, so a clean conversion keeps nothing and a degraded one keeps its source even with the
 * setting off (CNV-008 rule 1). A second store for the same capture replaces the first: an edited
 * item is never re-converted, so there is only ever one source per capture.
 */
export function storeCaptureSnapshot(input: {
  captureId: number
  workspaceId: string
  html: string
  state: ConversionState
  now?: string
}): {
  kept: boolean
  reason: 'degraded' | 'setting' | 'clean' | 'refused'
  expiresAt: string | null
  bytes: number
} {
  const now = input.now ?? new Date().toISOString()
  const setting = getCaptureSnapshotSetting(input.workspaceId)
  const decision = snapshotKeepDecision(input.state, setting.keepSource)
  if (!decision.keep) {
    return {
      kept: false,
      reason: input.state === 'clean' ? 'clean' : 'refused',
      expiresAt: null,
      bytes: 0,
    }
  }
  const record = snapshotRecord(input.html, now)
  const db = getDb()
  assertScopeHeld(db, {
    table: captureSourceSnapshots,
    tableName: 'capture_source_snapshots',
    key: eq(captureSourceSnapshots.captureId, input.captureId),
    column: captureSourceSnapshots.workspaceId,
    expected: input.workspaceId,
  })
  db.insert(captureSourceSnapshots)
    .values({
      captureId: input.captureId,
      workspaceId: input.workspaceId,
      sourceSnapshot: record.html,
      snapshotBytes: record.bytes,
      keptAt: record.keptAt,
      snapshotExpiresAt: record.expiresAt,
    })
    .onConflictDoUpdate({
      target: captureSourceSnapshots.captureId,
      set: {
        sourceSnapshot: record.html,
        snapshotBytes: record.bytes,
        keptAt: record.keptAt,
        snapshotExpiresAt: record.expiresAt,
      },
    })
    .run()
  return {
    kept: true,
    reason: decision.reason ?? 'setting',
    expiresAt: record.expiresAt,
    bytes: record.bytes,
  }
}

/** One kept snapshot, as the screen reads it: the size, the expiry and the days left. */
export interface KeptSnapshot {
  captureId: number
  snapshotBytes: number
  keptAt: string
  expiresAt: string
  daysLeft: number
}

/** Every snapshot the workspace still holds, newest first, with its countdown. */
export function listCaptureSnapshots(
  workspaceId: string,
  now: string,
  db: LearningHubDB = getDb(),
): KeptSnapshot[] {
  return db
    .select()
    .from(captureSourceSnapshots)
    .where(eq(captureSourceSnapshots.workspaceId, workspaceId))
    .all()
    .map((row) => ({
      captureId: row.captureId,
      snapshotBytes: row.snapshotBytes,
      keptAt: row.keptAt,
      expiresAt: row.snapshotExpiresAt,
      daysLeft: snapshotDaysLeft(row.snapshotExpiresAt, now),
    }))
    .sort((a, b) => (a.keptAt < b.keptAt ? 1 : -1))
}

/**
 * The cleaned source of one capture, or null when there is none, it was kept by another workspace,
 * or its thirty days are up. An expired snapshot reads as gone even if the purge has not run yet:
 * the person is never shown a source the policy has already released.
 *
 * The workspace is part of the lookup, not a check after it: `storeCaptureSnapshot` asserts the
 * row's `workspaceId` before it writes, and this reads the same row and filters on the same column,
 * so the two paths answer for the same workspace. A capture id is a small integer, so a lookup by
 * id alone would answer with whichever workspace's row happens to carry it.
 */
export function readCaptureSnapshot(input: {
  captureId: number
  workspaceId: string
  now: string
}): { html: string; expiresAt: string; daysLeft: number; bytes: number } | null {
  const row = getDb()
    .select()
    .from(captureSourceSnapshots)
    .where(
      and(
        eq(captureSourceSnapshots.captureId, input.captureId),
        eq(captureSourceSnapshots.workspaceId, input.workspaceId),
      ),
    )
    .get()
  if (!row) return null
  if (snapshotPurgeDue(row.snapshotExpiresAt, input.now)) return null
  return {
    html: row.sourceSnapshot,
    expiresAt: row.snapshotExpiresAt,
    daysLeft: snapshotDaysLeft(row.snapshotExpiresAt, input.now),
    bytes: row.snapshotBytes,
  }
}

/**
 * Delete one snapshot earlier than its expiry, and write the audit row in the same transaction.
 * `reason` is `person` for a reader who asked for it; the job uses `purgeExpiredCaptureSnapshots`.
 *
 * The row is found and deleted in the workspace the caller names, the same column the write asserts:
 * a capture id alone would delete whichever workspace's row carried it, and write the audit row
 * against the caller's workspace, so the record and the deletion would name different ones.
 */
export function deleteCaptureSnapshot(input: {
  captureId: number
  workspaceId: string
  actor: string
  reason: 'thirty-days' | 'person'
  now?: string
}): { deleted: boolean; bytes: number } {
  const now = input.now ?? new Date().toISOString()
  const db = getDb()
  const scope = and(
    eq(captureSourceSnapshots.captureId, input.captureId),
    eq(captureSourceSnapshots.workspaceId, input.workspaceId),
  )
  return withTransaction((tx) => {
    const row = tx.select().from(captureSourceSnapshots).where(scope).get()
    if (!row) return { deleted: false, bytes: 0 }
    tx.delete(captureSourceSnapshots).where(scope).run()
    const audit = snapshotPurgeAudit({
      workspaceId: input.workspaceId,
      captureId: input.captureId,
      snapshotBytes: row.snapshotBytes,
      now,
      reason: input.reason,
      actor: input.actor,
    })
    tx.insert(captureSnapshotPurges).values(audit).run()
    return { deleted: true, bytes: row.snapshotBytes }
  }, db)
}

/**
 * The retention job: delete every snapshot whose thirty days are up, and write one audit row each.
 * Scoped to a workspace when one is given, which is what the scheduled run does; a run with no
 * workspace is the whole device.
 */
export function purgeExpiredCaptureSnapshots(input: { now?: string; workspaceId?: string }): {
  purged: number
  bytes: number
  captureIds: number[]
} {
  const now = input.now ?? new Date().toISOString()
  const db = getDb()
  const where =
    input.workspaceId === undefined
      ? lte(captureSourceSnapshots.snapshotExpiresAt, now)
      : and(
          eq(captureSourceSnapshots.workspaceId, input.workspaceId),
          lte(captureSourceSnapshots.snapshotExpiresAt, now),
        )
  return withTransaction((tx) => {
    const due = tx.select().from(captureSourceSnapshots).where(where).all()
    let bytes = 0
    for (const row of due) {
      tx.delete(captureSourceSnapshots)
        .where(eq(captureSourceSnapshots.captureId, row.captureId))
        .run()
      const audit = snapshotPurgeAudit({
        workspaceId: row.workspaceId,
        captureId: row.captureId,
        snapshotBytes: row.snapshotBytes,
        now,
        reason: 'thirty-days',
        actor: 'system',
      })
      tx.insert(captureSnapshotPurges).values(audit).run()
      bytes += row.snapshotBytes
    }
    return { purged: due.length, bytes, captureIds: due.map((row) => row.captureId) }
  }, db)
}

/** The audit rows for one capture, oldest first: what was deleted, when and why. */
export function listSnapshotPurges(
  captureId: number,
  db: LearningHubDB = getDb(),
): { purgedAt: string; snapshotBytes: number; reason: string; actor: string }[] {
  return db
    .select()
    .from(captureSnapshotPurges)
    .where(eq(captureSnapshotPurges.captureId, captureId))
    .all()
    .map((row) => ({
      purgedAt: row.purgedAt,
      snapshotBytes: row.snapshotBytes,
      reason: row.reason,
      actor: row.actor,
    }))
    .sort((a, b) => (a.purgedAt < b.purgedAt ? -1 : 1))
}
