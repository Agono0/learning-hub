/** Split from schema.ts — // ─── Regional calendars and exam dates (spec 24/06 ARE-080, ARE-081) ─────── */

import { sqliteTable as table, index, integer, text, uniqueIndex } from 'drizzle-orm/sqlite-core'
import type { AcademicPeriodDraft } from '@learning-hub/core/exam-dates'

// ─── Regional calendars and exam dates (spec 24/06 ARE-080, ARE-081) ───────

/**
 * An academic year as data: terms, breaks and exam windows, entered by the
 * learner or shared by a workspace. The app ships no national calendar data
 * (ARE-081 rule 2), so every row here came from a person. `version` matches
 * the newest snapshot in `academic_calendar_versions`, so a plan anchored to
 * a period survives an edit (ARE-081 rule 4).
 */
export const academicCalendars = table('academic_calendars', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  nameEn: text('name_en').notNull(),
  nameAr: text('name_ar').notNull(),
  /** Free text chosen by the author, never an enum (ARE-081 rule 1). */
  regionTag: text('region_tag').notNull().default('any'),
  sourceNote: text('source_note').notNull().default(''),
  version: integer('version').notNull().default(1),
  createdAt: text('created_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
  updatedAt: text('updated_at')
    .notNull()
    .$defaultFn(() => new Date().toISOString()),
})

/** One named period of a calendar, ordered by `position`. */
export const academicPeriods = table(
  'academic_periods',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    calendarId: integer('calendar_id')
      .notNull()
      .references(() => academicCalendars.id, { onDelete: 'cascade' }),
    nameEn: text('name_en').notNull(),
    nameAr: text('name_ar').notNull(),
    /** ISO day keys, inclusive. */
    startDate: text('start_date').notNull(),
    endDate: text('end_date').notNull(),
    position: integer('position').notNull().default(0),
  },
  (t) => [index('academic_periods_calendar_idx').on(t.calendarId)],
)

/** Append-only snapshots: one row per saved version of a calendar (ARE-081 rule 4). */
export const academicCalendarVersions = table(
  'academic_calendar_versions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    calendarId: integer('calendar_id')
      .notNull()
      .references(() => academicCalendars.id, { onDelete: 'cascade' }),
    version: integer('version').notNull(),
    periods: text('periods', { mode: 'json' }).$type<AcademicPeriodDraft[]>().notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('academic_calendar_versions_calendar_version_uq').on(t.calendarId, t.version),
  ],
)
