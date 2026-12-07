/**
 * Habits, Journal, and Physio CLI commands.
 */
import { FlagError, numFlag, optNumFlag } from '../flags'
import { type RegisteredCommand } from './registry'
import {
  PHYSIO_FIELDS,
  PHYSIO_LIMITS,
  PHYSIO_NOTES_MAX_LENGTH,
  physioDateError,
  type PhysioField,
} from '@learning-hub/core/physio'
import { dayKey } from '@learning-hub/core/streaks'
import { validateJournalEntry } from '@learning-hub/core/journal'
import { checkinHabit, listHabits } from '@learning-hub/db/repos/habits'
import {
  getJournalEntry,
  listJournalEntries,
  upsertJournalEntry,
} from '@learning-hub/db/repos/journal'
import { getPhysioInsights, upsertPhysioLog } from '@learning-hub/db/repos/physio'

function parseFlag(args: string[], flag: string): string | undefined {
  const idx = args.indexOf(flag)
  if (idx !== -1 && idx + 1 < args.length) {
    return args[idx + 1]
  }
  return undefined
}

export function habitsCommand(args: string[]): void {
  const sub = args[0] || 'list'
  if (sub === 'list') {
    const includeArchived = args.includes('--archived')
    const { habits, today } = listHabits({ includeArchived })
    if (habits.length === 0) {
      console.log('No habits found. Create habits in the web app.')
      return
    }
    const lines = habits.map((h) => {
      const status = h.todayDone ? '✓' : '·'
      const stage = `[${h.solidifying.stage}]`
      const logSet = new Set(h.logDates)
      let currentStreak = 0
      let check = new Date(today)
      if (!logSet.has(today)) {
        check = new Date(check.getTime() - 86_400_000)
      }
      while (logSet.has(check.toISOString().slice(0, 10))) {
        currentStreak++
        check = new Date(check.getTime() - 86_400_000)
      }
      return `  #${h.id} ${h.name.padEnd(25)} streak: ${String(currentStreak).padStart(2)}d ${status} ${stage}`
    })
    console.log(`Habits (${today}):\n${lines.join('\n')}`)
    return
  }

  if (sub === 'checkin') {
    const id = Number(args[1])
    if (!Number.isInteger(id) || id <= 0) {
      console.error('Usage: learning-hub habits checkin <id> [--date YYYY-MM-DD] [--note "note"]')
      process.exitCode = 1
      return
    }
    const date = parseFlag(args, '--date') ?? dayKey(new Date(), new Date().getTimezoneOffset())
    const note = parseFlag(args, '--note')
    const res = checkinHabit({ habitId: id, date, note })
    if (res.notFound) {
      console.error(`✖ Habit #${id} not found.`)
      process.exitCode = 1
      return
    }
    if (res.outOfWindow) {
      console.error('✖ A check-in can only name today or yesterday.')
      process.exitCode = 1
      return
    }
    if (res.archived) {
      console.error(`✖ Habit #${id} is archived.`)
      process.exitCode = 1
      return
    }
    if (res.alreadyDone) {
      console.log(`ℹ Habit #${id} already checked in for ${date}.`)
    } else {
      console.log(`✔ Checked in habit #${id} for ${date} (+${res.xpAwarded} XP).`)
    }
    return
  }

  if (sub === 'history') {
    const id = Number(args[1])
    if (!Number.isInteger(id) || id <= 0) {
      console.error('Usage: learning-hub habits history <id> [--days N]')
      process.exitCode = 1
      return
    }
    const days = numFlag(parseFlag(args, '--days'), '--days', 14)
    const { habits } = listHabits({ includeArchived: true })
    const habit = habits.find((h) => h.id === id)
    if (!habit) {
      console.error(`✖ Habit #${id} not found.`)
      process.exitCode = 1
      return
    }
    const now = new Date()
    const historyLines: string[] = []
    for (let i = days - 1; i >= 0; i--) {
      const d = dayKey(new Date(now.getTime() - i * 86_400_000), 0)
      const done = habit.logDates.includes(d)
      historyLines.push(`  ${d}: ${done ? '✓ completed' : '· missed'}`)
    }
    console.log(`History for "${habit.name}" (last ${days} days):\n${historyLines.join('\n')}`)
    return
  }

  console.log(
    'Usage: learning-hub habits [list [--archived] | checkin <id> [--date YYYY-MM-DD] | history <id> [--days N]]',
  )
}

