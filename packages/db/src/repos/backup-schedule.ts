/**
 * The backup schedule of a workspace (spec 04 PGS-341, PGS-342). One row per workspace: frequency,
 * hour, how many files to keep, the destination and the next run. The rules live in
 * `core/pages/backup-plan.ts`; this only stores the answer.
 */
import { eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../index'
import { backupSchedules } from '../schema'

export interface BackupSchedule {
  workspaceId: string
  enabled: boolean
  frequency: 'daily' | 'weekly' | 'monthly'
  hour: number
  keep: number
  destination: string
  lastRunAt: number | null
  nextRunAt: number | null
}

const FREQUENCIES = new Set(['daily', 'weekly', 'monthly'])

const toSchedule = (r: typeof backupSchedules.$inferSelect): BackupSchedule => ({
  workspaceId: r.workspaceId,
  enabled: r.enabled,
  frequency: (FREQUENCIES.has(r.frequency) ? r.frequency : 'weekly') as BackupSchedule['frequency'],
  hour: r.hour,
  keep: r.keep,
  destination: r.destination,
  lastRunAt: r.lastRunAt,
  nextRunAt: r.nextRunAt,
})

const DEFAULT_SCHEDULE = (workspaceId: string): BackupSchedule => ({
  workspaceId,
  enabled: false,
  frequency: 'weekly',
  hour: 3,
  keep: 7,
  destination: '',
  lastRunAt: null,
  nextRunAt: null,
})

export function getBackupSchedule(
  workspaceId: string,
  db: LearningHubDB = getDb(),
): BackupSchedule {
  const row = db
    .select()
    .from(backupSchedules)
    .where(eq(backupSchedules.workspaceId, workspaceId))
    .get()
  return row ? toSchedule(row) : DEFAULT_SCHEDULE(workspaceId)
}

/** Save the schedule. A field left out keeps its stored value, so a toggle cannot reset the hour. */
export function setBackupSchedule(
  input: Partial<Omit<BackupSchedule, 'workspaceId'>> & { workspaceId: string },
  opts: { db?: LearningHubDB; now?: number } = {},
): BackupSchedule {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const current = getBackupSchedule(input.workspaceId, db)
  const next: BackupSchedule = {
    workspaceId: input.workspaceId,
    enabled: input.enabled ?? current.enabled,
    frequency: input.frequency ?? current.frequency,
    hour: input.hour ?? current.hour,
    keep: input.keep ?? current.keep,
    destination: input.destination ?? current.destination,
    lastRunAt: input.lastRunAt === undefined ? current.lastRunAt : input.lastRunAt,
    nextRunAt: input.nextRunAt === undefined ? current.nextRunAt : input.nextRunAt,
  }
  db.insert(backupSchedules)
    .values({ ...next, updatedAt: now })
    .onConflictDoUpdate({
      target: backupSchedules.workspaceId,
      set: {
        enabled: next.enabled,
        frequency: next.frequency,
        hour: next.hour,
        keep: next.keep,
        destination: next.destination,
        lastRunAt: next.lastRunAt,
        nextRunAt: next.nextRunAt,
        updatedAt: now,
      },
    })
    .run()
  return next
}
