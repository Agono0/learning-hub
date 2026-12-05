import { describe, expect, it } from 'vitest'
import {
  DEFAULT_REMINDER_SETTINGS,
  dueReminders,
  planExamReminders,
  planReminderReconcile,
  reminderNotice,
  validateReminderSettings,
  type ExamReminderTarget,
  type StoredReminder,
} from '../src/exam-dates/reminders'

const target = (over: Partial<ExamReminderTarget> = {}): ExamReminderTarget => ({
  id: 1,
  title: 'Physics',
  date: '2027-03-20',
  time: '09:30',
  zoneId: 'UTC',
  archivedAt: null,
  ...over,
})
const NOW = Date.parse('2027-03-01T00:00:00Z')

describe('exam reminder plan', () => {
  it('creates the default cadence: 7, 1 and the morning of', () => {
    const plan = planExamReminders(target(), DEFAULT_REMINDER_SETTINGS, NOW, 'UTC')
    expect(plan.map((p) => p.key)).toEqual(['milestone-7', 'milestone-1', 'morning-of'])
    expect(plan[0]!.dueAt).toBe('2027-03-13T08:00:00.000Z')
    expect(plan[2]!.examTime).toBe('09:30')
  })

  it('skips a milestone whose moment already passed', () => {
    const plan = planExamReminders(
      target({ date: '2027-03-05' }),
      { milestones: [30, 7, 1], morningOf: false, morningTime: '08:00' },
      NOW,
      'UTC',
    )
    expect(plan.map((p) => p.key)).toEqual(['milestone-1'])
  })

  it('plans nothing for an archived date', () => {
    expect(
      planExamReminders(
        target({ archivedAt: '2027-03-21' }),
        DEFAULT_REMINDER_SETTINGS,
        NOW,
        'UTC',
      ),
    ).toEqual([])
  })

  it('counts in the pinned zone, else the reader zone', () => {
    const pinned = planExamReminders(
      target({ zoneId: 'Africa/Cairo' }),
      DEFAULT_REMINDER_SETTINGS,
      NOW,
      'UTC',
    )
    const reader = planExamReminders(
      target({ zoneId: null }),
      DEFAULT_REMINDER_SETTINGS,
      NOW,
      'Africa/Cairo',
    )
    expect(pinned[0]!.dueAt).toBe(reader[0]!.dueAt)
    expect(pinned[0]!.dueAt).not.toBe('2027-03-13T08:00:00.000Z')
  })

  it('validates milestones and the time', () => {
    expect(
      validateReminderSettings({ milestones: [7, 7], morningOf: true, morningTime: '08:00' }),
    ).toHaveLength(1)
    expect(
      validateReminderSettings({ milestones: [5], morningOf: true, morningTime: '08:00' })[0]!.code,
    ).toBe('milestone_unknown')
    expect(
      validateReminderSettings({ milestones: [7], morningOf: true, morningTime: '25:00' })[0]!.code,
    ).toBe('time_invalid')
    expect(
      validateReminderSettings({ milestones: [30, 1], morningOf: false, morningTime: '07:15' }),
    ).toEqual([])
  })
})

describe('reconcile', () => {
  const stored = (
    over: Partial<StoredReminder> & { id: number; reminderKey: string },
  ): StoredReminder => ({
    dueAt: '2027-03-13T08:00:00.000Z',
    state: 'pending',
    ...over,
  })

  it('moves pending rows when the date moves', () => {
    const moved = planExamReminders(
      target({ date: '2027-03-25' }),
      DEFAULT_REMINDER_SETTINGS,
      NOW,
      'UTC',
    )
    const plan = planReminderReconcile(moved, [
      stored({ id: 1, reminderKey: 'milestone-7' }),
      stored({ id: 2, reminderKey: 'milestone-1', dueAt: '2027-03-19T08:00:00.000Z' }),
      stored({ id: 3, reminderKey: 'morning-of', dueAt: '2027-03-20T08:00:00.000Z' }),
    ])
    expect(plan.move.map((m) => m.id).sort()).toEqual([1, 2, 3])
    expect(plan.create).toEqual([])
    expect(plan.cancelIds).toEqual([])
  })

  it('cancels a removed milestone but never touches settled rows', () => {
    const desired = planExamReminders(
      target(),
      { milestones: [1], morningOf: false, morningTime: '08:00' },
      NOW,
      'UTC',
    )
    const plan = planReminderReconcile(desired, [
      stored({ id: 1, reminderKey: 'milestone-7' }),
      stored({ id: 2, reminderKey: 'milestone-1', dueAt: desired[0]!.dueAt, state: 'delivered' }),
    ])
    expect(plan.cancelIds).toEqual([1])
    expect(plan.move).toEqual([])
    expect(plan.create).toEqual([])
  })

  it('cancels everything when the exam is archived (deleted exam never fires)', () => {
    const plan = planReminderReconcile(
      [],
      [stored({ id: 1, reminderKey: 'milestone-7' }), stored({ id: 2, reminderKey: 'morning-of' })],
    )
    expect(plan.cancelIds).toEqual([1, 2])
  })
})

describe('due and notice', () => {
  it('returns only pending rows whose moment came', () => {
    const rows: StoredReminder[] = [
      { id: 1, reminderKey: 'a', dueAt: '2027-03-01T00:00:00.000Z', state: 'pending' },
      { id: 2, reminderKey: 'b', dueAt: '2027-03-09T00:00:00.000Z', state: 'pending' },
      { id: 3, reminderKey: 'c', dueAt: '2027-02-01T00:00:00.000Z', state: 'delivered' },
    ]
    expect(dueReminders(rows, Date.parse('2027-03-02T00:00:00Z')).map((r) => r.id)).toEqual([1])
  })

  it('names the exam and days left; morning-of names the clock', () => {
    expect(
      reminderNotice(
        { kind: 'milestone', daysLeft: 1, examTime: null, dueAt: '2027-03-19T08:00:00.000Z' },
        'Physics',
      ).title,
    ).toBe('Physics in 1 day')
    expect(
      reminderNotice({ kind: 'morning_of', daysLeft: 0, examTime: '09:30', dueAt: 'x' }, 'Physics')
        .body,
    ).toContain('09:30')
  })
})
