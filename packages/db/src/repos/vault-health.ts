/**
 * The health check's accepted marks (ENC-1229 rule 5). The check itself runs on the device and its
 * rules live in `@learning-hub/core/vault`; this file stores only which groups the person accepted,
 * so a shared secret they know about stops being listed.
 *
 * As built: no vault item store exists on this branch, so the marks are keyed by workspace and by
 * the group key the check produced. Nothing here ever sees a secret.
 */
import { and, desc, eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { ValidationError } from '../review-service'
import { vaultHealthMarks } from '../schema'

export interface HealthMark {
  id: string
  workspaceId: string
  groupKey: string
  itemIds: string[]
  acceptedAt: string
}

function toMark(row: {
  id: string
  workspaceId: string
  groupKey: string
  itemIds: string[]
  acceptedAt: string
}): HealthMark {
  return {
    id: row.id,
    workspaceId: row.workspaceId,
    groupKey: row.groupKey,
    itemIds: row.itemIds ?? [],
    acceptedAt: row.acceptedAt,
  }
}

/** Every mark in this workspace, newest first. */
export function listHealthMarks(
  workspaceId: string,
  opts: { db?: LearningHubDB } = {},
): HealthMark[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(vaultHealthMarks)
    .where(eq(vaultHealthMarks.workspaceId, workspaceId))
    .orderBy(desc(vaultHealthMarks.acceptedAt))
    .all()
    .map((row) => toMark(row as HealthMark))
}

/** Accept one group. Accepting the same group twice keeps one row. */
export function acceptHealthGroup(
  input: { workspaceId: string; groupKey: string; itemIds: string[] },
  opts: { db?: LearningHubDB; now?: string; id?: string } = {},
): HealthMark {
  const db = opts.db ?? getDb()
  const now = opts.now ?? new Date().toISOString()
  if (!input.workspaceId) throw new ValidationError('workspaceId is required')
  if (!input.groupKey) throw new ValidationError('groupKey is required')
  const existing = db
    .select()
    .from(vaultHealthMarks)
    .where(
      and(
        eq(vaultHealthMarks.workspaceId, input.workspaceId),
        eq(vaultHealthMarks.groupKey, input.groupKey),
      ),
    )
    .all()[0]
  if (existing) return toMark(existing as HealthMark)
  const row = {
    id: opts.id ?? crypto.randomUUID(),
    workspaceId: input.workspaceId,
    groupKey: input.groupKey,
    itemIds: input.itemIds,
    acceptedAt: now,
  }
  db.insert(vaultHealthMarks).values(row).run()
  return row
}

/** Take back an acceptance, so the group is listed again. */
export function forgetHealthGroup(
  input: { workspaceId: string; groupKey: string },
  opts: { db?: LearningHubDB } = {},
): { removed: number } {
  const db = opts.db ?? getDb()
  const before = listHealthMarks(input.workspaceId, { db }).length
  db.delete(vaultHealthMarks)
    .where(
      and(
        eq(vaultHealthMarks.workspaceId, input.workspaceId),
        eq(vaultHealthMarks.groupKey, input.groupKey),
      ),
    )
    .run()
  return { removed: before - listHealthMarks(input.workspaceId, { db }).length }
}
