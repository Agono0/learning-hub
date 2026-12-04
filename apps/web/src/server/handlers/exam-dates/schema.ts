/**
 * Boundary schemas for the exam date and academic calendar routes (rule 5:
 * zod at every boundary). Semantic rules (real calendar days, zones the
 * runtime knows, periods that never overlap) run in the core validators, and
 * both layers run on save.
 */
import { z } from 'zod'

export const examDateDraftSchema = z.object({
  title: z.string().max(160),
  date: z.string().max(10),
  time: z.string().max(5).nullable(),
  zoneId: z.string().max(60).nullable(),
  profileId: z.number().int().positive().nullable(),
  workspaceId: z.string().max(120).nullable(),
  notes: z.string().max(2000),
  weight: z.number().min(0).max(100),
})

export const upsertExamDateSchema = z.object({ draft: examDateDraftSchema })

export const academicPeriodDraftSchema = z.object({
  nameEn: z.string().max(120),
  nameAr: z.string().max(120),
  startDate: z.string().max(10),
  endDate: z.string().max(10),
})

export const academicCalendarDraftSchema = z.object({
  nameEn: z.string().max(120),
  nameAr: z.string().max(120),
  regionTag: z.string().max(60),
  sourceNote: z.string().max(400),
  periods: z.array(academicPeriodDraftSchema).max(60),
})

export const upsertAcademicCalendarSchema = z.object({ draft: academicCalendarDraftSchema })

/** The reminder cadence of one exam date (spec 24.13 ARE-158, 24.53 ARE-426). */
export const reminderSettingsSchema = z.object({
  milestones: z.array(z.number().int().min(1).max(365)).max(8),
  morningOf: z.boolean(),
  morningTime: z.string().max(5),
})

export const upsertReminderSettingsSchema = z.object({ settings: reminderSettingsSchema })
