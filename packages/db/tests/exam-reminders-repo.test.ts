/**
 * Exam reminder settings and pending rows (spec 24.13 ARE-158+, 24.53 ARE-426+).
 *
 * The schedule math is core's; this file stores it. The rules pinned here are the ones a reminder
 * gets wrong at a boundary: a date with no settings row reads the default cadence, the reconcile is
 * the only writer of pending rows (it creates, moves and cancels but never touches a settled row), a
 * row due exactly now counts as due, and settling is guarded in the statement so a milestone cannot
 * fire twice.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { DEFAULT_REMINDER_SETTINGS } from '../../core/src/exam-dates/reminders'
import { examRemindersRepo, initDb, setDb, type LearningHubDB } from '../src/index'
import { examDates } from '../src/schema'

let db: LearningHubDB
const ws = 'ws-1'

const date = (id: number, workspaceId: string | null = ws) =>
  db
    .insert(examDates)
    .values({ id, title: `Exam ${id}`, date: '2026-12-20', workspaceId })
    .returning()
    .all()[0]

const planned = (
  key: string,
  dueAt: string,
  over: { daysBefore?: number; daysLeft?: number; kind?: 'milestone' | 'morning_of' } = {},
) => ({
  key,
  kind: over.kind ?? ('milestone' as const),
  daysBefore: over.daysBefore ?? 7,
  dueAt,
  daysLeft: over.daysLeft ?? 7,
  examTime: null,
})

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-examrem-')), 'a.db') })
  setDb(db)
  date(1)
  date(2)
  date(3, 'ws-2')
  date(4, null)
})

describe('the cadence of a date', () => {
  it('reads the default when nothing was saved for it', () => {
    expect(examRemindersRepo.getExamReminderSettings(1, { db, workspaceId: ws })).toEqual(
      DEFAULT_REMINDER_SETTINGS,
    )
  })

  it('reads back the whole cadence that was saved', () => {
    examRemindersRepo.saveExamReminderSettings(
      1,
      { milestones: [3, 1], morningOf: false, morningTime: '07:30' },
      { db, workspaceId: ws },
    )
    expect(examRemindersRepo.getExamReminderSettings(1, { db, workspaceId: ws })).toEqual({
      milestones: [3, 1],
      morningOf: false,
      morningTime: '07:30',
    })
  })

  it('refuses a milestone the build does not know, and keeps what was stored', () => {
    expect(() =>
      examRemindersRepo.saveExamReminderSettings(
        1,
        { milestones: [5], morningOf: true, morningTime: '08:00' },
        { db, workspaceId: ws },
      ),
    ).toThrow()
    expect(
      examRemindersRepo.getExamReminderSettings(1, { db, workspaceId: ws }).milestones,
    ).toEqual([3, 1])
  })

  it('refuses a clock that is not a wall clock', () => {
    expect(() =>
      examRemindersRepo.saveExamReminderSettings(
        1,
        { milestones: [7], morningOf: true, morningTime: '25:00' },
        { db, workspaceId: ws },
      ),
    ).toThrow()
  })

  it('writes nothing for a date in another workspace', () => {
    examRemindersRepo.saveExamReminderSettings(
      3,
      { milestones: [3], morningOf: true, morningTime: '06:00' },
      { db, workspaceId: ws },
    )
    expect(examRemindersRepo.getExamReminderSettings(3, { db, workspaceId: 'ws-2' })).toEqual(
      DEFAULT_REMINDER_SETTINGS,
    )
  })

  it('counts a date with no workspace as the local workspace', () => {
    examRemindersRepo.saveExamReminderSettings(
      4,
      { milestones: [3], morningOf: true, morningTime: '06:00' },
      { db, workspaceId: 'local' },
    )
    expect(
      examRemindersRepo.getExamReminderSettings(4, { db, workspaceId: 'local' }).milestones,
    ).toEqual([3])
  })
})

describe('the reconcile', () => {
  const opts = { db, workspaceId: ws, now: new Date('2026-12-07T09:00:00.000Z') }

  it('creates the rows the schedule names, all pending', () => {
    const result = examRemindersRepo.reconcileExamReminders(
      { id: 1, title: 'Exam 1', date: '2026-12-20', time: null, zoneId: null },
      [
        planned('milestone-7', '2026-12-13T08:00:00.000Z'),
        planned('milestone-1', '2026-12-19T08:00:00.000Z', { daysBefore: 1, daysLeft: 1 }),
      ],
      opts,
    )
    expect(result).toEqual({ created: 2, moved: 0, cancelled: 0 })
    const rows = examRemindersRepo.listExamReminders(1, opts)
    expect(rows.map((row) => row.reminderKey)).toEqual(['milestone-7', 'milestone-1'])
    expect(rows.every((row) => row.state === 'pending')).toBe(true)
  })

  it('creates nothing the second time it is asked for the same schedule', () => {
    const result = examRemindersRepo.reconcileExamReminders(
      { id: 1, title: 'Exam 1', date: '2026-12-20', time: null, zoneId: null },
      [
        planned('milestone-7', '2026-12-13T08:00:00.000Z'),
        planned('milestone-1', '2026-12-19T08:00:00.000Z', { daysBefore: 1, daysLeft: 1 }),
      ],
      opts,
    )
    expect(result).toEqual({ created: 0, moved: 0, cancelled: 0 })
    expect(examRemindersRepo.listExamReminders(1, opts)).toHaveLength(2)
  })

  it('moves a pending row whose instant changed instead of adding a second one', () => {
    const result = examRemindersRepo.reconcileExamReminders(
      { id: 1, title: 'Exam 1', date: '2026-12-20', time: null, zoneId: null },
      [
        planned('milestone-7', '2026-12-14T08:00:00.000Z'),
        planned('milestone-1', '2026-12-19T08:00:00.000Z', { daysBefore: 1, daysLeft: 1 }),
      ],
      opts,
    )
    expect(result).toEqual({ created: 0, moved: 1, cancelled: 0 })
    const rows = examRemindersRepo.listExamReminders(1, opts)
    expect(rows).toHaveLength(2)
    expect(rows.find((row) => row.reminderKey === 'milestone-7')?.dueAt).toBe(
      '2026-12-14T08:00:00.000Z',
    )
  })

  it('cancels a pending row whose milestone is gone', () => {
    const result = examRemindersRepo.reconcileExamReminders(
      { id: 1, title: 'Exam 1', date: '2026-12-20', time: null, zoneId: null },
      [planned('milestone-1', '2026-12-19T08:00:00.000Z', { daysBefore: 1, daysLeft: 1 })],
      opts,
    )
    expect(result).toEqual({ created: 0, moved: 0, cancelled: 1 })
    expect(examRemindersRepo.listExamReminders(1, opts).map((row) => row.reminderKey)).toEqual([
      'milestone-1',
    ])
  })

  it('leaves a settled row alone, and does not recreate it when the plan drops it', () => {
    const row = examRemindersRepo.listExamReminders(1, opts)[0]
    expect(examRemindersRepo.settleExamReminder(row.id, 'sent', 'delivered', opts)).toBe(true)
    const result = examRemindersRepo.reconcileExamReminders(
      { id: 1, title: 'Exam 1', date: '2026-12-20', time: null, zoneId: null },
      [],
      opts,
    )
    expect(result).toEqual({ created: 0, moved: 0, cancelled: 0 })
    const kept = examRemindersRepo.listExamReminders(1, opts)
    expect(kept).toHaveLength(1)
    expect(kept[0].state).toBe('delivered')
  })

  it('writes nothing for a date in another workspace', () => {
    const result = examRemindersRepo.reconcileExamReminders(
      { id: 3, title: 'Exam 3', date: '2026-12-20', time: null, zoneId: null },
      [planned('milestone-7', '2026-12-13T08:00:00.000Z')],
      opts,
    )
    expect(result).toEqual({ created: 0, moved: 0, cancelled: 0 })
    expect(examRemindersRepo.listExamReminders(3, { db, workspaceId: 'ws-2' })).toHaveLength(0)
  })
})

describe('what is due', () => {
  const opts = { db, workspaceId: ws, now: new Date('2026-12-07T09:00:00.000Z') }

  it('answers a row due exactly now, and nothing that is not due yet', () => {
    examRemindersRepo.reconcileExamReminders(
      { id: 2, title: 'Exam 2', date: '2026-12-20', time: null, zoneId: null },
      [
        planned('milestone-13', '2026-12-07T09:00:00.000Z'),
        planned('milestone-7', '2026-12-13T08:00:00.000Z'),
      ],
      opts,
    )
    const due = examRemindersRepo.listDueExamReminders(Date.parse('2026-12-07T09:00:00.000Z'), opts)
    expect(due.map((row) => row.reminderKey)).toEqual(['milestone-13'])
  })

  it('answers them soonest first across dates', () => {
    const due = examRemindersRepo.listDueExamReminders(Date.parse('2026-12-20T00:00:00.000Z'), opts)
    const times = due.map((row) => row.dueAt)
    expect([...times].sort()).toEqual(times)
  })

  it('leaves a settled row out', () => {
    const row = examRemindersRepo.listDueExamReminders(
      Date.parse('2026-12-20T00:00:00.000Z'),
      opts,
    )[0]
    examRemindersRepo.settleExamReminder(row.id, 'sent', 'delivered', opts)
    const after = examRemindersRepo.listDueExamReminders(
      Date.parse('2026-12-20T00:00:00.000Z'),
      opts,
    )
    expect(after.map((r) => r.id)).not.toContain(row.id)
  })

  it('leaves another workspace out', () => {
    expect(
      examRemindersRepo.listDueExamReminders(Date.parse('2027-01-01T00:00:00.000Z'), {
        db,
        workspaceId: 'ws-2',
      }),
    ).toEqual([])
  })
})

describe('settling', () => {
  const opts = { db, workspaceId: ws, now: new Date('2026-12-07T09:00:00.000Z') }

  it('settles once and reports the second attempt as missed, so nothing fires twice', () => {
    const row = examRemindersRepo.listExamReminders(2, opts).find((r) => r.state === 'pending')
    const id = row?.id as number
    expect(examRemindersRepo.settleExamReminder(id, 'sent', 'delivered', opts)).toBe(true)
    expect(examRemindersRepo.settleExamReminder(id, 'sent', 'delivered', opts)).toBe(false)
  })

  it('records a suppression as its own state', () => {
    // A fresh pending row: the two above are settled, and a settled row is history.
    examRemindersRepo.reconcileExamReminders(
      { id: 2, title: 'Exam 2', date: '2026-12-20', time: null, zoneId: null },
      [planned('milestone-3', '2026-12-17T08:00:00.000Z', { daysBefore: 3, daysLeft: 3 })],
      opts,
    )
    const row = examRemindersRepo.listExamReminders(2, opts).find((r) => r.state === 'pending')
    const id = row?.id as number
    expect(examRemindersRepo.settleExamReminder(id, 'quiet_hours_window', 'suppressed', opts)).toBe(
      true,
    )
    expect(examRemindersRepo.listExamReminders(2, opts).find((r) => r.id === id)?.state).toBe(
      'suppressed',
    )
  })

  it('refuses a row that belongs to another workspace', () => {
    const row = examRemindersRepo.listExamReminders(2, opts)[0]
    expect(
      examRemindersRepo.settleExamReminder(row.id, 'sent', 'delivered', {
        db,
        workspaceId: 'ws-2',
      }),
    ).toBe(false)
  })
})

describe('removing what will never fire', () => {
  const opts = { db, workspaceId: ws, now: new Date('2026-12-07T09:00:00.000Z') }

  it('removes the pending rows of a date and keeps the settled ones as history', () => {
    db.insert(examDates)
      .values({ id: 5, title: 'Exam 5', date: '2026-12-24', workspaceId: ws })
      .run()
    examRemindersRepo.reconcileExamReminders(
      { id: 5, title: 'Exam 5', date: '2026-12-24', time: null, zoneId: null },
      [
        planned('milestone-7', '2026-12-17T08:00:00.000Z'),
        planned('milestone-1', '2026-12-23T08:00:00.000Z', { daysBefore: 1, daysLeft: 1 }),
      ],
      opts,
    )
    const rows = examRemindersRepo.listExamReminders(5, opts)
    expect(rows).toHaveLength(2)
    // One settled row is history and stays; the pending one is what a deletion removes.
    expect(examRemindersRepo.settleExamReminder(rows[0].id, 'sent', 'delivered', opts)).toBe(true)
    expect(examRemindersRepo.cancelExamRemindersForWorkspace(5, opts)).toBe(1)
    const after = examRemindersRepo.listExamReminders(5, opts)
    expect(after).toHaveLength(1)
    expect(after[0].state).toBe('delivered')
  })

  it('removes nothing for a date in another workspace', () => {
    examRemindersRepo.reconcileExamReminders(
      { id: 3, title: 'Exam 3', date: '2026-12-20', time: null, zoneId: null },
      [planned('milestone-7', '2026-12-13T08:00:00.000Z')],
      { db, workspaceId: 'ws-2' },
    )
    expect(examRemindersRepo.cancelExamRemindersForWorkspace(3, opts)).toBe(0)
    expect(examRemindersRepo.listExamReminders(3, { db, workspaceId: 'ws-2' })).toHaveLength(1)
  })

  it('the unscoped cancel removes the pending rows of the date it is given', () => {
    expect(examRemindersRepo.cancelExamRemindersFor(3, { db })).toBe(1)
    expect(examRemindersRepo.listExamReminders(3, { db, workspaceId: 'ws-2' })).toHaveLength(0)
  })
})
