/**
 * Migration 624 and the reminders repo (slice S9; spec 24.13, 24.53).
 *
 * 624 is applied by hand because the section orchestra registers it at the fold.
 */
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import type { RawSqliteHandle } from '../src/index'
import { createMigrationContext } from '../src/migrations/runner'
import { examDateRemindersMigration } from '../src/migrations/624-exam-date-reminders'

const apply = () => {
  const raw = new Database(':memory:')
  examDateRemindersMigration.up(createMigrationContext(raw as unknown as RawSqliteHandle))
  return raw
}
const columns = (raw: Database.Database, table: string) =>
  (raw.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[]).map((c) => c.name)

describe('migration 624', () => {
  it('has the id the section reserved for it', () => {
    expect(examDateRemindersMigration.id).toBe(624)
  })

  it('creates both tables with the columns the schema declares', () => {
    const raw = apply()
    expect(columns(raw, 'exam_date_reminder_settings')).toEqual(
      expect.arrayContaining(['exam_date_id', 'milestones', 'morning_of', 'morning_time']),
    )
    expect(columns(raw, 'exam_date_reminders')).toEqual(
      expect.arrayContaining([
        'exam_date_id',
        'reminder_key',
        'kind',
        'due_at',
        'days_left',
        'exam_time',
        'state',
        'decision',
      ]),
    )
  })

  it('runs twice without error and keeps its rows', () => {
    const raw = apply()
    raw
      .prepare(
        `INSERT INTO exam_date_reminders (exam_date_id, reminder_key, kind, days_before, due_at, days_left, state, created_at, updated_at)
       VALUES (1, 'milestone-7', 'milestone', 7, '2027-01-01T00:00:00.000Z', 7, 'pending', 'x', 'x')`,
      )
      .run()
    examDateRemindersMigration.up(createMigrationContext(raw as unknown as RawSqliteHandle))
    expect(
      (raw.prepare('SELECT count(*) AS n FROM exam_date_reminders').get() as { n: number }).n,
    ).toBe(1)
  })
})
