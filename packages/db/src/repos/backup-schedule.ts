/**
 * The backup schedule of a workspace (spec 04 PGS-341, PGS-342) and the facts its health line and
 * reminder read (PGS-345). One row per workspace: frequency, hour, how many files to keep, the
 * destination, the next run, what the last run wrote, and when the banner was dismissed or the
 * workspace restored. The rules live in `core/pages/backup-plan.ts`; this only stores the answer.
 */
import { and, eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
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
  /** What the last finished run wrote, so the health line can name a size and a verify state. */
  lastBytes: number | null
  lastVerify: 'verified' | 'failed' | 'unverified' | null
  /** A dismissed banner stays hidden until this time. */
  snoozedUntil: number | null
  /** A restore restarts the 14 day timer, so it counts as the newest healthy point. */
  restoredAt: number | null
}

const FREQUENCIES = new Set(['daily', 'weekly', 'monthly'])
const VERIFY_STATES = new Set(['verified', 'failed', 'unverified'])

const toSchedule = (r: typeof backupSchedules.$inferSelect): BackupSchedule => ({
  workspaceId: r.workspaceId,
  enabled: r.enabled,
  frequency: (FREQUENCIES.has(r.frequency) ? r.frequency : 'weekly') as BackupSchedule['frequency'],
  hour: r.hour,
  keep: r.keep,
  destination: r.destination,
  lastRunAt: r.lastRunAt,
  nextRunAt: r.nextRunAt,
  lastBytes: r.lastBytes,
  lastVerify: (VERIFY_STATES.has(r.lastVerify ?? '')
    ? r.lastVerify
    : null) as BackupSchedule['lastVerify'],
  snoozedUntil: r.snoozedUntil,
  restoredAt: r.restoredAt,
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
  lastBytes: null,
  lastVerify: null,
  snoozedUntil: null,
  restoredAt: null,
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

/** Every stored schedule. A workspace that never set one has no row and no next run to honour. */
export function listBackupSchedules(db: LearningHubDB = getDb()): BackupSchedule[] {
  return db.select().from(backupSchedules).all().map(toSchedule)
}

/**
 * Take a due slot. The update only lands when the stored `nextRunAt` is still the one the caller
 * read, so of two runners that see the same slot exactly one gets `true` and the other skips it.
 * A run that dies after the claim leaves `lastRunAt` alone, which the health line reads as stale.
 */
export function claimBackupSlot(
  workspaceId: string,
  dueAt: number,
  nextRunAt: number,
  opts: { db?: LearningHubDB; now?: number } = {},
): boolean {
  const db = opts.db ?? getDb()
  const now = opts.now ?? Date.now()
  const result = db
    .update(backupSchedules)
    .set({ nextRunAt, updatedAt: now })
    .where(and(eq(backupSchedules.workspaceId, workspaceId), eq(backupSchedules.nextRunAt, dueAt)))
    .run() as { changes?: number }
  return (result.changes ?? 0) > 0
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
    lastBytes: input.lastBytes === undefined ? current.lastBytes : input.lastBytes,
    lastVerify: input.lastVerify === undefined ? current.lastVerify : input.lastVerify,
    snoozedUntil: input.snoozedUntil === undefined ? current.snoozedUntil : input.snoozedUntil,
    restoredAt: input.restoredAt === undefined ? current.restoredAt : input.restoredAt,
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
        lastBytes: next.lastBytes,
        lastVerify: next.lastVerify,
        snoozedUntil: next.snoozedUntil,
        restoredAt: next.restoredAt,
        updatedAt: now,
      },
    })
    .run()
  return next
}

/** A finished run records what it wrote, so the health line reads real facts, not a guess. */
export function recordBackupRun(
  workspaceId: string,
  run: { at: number; bytes: number; verify: 'verified' | 'failed' | 'unverified' },
  opts: { db?: LearningHubDB; now?: number } = {},
): BackupSchedule {
  return setBackupSchedule(
    { workspaceId, lastRunAt: run.at, lastBytes: run.bytes, lastVerify: run.verify },
    opts,
  )
}

/** Dismiss the reminder until `until`; the rules decide how far ahead that is. */
export function snoozeBackupBanner(
  workspaceId: string,
  until: number,
  opts: { db?: LearningHubDB; now?: number } = {},
): BackupSchedule {
  return setBackupSchedule({ workspaceId, snoozedUntil: until }, opts)
}

/** A restore counts as a healthy point: it restarts the reminder timer. */
export function markBackupRestored(
  workspaceId: string,
  at: number,
  opts: { db?: LearningHubDB; now?: number } = {},
): BackupSchedule {
  return setBackupSchedule({ workspaceId, restoredAt: at }, opts)
}
