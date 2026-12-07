/**
 * The backup schedule of a workspace (spec 04 PGS-341, PGS-342) and the facts its health line and
 * reminder read (PGS-345).
 *
 * The rules this file carries: a workspace that never set a schedule reads as the defaults rather
 * than as nothing, a partial save keeps every field it did not name, exactly one runner can claim a
 * due slot, a claim alone does not count as a run, and a stored value this build no longer knows
 * reads back as the default instead of breaking the health line.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  claimBackupSlot,
  getBackupSchedule,
  initDb,
  listBackupSchedules,
  markBackupRestored,
  recordBackupRun,
  setBackupSchedule,
  setDb,
  snoozeBackupBanner,
  type LearningHubDB,
} from '../src/index'
import { backupSchedules } from '../src/schema'

let db: LearningHubDB
const HOUR = 3_600_000

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-backup-')), 'a.db') })
  setDb(db)
})

describe('a workspace that never set a schedule', () => {
  it('reads as the defaults, not as nothing', () => {
    const schedule = getBackupSchedule('ws-never', db)
    expect(schedule.workspaceId).toBe('ws-never')
    expect(schedule.enabled).toBe(false)
    expect(schedule.frequency).toBe('weekly')
    expect(schedule.hour).toBe(3)
    expect(schedule.keep).toBe(7)
    expect(schedule.destination).toBe('')
    expect(schedule.lastRunAt).toBeNull()
    expect(schedule.nextRunAt).toBeNull()
    expect(schedule.lastVerify).toBeNull()
  })

  it('is not in the list, because it has no next run to honour', () => {
    expect(listBackupSchedules(db)).toEqual([])
  })
})

describe('saving a schedule', () => {
  it('stores what it was given', () => {
    const saved = setBackupSchedule(
      {
        workspaceId: 'ws-1',
        enabled: true,
        frequency: 'daily',
        hour: 4,
        keep: 14,
        destination: '/backups',
      },
      { db, now: 1_000 },
    )
    expect(saved.enabled).toBe(true)
    expect(saved.frequency).toBe('daily')
    expect(saved.hour).toBe(4)
    expect(saved.keep).toBe(14)
    expect(saved.destination).toBe('/backups')
    expect(getBackupSchedule('ws-1', db)).toEqual(saved)
  })

  it('keeps every field a partial save did not name, so a toggle cannot reset the hour', () => {
    const saved = setBackupSchedule({ workspaceId: 'ws-1', enabled: false }, { db, now: 2_000 })
    expect(saved.enabled).toBe(false)
    expect(saved.hour).toBe(4)
    expect(saved.keep).toBe(14)
    expect(saved.destination).toBe('/backups')
    expect(saved.frequency).toBe('daily')
  })

  it('keeps one row per workspace and keeps workspaces apart', () => {
    setBackupSchedule({ workspaceId: 'ws-2', hour: 9 }, { db, now: 3_000 })
    expect(getBackupSchedule('ws-1', db).hour).toBe(4)
    expect(getBackupSchedule('ws-2', db).hour).toBe(9)
    expect(listBackupSchedules(db)).toHaveLength(2)
  })
})

describe('claiming a due slot', () => {
  it('lets exactly one runner take the slot', () => {
    setBackupSchedule({ workspaceId: 'ws-1', nextRunAt: 10_000 }, { db, now: 4_000 })
    expect(claimBackupSlot('ws-1', 10_000, 10_000 + 24 * HOUR, { db, now: 5_000 })).toBe(true)
    expect(claimBackupSlot('ws-1', 10_000, 10_000 + 24 * HOUR, { db, now: 5_000 })).toBe(false)
  })

  it('refuses a slot that is not the one stored', () => {
    expect(claimBackupSlot('ws-1', 10_000 + 24 * HOUR + 1, 0, { db, now: 6_000 })).toBe(false)
    expect(getBackupSchedule('ws-1', db).nextRunAt).toBe(10_000 + 24 * HOUR)
  })

  it('moves the next run and does not count as a run', () => {
    const schedule = getBackupSchedule('ws-1', db)
    expect(schedule.nextRunAt).toBe(10_000 + 24 * HOUR)
    expect(schedule.lastRunAt).toBeNull()
  })

  it('refuses a workspace that has no schedule at all', () => {
    expect(claimBackupSlot('ws-never', 0, 1, { db, now: 7_000 })).toBe(false)
  })
})

describe('a finished run', () => {
  it('records what it wrote and leaves the schedule alone', () => {
    const saved = recordBackupRun(
      'ws-1',
      { at: 20_000, bytes: 4_096, verify: 'verified' },
      { db, now: 8_000 },
    )
    expect(saved.lastRunAt).toBe(20_000)
    expect(saved.lastBytes).toBe(4_096)
    expect(saved.lastVerify).toBe('verified')
    expect(saved.hour).toBe(4)
    expect(saved.nextRunAt).toBe(10_000 + 24 * HOUR)
  })

  it('records a failed verify as a real answer, not as no answer', () => {
    const saved = recordBackupRun(
      'ws-1',
      { at: 21_000, bytes: 0, verify: 'failed' },
      { db, now: 9_000 },
    )
    expect(saved.lastVerify).toBe('failed')
    expect(getBackupSchedule('ws-1', db).lastVerify).toBe('failed')
  })
})

describe('the reminder', () => {
  it('hides the banner until the day it was given, and nothing else', () => {
    const saved = snoozeBackupBanner('ws-1', 30_000, { db, now: 10_000 })
    expect(saved.snoozedUntil).toBe(30_000)
    expect(saved.lastRunAt).toBe(21_000)
  })

  it('counts a restore as a healthy point without touching the schedule', () => {
    const saved = markBackupRestored('ws-1', 40_000, { db, now: 11_000 })
    expect(saved.restoredAt).toBe(40_000)
    expect(saved.enabled).toBe(false)
    expect(saved.snoozedUntil).toBe(30_000)
  })
})

describe('a row written by a build that knew more than this one', () => {
  it('reads an unknown frequency as weekly and an unknown verify as no answer', () => {
    db.insert(backupSchedules)
      .values({
        workspaceId: 'ws-old',
        frequency: 'hourly',
        lastVerify: 'probably',
        updatedAt: 12_000,
      })
      .run()
    const schedule = getBackupSchedule('ws-old', db)
    expect(schedule.frequency).toBe('weekly')
    expect(schedule.lastVerify).toBeNull()
  })
})