export function journalCommand(args: string[]): void {
  const sub = args[0] || 'show'
  if (sub === 'write') {
    const date = parseFlag(args, '--date') ?? dayKey(new Date(), 0)
    const moodStr = parseFlag(args, '--mood')
    const mood = optNumFlag(moodStr, '--mood', { int: true, min: 1, max: 5 })
    // omitted flags leave the stored field alone; a blank value clears it
    const trim = (v?: string): string | null | undefined =>
      v === undefined ? undefined : v.trim() === '' ? null : v.trim()
    const smallWins = trim(parseFlag(args, '--wins'))
    const gratitude = trim(parseFlag(args, '--gratitude'))
    const worryDump = trim(parseFlag(args, '--worry'))

    const validation = validateJournalEntry({ mood, smallWins, gratitude, worryDump })
    if (!validation.ok) throw new FlagError(validation.errors.join(' '))

    const res = upsertJournalEntry({
      date,
      mood,
      smallWins,
      gratitude,
      worryDump,
    })
    console.log(
      `✔ Journal entry saved for ${date} (mood: ${res.entry.mood ?? 'none'}, +${res.xpAwarded} XP).`,
    )
    return
  }

  if (sub === 'show') {
    // Today and "the last week" are the reader's local days (spec 33.07 JRA-704), not UTC days.
    const localOffset = new Date().getTimezoneOffset()
    const target = args[1] || dayKey(new Date(), localOffset)
    if (target === 'week') {
      const to = dayKey(new Date(), localOffset)
      // Seven local days: today and the six before it, counted on calendar dates so DST cannot shift them.
      const from = dayKey(new Date(Date.parse(`${to}T00:00:00Z`) - 6 * 86_400_000), 0)
      const entries = listJournalEntries({ from, to })
      if (entries.length === 0) {
        console.log(`No journal entries between ${from} and ${to}.`)
        return
      }
      for (const e of entries) {
        console.log(`\n--- ${e.date} (mood: ${e.mood ?? '-'}) ---`)
        if (e.smallWins) console.log(`  Wins: ${e.smallWins}`)
        if (e.gratitude) console.log(`  Gratitude: ${e.gratitude}`)
        if (e.worryDump) console.log(`  Worry dump: ${e.worryDump}`)
      }
      return
    }

    const entry = getJournalEntry(target)
    if (!entry) {
      console.log(`No journal entry found for ${target}.`)
      return
    }
    console.log(`Journal entry for ${entry.date} (mood: ${entry.mood ?? '-'}):`)
    if (entry.smallWins) console.log(`  Wins: ${entry.smallWins}`)
    if (entry.gratitude) console.log(`  Gratitude: ${entry.gratitude}`)
    if (entry.worryDump) console.log(`  Worry dump: ${entry.worryDump}`)
    if (entry.aiInsight) console.log(`  Insight: ${entry.aiInsight}`)
    return
  }

  console.log(
    'Usage: learning-hub journal [write [--date YYYY-MM-DD] [--mood 1-5] [--wins ...] [--gratitude ...] [--worry ...] | show [date|week]]',
  )
}

/** CLI flag name for each clearable field, used by `--clear`. */
const PHYSIO_CLEAR_NAMES: Record<string, PhysioField> = {
  sleep: 'sleepHours',
  quality: 'sleepQuality',
  exercise: 'exerciseMinutes',
  'exercise-hours': 'exerciseHoursAfterLearning',
  cutoff: 'caffeineCutoffHour',
  arousal: 'arousal',
  notes: 'notes',
}

