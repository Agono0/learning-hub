/**
 * Exam dates and academic calendars: migrations 200 and 201 and the repo
 * (spec 24/06 ARE-080 to ARE-082). Runs on a real SQLite file so the altered
 * table, the new tables and the version snapshots are exercised together.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import { examDates } from '../src/schema'
import type { AcademicCalendarDraft, ExamDateDraft } from '@learning-hub/core/exam-dates'
import { en as tipsEn } from '../../core/src/i18n/catalogs/lanes/onboarding-tips-S6-G'

const laterLabel = tipsEn['tips.skip.later']

const WORKSPACE = 'local'
const dateOptions = { workspaceId: WORKSPACE }

const dateDraft = (over: Partial<ExamDateDraft> = {}): ExamDateDraft => ({
  title: 'Arabic paper 1',
  date: '2026-12-20',
  time: null,
  zoneId: null,
  profileId: null,
  notes: '',
  weight: 1,
  ...over,
})

const calendarDraft = (over: Partial<AcademicCalendarDraft> = {}): AcademicCalendarDraft => ({
  nameEn: 'School year',
  nameAr: 'العام الدراسي',
  regionTag: 'any',
  sourceNote: 'Entered by hand.',
  periods: [
    { nameEn: 'Term 1', nameAr: 'الفصل الأول', startDate: '2026-09-01', endDate: '2026-12-31' },
    { nameEn: 'Term 2', nameAr: 'الفصل الثاني', startDate: '2027-01-15', endDate: '2027-06-01' },
  ],
  ...over,
})

async function setup() {
  const { initDb } = await import('../src/index')
  return initDb({ path: join(mkdtempSync(join(tmpdir(), 'examdates-')), 'db.sqlite') })
}

describe('migration 200', () => {
  it('adds the exam date columns and is idempotent', async () => {
    const { createMigrationContext } = await import('../src/migrations/runner')
    const { examDatesMigration } = await import('../src/migrations/200-exam-dates')
    const db = await setup()
    const ctx = createMigrationContext(db.$client)
    examDatesMigration.up(ctx)
    examDatesMigration.up(ctx)
    for (const column of [
      'time',
      'zone_id',
      'profile_id',
      'workspace_id',
      'notes',
      'weight',
      'archived_at',
    ]) {
      expect(ctx.hasColumn('exam_dates', column), column).toBe(true)
    }
    // A pre-24/06 row keeps reading as an untimed, unlinked date.
    db.$client.exec(
      "INSERT INTO exam_dates (title, date, created_at) VALUES ('Old row', '2026-12-01', '2026-11-01T00:00:00.000Z')",
    )
    const { examDatesRepo } = await import('../src/repos')
    const row = examDatesRepo
      .listExamDates({ db, ...dateOptions })
      .find((d) => d.title === 'Old row')
    expect(row).toMatchObject({ time: null, zoneId: null, profileId: null, weight: 1, notes: '' })
  })
})

describe('migration 201', () => {
  it('creates the three calendar tables and is idempotent', async () => {
    const { createMigrationContext } = await import('../src/migrations/runner')
    const { academicCalendarsMigration } = await import('../src/migrations/201-academic-calendars')
    const db = await setup()
    const ctx = createMigrationContext(db.$client)
    academicCalendarsMigration.up(ctx)
    academicCalendarsMigration.up(ctx)
    for (const table of ['academic_calendars', 'academic_periods', 'academic_calendar_versions']) {
      expect(ctx.hasTable(table), table).toBe(true)
    }
  })
})

describe('exam date repo (ARE-080)', () => {
  it('creates, updates, lists ascending and deletes', async () => {
    const db = await setup()
    const { examDatesRepo } = await import('../src/repos')
    const later = examDatesRepo.createExamDate(
      dateDraft({ title: laterLabel, date: '2027-01-10' }),
      {
        db,
        ...dateOptions,
      },
    )
    const sooner = examDatesRepo.createExamDate(
      dateDraft({ title: 'Sooner', date: '2026-12-05', time: '09:00', zoneId: 'Africa/Cairo' }),
      { db, ...dateOptions },
    )
    expect(examDatesRepo.listExamDates({ db, ...dateOptions }).map((d) => d.title)).toEqual([
      'Sooner',
      laterLabel,
    ])
    const updated = examDatesRepo.updateExamDate(sooner.id, dateDraft({ title: 'Sooner v2' }), {
      db,
      ...dateOptions,
    })
    expect(updated?.title).toBe('Sooner v2')
    expect(examDatesRepo.getExamDate(later.id, { db, ...dateOptions })?.date).toBe('2027-01-10')
    expect(examDatesRepo.deleteExamDate(later.id, { db, ...dateOptions })).toBe(true)
    expect(examDatesRepo.getExamDate(later.id, { db, ...dateOptions })).toBeNull()
  })

  it('rejects an invalid draft', async () => {
    const db = await setup()
    const { examDatesRepo } = await import('../src/repos')
    expect(() =>
      examDatesRepo.createExamDate(dateDraft({ date: '2026-13-40' }), { db, ...dateOptions }),
    ).toThrow()
  })

  it('archives dates whose day passed, keeping the row (ARE-082 rule 4)', async () => {
    const db = await setup()
    const { examDatesRepo } = await import('../src/repos')
    const past = examDatesRepo.createExamDate(dateDraft({ date: '2026-11-01' }), {
      db,
      ...dateOptions,
    })
    examDatesRepo.createExamDate(dateDraft({ title: 'Future', date: '2027-05-01' }), {
      db,
      ...dateOptions,
    })
    const moved = examDatesRepo.archivePassedExamDates('2026-12-01', { db, ...dateOptions })
    expect(moved).toEqual([past.id])
    // Active list hides it; includeArchived keeps the row.
    expect(examDatesRepo.listExamDates({ db, ...dateOptions }).map((d) => d.title)).toEqual([
      'Future',
    ])
    expect(examDatesRepo.listExamDates({ db, includeArchived: true, ...dateOptions })).toHaveLength(
      2,
    )
    // Idempotent: nothing moves twice.
    expect(examDatesRepo.archivePassedExamDates('2026-12-01', { db, ...dateOptions })).toEqual([])
  })
})

describe('academic calendar repo (ARE-081)', () => {
  it('creates a calendar with its periods and a v1 snapshot', async () => {
    const db = await setup()
    const { examDatesRepo } = await import('../src/repos')
    const created = examDatesRepo.createAcademicCalendar(calendarDraft(), { db })
    expect(created.calendar.version).toBe(1)
    expect(created.periods.map((p) => p.nameEn)).toEqual(['Term 1', 'Term 2'])
    const versions = examDatesRepo.listAcademicCalendarVersions(created.calendar.id, { db })
    expect(versions).toHaveLength(1)
    expect(versions[0]!.periods).toHaveLength(2)
  })

  it('bumps the version and snapshots on update, so a plan survives edits (rule 4)', async () => {
    const db = await setup()
    const { examDatesRepo } = await import('../src/repos')
    const created = examDatesRepo.createAcademicCalendar(calendarDraft(), { db })
    const updated = examDatesRepo.updateAcademicCalendar(
      created.calendar.id,
      calendarDraft({
        periods: [
          {
            nameEn: 'Term 1',
            nameAr: 'الفصل الأول',
            startDate: '2026-09-01',
            endDate: '2026-12-20',
          },
          {
            nameEn: 'Break',
            nameAr: 'إجازة',
            startDate: '2026-12-21',
            endDate: '2027-01-05',
          },
          {
            nameEn: 'Term 2',
            nameAr: 'الفصل الثاني',
            startDate: '2027-01-15',
            endDate: '2027-06-01',
          },
        ],
      }),
      { db },
    )
    expect(updated?.calendar.version).toBe(2)
    expect(updated?.periods.map((p) => p.nameEn)).toEqual(['Term 1', 'Break', 'Term 2'])
    const versions = examDatesRepo.listAcademicCalendarVersions(created.calendar.id, { db })
    expect(versions.map((v) => v.version)).toEqual([2, 1])
    // v1 still reads exactly as it was when a plan anchored to it.
    expect(versions[1]!.periods.map((p) => p.nameEn)).toEqual(['Term 1', 'Term 2'])
  })

  it('rejects overlapping periods through the validator', async () => {
    const db = await setup()
    const { examDatesRepo } = await import('../src/repos')
    expect(() =>
      examDatesRepo.createAcademicCalendar(
        calendarDraft({
          periods: [
            { nameEn: 'A', nameAr: '', startDate: '2026-09-01', endDate: '2027-01-10' },
            { nameEn: 'B', nameAr: '', startDate: '2027-01-01', endDate: '2027-06-01' },
          ],
        }),
        { db },
      ),
    ).toThrow()
  })

  it('deletes a calendar with its periods and versions', async () => {
    const db = await setup()
    const { examDatesRepo } = await import('../src/repos')
    const created = examDatesRepo.createAcademicCalendar(calendarDraft(), { db })
    expect(examDatesRepo.deleteAcademicCalendar(created.calendar.id, { db })).toBe(true)
    expect(examDatesRepo.getAcademicCalendar(created.calendar.id, { db })).toBeNull()
    expect(examDatesRepo.listAcademicCalendarVersions(created.calendar.id, { db })).toEqual([])
  })
})

/**
 * ARE-080 rule 3: the shared-date read. It has no caller yet (the function carries the note), so
 * this pins what it does today, not what a route should do with it: every row that carries a
 * workspace, from every workspace, and nothing unshared. A future caller that needs it scoped has
 * to change these tests on purpose.
 */
