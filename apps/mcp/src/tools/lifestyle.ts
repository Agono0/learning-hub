/**
 * Lifestyle MCP Tools — Habits, Reflection Journal, and Physiology Telemetry:
 * 1. habit_list: habit loops, current streaks, and automaticity stages.
 * 2. habit_checkin: idempotent daily habit check-ins with streak tracking and canonical XP.
 * 3. journal_write: daily reflection, mood tracking, small wins, gratitude, and worry dump.
 * 4. journal_search: search journal entries by keyword query across text fields.
 * 5. physio_log: sleep, exercise, caffeine, and Yerkes-Dodson arousal telemetry + evidence-based learning advice.
 */
import { z } from 'zod'
import {
  JOURNAL_FIELD_LIMITS,
  PHYSIO_FIELDS,
  PHYSIO_LIMITS,
  PHYSIO_NOTES_MAX_LENGTH,
  dayKey,
  physioDateError,
  validateJournalEntry,
} from '@learning-hub/core'
import {
  checkinHabit,
  getPhysioInsights,
  listHabits,
  journalPrivacyRepo,
  searchJournalEntries,
  upsertJournalEntry,
  upsertPhysioLog,
} from '@learning-hub/db'
import { json, tool, type RegisteredTool } from '../tool-kit'

export const lifestyleTools: RegisteredTool[] = [
  tool(
    'habit_list',
    'List all active (or archived) habits with streak counts, today completion status, and automaticity stages (Lally 2010).',
    {
      includeArchived: z.boolean().optional(),
    },
    (args) => {
      const result = listHabits({ includeArchived: args.includeArchived })
      return json({
        ok: true,
        today: result.today,
        habits: result.habits.map((h) => {
          const logSet = new Set(h.logDates)
          let currentStreak = 0
          let check = new Date(result.today)
          if (!logSet.has(result.today)) {
            check = new Date(check.getTime() - 86_400_000)
          }
          while (logSet.has(check.toISOString().slice(0, 10))) {
            currentStreak++
            check = new Date(check.getTime() - 86_400_000)
          }

          return {
            id: h.id,
            name: h.name,
            cue: h.cue,
            cueType: h.cueType,
            craving: h.craving,
            response: h.response,
            reward: h.reward,
            anchor: h.anchor,
            currentStreak,
            todayDone: h.todayDone,
            stage: h.solidifying.stage,
            totalLoggedDays: h.solidifying.days,
            daysToNextStage: h.solidifying.daysToNext,
            archived: h.archived,
          }
        }),
        stageThresholds: result.stageThresholds,
      })
    },
  ),

  tool(
    'habit_checkin',
    'Check in a habit for today or yesterday (YYYY-MM-DD). Unique per (habitId, date); re-check-in never duplicates rows or double-awards XP, and a date outside today/yesterday is refused.',
    {
      habitId: z.number().int().positive(),
      date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .optional(),
      note: z.string().max(500).optional(),
    },
    (args) => {
      const date = args.date ?? dayKey(new Date(), new Date().getTimezoneOffset())
      const result = checkinHabit({
        habitId: args.habitId,
        date,
        note: args.note ?? null,
      })
      if (result.notFound) {
        return json({ ok: false, error: `Habit #${args.habitId} not found` })
      }
      if (result.outOfWindow) {
        return json({ ok: false, error: 'A check-in can only name today or yesterday' })
      }
      if (result.archived) {
        return json({ ok: false, error: `Habit #${args.habitId} is archived` })
      }
      return json({
        ok: true,
        created: !result.alreadyDone,
        alreadyDone: result.alreadyDone,
        date: result.date,
        xpAwarded: result.xpAwarded,
      })
    },
  ),

  tool(
    'journal_write',
    'Write or update a daily journal entry (mood 1-5, small wins, gratitude, expressive writing worry dump). Idempotent per date.',
    {
      date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .optional(),
      mood: z.number().int().min(1).max(5).optional(),
      smallWins: z.string().max(JOURNAL_FIELD_LIMITS.smallWins).optional(),
      gratitude: z.string().max(JOURNAL_FIELD_LIMITS.gratitude).optional(),
      worryDump: z.string().max(JOURNAL_FIELD_LIMITS.worryDump).optional(),
    },
    (args) => {
      const date = args.date ?? dayKey(new Date(), 0)
      // omitted fields stay as stored; a blank string clears the field
      const trim = (v?: string): string | null | undefined =>
        v === undefined ? undefined : v.trim() === '' ? null : v.trim()
      const entry = {
        mood: args.mood,
        smallWins: trim(args.smallWins),
        gratitude: trim(args.gratitude),
        worryDump: trim(args.worryDump),
      }
      const validation = validateJournalEntry(entry)
      if (!validation.ok)
        return {
          ...json({ ok: false, error: validation.errors.join(' '), errors: validation.errors }),
          isError: true,
        }
      const result = upsertJournalEntry({ date, ...entry })
      return json({
        ok: true,
        created: result.created,
        entry: result.entry,
        xpAwarded: result.xpAwarded,
      })
    },
  ),

  tool(
    'journal_search',
    'Search daily journal entries by keyword query across wins, gratitude, worry dump, and AI insights. Returns nothing while the owner has journal search turned off (the default).',
    {
      q: z.string().min(1),
      from: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .optional(),
      to: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .optional(),
    },
    (args) => {
      // Journal text is left out of search until the person turns it on in Settings > Privacy.
      if (!journalPrivacyRepo.isJournalSearchEnabled()) {
        return json({
          ok: true,
          query: args.q,
          count: 0,
          entries: [],
          searchDisabled: true,
          message: 'Journal search is off. The owner can turn it on in Settings > Privacy.',
        })
      }
      const entries = searchJournalEntries(args.q, { from: args.from, to: args.to })
      return json({
        ok: true,
        query: args.q,
        count: entries.length,
        entries,
      })
    },
  ),

  tool(
    'physio_log',
    'Dual-purpose: record daily physiology metrics (sleep, exercise timing, caffeine cutoff, Yerkes-Dodson arousal) or omit metrics to retrieve recent telemetry. Values are self-reported; out-of-range values and future dates are rejected. Omitted values leave a stored field unchanged; list field names in `clear` to empty them.',
    {
      date: z
        .string()
        .regex(/^\d{4}-\d{2}-\d{2}$/)
        .optional(),
      sleepHours: z
        .number()
        .min(PHYSIO_LIMITS.sleepHours.min)
        .max(PHYSIO_LIMITS.sleepHours.max)
        .optional(),
      sleepQuality: z
        .number()
        .int()
        .min(PHYSIO_LIMITS.sleepQuality.min)
        .max(PHYSIO_LIMITS.sleepQuality.max)
        .optional(),
      exerciseMinutes: z
        .number()
        .int()
        .min(PHYSIO_LIMITS.exerciseMinutes.min)
        .max(PHYSIO_LIMITS.exerciseMinutes.max)
        .optional(),
      exerciseHoursAfterLearning: z
        .number()
        .min(PHYSIO_LIMITS.exerciseHoursAfterLearning.min)
        .max(PHYSIO_LIMITS.exerciseHoursAfterLearning.max)
        .optional(),
      caffeineCutoffHour: z
        .number()
        .int()
        .min(PHYSIO_LIMITS.caffeineCutoffHour.min)
        .max(PHYSIO_LIMITS.caffeineCutoffHour.max)
        .optional(),
      arousal: z
        .number()
        .int()
        .min(PHYSIO_LIMITS.arousal.min)
        .max(PHYSIO_LIMITS.arousal.max)
        .optional(),
      notes: z.string().max(PHYSIO_NOTES_MAX_LENGTH).optional(),
      clear: z.array(z.enum(PHYSIO_FIELDS)).default([]),
    },
    (args) => {
      const hasInputs =
        args.sleepHours !== undefined ||
        args.sleepQuality !== undefined ||
        args.exerciseMinutes !== undefined ||
        args.exerciseHoursAfterLearning !== undefined ||
        args.caffeineCutoffHour !== undefined ||
        args.arousal !== undefined ||
        args.notes !== undefined ||
        args.clear.length > 0

      if (args.date !== undefined) {
        const problem = physioDateError(
          args.date,
          dayKey(new Date(), new Date().getTimezoneOffset()),
        )
        if (problem) return { ...json({ ok: false, error: problem }), isError: true }
      }
      for (const field of args.clear) {
        if (args[field] !== undefined) {
          return {
            ...json({ ok: false, error: `${field} cannot be set and cleared in the same save` }),
            isError: true,
          }
        }
      }

      let saved = null
      if (hasInputs) {
        saved = upsertPhysioLog({
          clear: args.clear,
          date: args.date,
          sleepHours: args.sleepHours,
          sleepQuality: args.sleepQuality,
          exerciseMinutes: args.exerciseMinutes,
          exerciseHoursAfterLearning: args.exerciseHoursAfterLearning,
          caffeineCutoffHour: args.caffeineCutoffHour,
          arousal: args.arousal,
          notes: args.notes,
          // With no date given, file the log under the caller's own calendar day.
          tzOffset: new Date().getTimezoneOffset(),
        })
      }

      const insights = getPhysioInsights({ limit: 14 })
      return json({
        ok: true,
        saved: Boolean(saved),
        log: saved ? saved.log : null,
        insights: insights.insights,
        recentHistory: insights.history.slice(0, 7),
      })
    },
  ),
]