export function physioCommand(args: string[]): void {
  const date = parseFlag(args, '--date')
  const sleepStr = parseFlag(args, '--sleep')
  const qualityStr = parseFlag(args, '--quality')
  const exerciseStr = parseFlag(args, '--exercise')
  const exerciseHoursStr = parseFlag(args, '--exercise-hours')
  const cutoffStr = parseFlag(args, '--cutoff')
  const arousalStr = parseFlag(args, '--arousal')
  const notesStr = parseFlag(args, '--notes')
  const clearStr = parseFlag(args, '--clear')

  const L = PHYSIO_LIMITS
  // Parse every flag first so a bad value stops the command before anything is written.
  const sleepHours = optNumFlag(sleepStr, '--sleep', {
    min: L.sleepHours.min,
    max: L.sleepHours.max,
  })
  const sleepQuality = optNumFlag(qualityStr, '--quality', {
    int: true,
    min: L.sleepQuality.min,
    max: L.sleepQuality.max,
  })
  const exerciseMinutes = optNumFlag(exerciseStr, '--exercise', {
    int: true,
    min: L.exerciseMinutes.min,
    max: L.exerciseMinutes.max,
  })
  const exerciseHoursAfterLearning = optNumFlag(exerciseHoursStr, '--exercise-hours', {
    min: L.exerciseHoursAfterLearning.min,
    max: L.exerciseHoursAfterLearning.max,
  })
  const caffeineCutoffHour = optNumFlag(cutoffStr, '--cutoff', {
    int: true,
    min: L.caffeineCutoffHour.min,
    max: L.caffeineCutoffHour.max,
  })
  const arousal = optNumFlag(arousalStr, '--arousal', {
    int: true,
    min: L.arousal.min,
    max: L.arousal.max,
  })
  if (notesStr !== undefined && notesStr.length > PHYSIO_NOTES_MAX_LENGTH) {
    throw new FlagError(`--notes must be at most ${PHYSIO_NOTES_MAX_LENGTH} characters`)
  }
  if (date !== undefined) {
    const problem = physioDateError(date, dayKey(new Date(), new Date().getTimezoneOffset()))
    if (problem) throw new FlagError(`--date: ${problem}`)
  }
  const clear: PhysioField[] = []
  for (const name of (clearStr ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)) {
    const field = PHYSIO_CLEAR_NAMES[name]
    if (!field || !PHYSIO_FIELDS.includes(field)) {
      throw new FlagError(
        `--clear: unknown field "${name}" (use ${Object.keys(PHYSIO_CLEAR_NAMES).join(', ')})`,
      )
    }
    clear.push(field)
  }
  const given: Record<PhysioField, unknown> = {
    sleepHours,
    sleepQuality,
    exerciseMinutes,
    exerciseHoursAfterLearning,
    caffeineCutoffHour,
    arousal,
    notes: notesStr?.trim() ? notesStr : undefined,
  }
  for (const field of clear) {
    if (given[field] !== undefined) {
      throw new FlagError(`--clear: ${field} cannot be set and cleared in the same command`)
    }
  }

  const hasValues = Object.values(given).some((v) => v !== undefined) || clear.length > 0
  if (hasValues) {
    upsertPhysioLog({
      date,
      sleepHours,
      sleepQuality,
      exerciseMinutes,
      exerciseHoursAfterLearning,
      caffeineCutoffHour,
      arousal,
      notes: notesStr,
      clear,
      // With no --date, file the log under the caller's own calendar day.
      tzOffset: new Date().getTimezoneOffset(),
    })
    console.log(`✔ Recorded physiology telemetry.`)
  } else if (date !== undefined) {
    console.log('Nothing to record: --date needs at least one metric flag.')
  }

  const { insights, history } = getPhysioInsights({ limit: 7 })
  const latest = history[0]

  console.log('--- Physiology & Retention Telemetry ---')
  if (latest) {
    console.log(
      `Latest log (${latest.date}): sleep: ${latest.sleepHours ?? '-'}h (quality: ${latest.sleepQuality ?? '-'}/5), exercise: ${latest.exerciseMinutes ?? '-'}m, arousal: ${latest.arousal ?? '-'}/10`,
    )
  }
  console.log(`Yerkes-Dodson zone: ${insights.arousal.zone} — ${insights.arousal.advice}`)
  if (insights.exercise.nudge) {
    console.log(`Exercise nudge: ${insights.exercise.nudge}`)
  }
}

export const habitsCommands: RegisteredCommand[] = [
  {
    name: 'habits',
    description: 'habit loops, streaks, and check-ins',
    usage: '[list|checkin|history]',
    run: (runArgs) => habitsCommand(runArgs),
  },
]

export const journalCommands: RegisteredCommand[] = [
  {
    name: 'journal',
    description: 'daily reflection journal and mood tracking',
    usage: '[write|show]',
    run: (runArgs) => journalCommand(runArgs),
  },
]

export const physioCommands: RegisteredCommand[] = [
  {
    name: 'physio',
    description: 'physiology metrics and learning advice',
    usage: '[--sleep N --exercise N ...]',
    run: (runArgs) => physioCommand(runArgs),
  },
]