describe('listSharedExamDates (ARE-080 rule 3)', () => {
  it('returns shared dates from every workspace and leaves unshared ones out', async () => {
    const db = await setup()
    const { examDatesRepo } = await import('../src/repos')
    // The workspace a date belongs to comes from the options, not the draft: `createExamDate`
    // writes `opts.workspaceId` over whatever the draft carries, so a draft field here would be
    // silently dropped and every row would land unscoped.
    examDatesRepo.createExamDate(dateDraft({ title: 'Our school' }), { db, workspaceId: 'ws-own' })
    examDatesRepo.createExamDate(dateDraft({ title: 'Another school', date: '2026-12-22' }), {
      db,
      workspaceId: 'ws-other',
    })
    const kept = examDatesRepo.createExamDate(
      dateDraft({ title: 'Kept private', date: '2026-12-24' }),
      {
        db,
        workspaceId: 'ws-own',
      },
    )
    // An unshared row is one no workspace owns. The repo cannot create one - every write names a
    // workspace - so this is the row a build older than the tenancy column left behind.
    db.$client.prepare('UPDATE exam_dates SET workspace_id = NULL WHERE id = ?').run(kept.id)
    expect(examDatesRepo.listSharedExamDates({ db }).map((d) => d.title)).toEqual([
      'Our school',
      'Another school',
    ])
  })

  it('takes no workspace argument, so nothing can scope it to a caller', async () => {
    const { examDatesRepo } = await import('../src/repos')
    // A required first parameter would make this 1. Today the only parameter is the optional opts,
    // which names a db and a clock and nothing about who is asking.
    expect(examDatesRepo.listSharedExamDates.length).toBe(0)
  })
})
