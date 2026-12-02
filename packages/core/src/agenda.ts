import { parseDayKey as parsePlatformDayKey } from './time-prefs/zone'

/**
 * Today agenda (M4): merge everything the learner could do next into one
 * prioritized list — exams first (deadlines), then due cards (the daily
 * engine), then unfinished lessons (Zeigarnik), then the supporting loop
 * (focus block, quest, small win). Pure module — the dashboard handler
 * gathers the facts, the page renders the list.
 */

/** Facts the caller gathers (all optional — absent facts produce no items). */
export interface AgendaInput {
  /** cards due right now */
  dueCount: number
  /** exams within their countdown window, soonest first */
  exams: { title: string; daysLeft: number }[]
  /**
   * exam countdown window in whole calendar days: an exam this close ranks
   * first (priority 0); a farther exam stays listed below review (1.5).
   * Defaults to AGENDA_EXAM_WINDOW_DAYS.
   */
  windowDays?: number
  /** lessons started but not completed, most recent first */
  inProgressLessons: { lessonId: number; title: string; courseTitle: string }[]
  /** focus minutes actually completed today */
  focusMinutesToday: number
  /** minutes of focus a "good day" includes (e.g. one Pomodoro) */
  focusTargetMinutes: number
  quest: { title: string; completed: boolean } | null
  /** a small win was journaled today */
  journalDoneToday: boolean
  /**
   * Row kinds the learner skipped for today (AGD-114). Only kinds in
   * `SKIPPABLE_AGENDA_KINDS` are honored: an exam or a due-card row can never
   * be hidden, because hiding it would hide a deadline.
   */
  skippedKinds?: readonly string[]
}

/** One "do this next" row on the dashboard. */
export interface AgendaItem {
  kind: 'exam' | 'review' | 'lesson' | 'focus' | 'quest' | 'journal'
  /** lower = earlier in the list */
  priority: number
  title: string
  detail?: string
  href: string
  /**
   * Message keys for the row text (AGD-115). `title` and `detail` stay filled
   * with the English text so callers that do not translate keep working; a
   * translating caller resolves `titleKey` with `titleParams` instead. A
   * lesson, exam or quest title is user text and travels in the params.
   */
  titleKey: string
  titleParams?: Record<string, string | number>
  detailKey?: string
  detailParams?: Record<string, string | number>
}

/** Row kinds a learner may skip for the day. Exams and due cards are never skippable. */
export const SKIPPABLE_AGENDA_KINDS = ['lesson', 'focus', 'quest', 'journal'] as const
export type SkippableAgendaKind = (typeof SKIPPABLE_AGENDA_KINDS)[number]

export function isSkippableAgendaKind(kind: unknown): kind is SkippableAgendaKind {
  return typeof kind === 'string' && (SKIPPABLE_AGENDA_KINDS as readonly string[]).includes(kind)
}

/**
 * Where each agenda row sends the learner. The notification list uses the same
 * targets (AGD-102), so a fact that appears in both lists links to one place.
 */
export const AGENDA_HREFS = {
  exam: '/courses',
  review: '/review',
  focus: '/focus',
  quest: '/motivation',
  /** The daily entry tab, with the small-wins box focused (JRA-803): a link that says
   * "log a small win" must not land on the Metacognitive Studio. */
  journal: '/journal?tab=daily&focus=smallWins',
} as const

export function lessonHref(lessonId: number): string {
  return `/courses/lesson?id=${lessonId}`
}

export const FOCUS_TARGET_MINUTES = 25

/** Default exam countdown window: an exam this many days out (or fewer) ranks first. */
export const AGENDA_EXAM_WINDOW_DAYS = 7

/**
 * Build today's agenda: prioritized, honest, calm — one row per real
 * commitment, nothing that isn't actually pending.
 */
export function buildAgenda(input: AgendaInput): AgendaItem[] {
  const items: AgendaItem[] = []

  const examWindow = input.windowDays ?? AGENDA_EXAM_WINDOW_DAYS
  for (const exam of input.exams) {
    if (Number.isNaN(exam.daysLeft) || exam.daysLeft < 0) {
      continue
    }
    items.push({
      kind: 'exam',
      priority: exam.daysLeft <= examWindow ? 0 : 1.5,
      title: exam.title,
      detail: exam.daysLeft === 0 ? 'today' : `in ${exam.daysLeft} day(s)`,
      href: AGENDA_HREFS.exam,
      titleKey: 'agenda.row.exam',
      titleParams: { title: exam.title },
      detailKey: exam.daysLeft === 0 ? 'agenda.row.examToday' : 'agenda.row.examDays',
      detailParams: { days: exam.daysLeft },
    })
  }

  if (input.dueCount > 0) {
    items.push({
      kind: 'review',
      priority: 1,
      title: `Review ${input.dueCount} due card${input.dueCount === 1 ? '' : 's'}`,
      href: AGENDA_HREFS.review,
      titleKey: 'agenda.row.review',
      titleParams: { count: input.dueCount },
    })
  }

  for (const lesson of input.inProgressLessons.slice(0, 2)) {
    items.push({
      kind: 'lesson',
      priority: 2,
      title: `Continue: ${lesson.title}`,
      detail: lesson.courseTitle,
      href: lessonHref(lesson.lessonId),
      titleKey: 'agenda.row.lesson',
      titleParams: { title: lesson.title },
    })
  }

  if (input.focusMinutesToday < input.focusTargetMinutes) {
    items.push({
      kind: 'focus',
      priority: 3,
      title: `One focus block (${input.focusTargetMinutes} min)`,
      detail: input.focusMinutesToday > 0 ? `${input.focusMinutesToday} min done today` : undefined,
      href: AGENDA_HREFS.focus,
      titleKey: 'agenda.row.focus',
      titleParams: { minutes: input.focusTargetMinutes },
      ...(input.focusMinutesToday > 0
        ? { detailKey: 'agenda.row.focusDone', detailParams: { minutes: input.focusMinutesToday } }
        : {}),
    })
  }

  if (input.quest && !input.quest.completed) {
    items.push({
      kind: 'quest',
      priority: 4,
      title: input.quest.title ? `Daily quest: ${input.quest.title}` : 'Daily quest',
      href: AGENDA_HREFS.quest,
      ...(input.quest.title
        ? { titleKey: 'agenda.row.quest', titleParams: { title: input.quest.title } }
        : { titleKey: 'agenda.row.questPlain' }),
    })
  }

  if (!input.journalDoneToday) {
    items.push({
      kind: 'journal',
      priority: 5,
      title: 'Log a small win',
      href: AGENDA_HREFS.journal,
      titleKey: 'agenda.row.journal',
    })
  }

  const skipped = new Set((input.skippedKinds ?? []).filter(isSkippableAgendaKind))
  return items
    .filter((i) => !skipped.has(i.kind as SkippableAgendaKind))
    .sort((a, b) => a.priority - b.priority)
}

/**
 * Run one section of a multi-part read (AGD-113). A failure is recorded by
 * name and the fallback is used, so one broken query does not blank the whole
 * dashboard. The caller reports the names so the page can say the data is
 * partial instead of showing a confident empty state.
 */
export async function guardSection<T>(
  name: string,
  run: () => T | Promise<T>,
  fallback: T,
  failures: string[],
): Promise<T> {
  try {
    return await run()
  } catch {
    failures.push(name)
    return fallback
  }
}

const DAY_MS = 86_400_000

/**
 * Day key as UTC milliseconds, NaN when it is not a real calendar date.
 *
 * This used to be a second parser here that only checked `day <= 31`, so `2026-02-31` passed and
 * `Date.UTC` rolled it into 3 March: a typo'd exam date produced a countdown to a day that does not
 * exist. The platform parser rejects it, so this is glue over that one notion rather than a copy of it.
 */
function parseDayKey(key: string): number {
  const p = parsePlatformDayKey(key)
  return p ? Date.UTC(p.year, p.month - 1, p.day) : NaN
}

/**
 * Whole calendar days between two YYYY-MM-DD day keys (UTC, no clock-time
 * drift). Returns NaN when either key is not a valid day key.
 */
export function examDaysLeft(examDate: string, today: string): number {
  return Math.round((parseDayKey(examDate) - parseDayKey(today)) / DAY_MS)
}

/**
 * The agenda label for the daily quest: the first unfinished item with a
 * non-blank label, or '' when nothing is pending (or nothing is labeled).
 */
export function questAgendaLabel(items: { label: string; done: boolean }[]): string {
  for (const item of items) {
    if (!item.done && item.label.trim() !== '') {
      return item.label
    }
  }
  return ''
}
