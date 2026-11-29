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
}

/** One "do this next" row on the dashboard. */
export interface AgendaItem {
  kind: 'exam' | 'review' | 'lesson' | 'focus' | 'quest' | 'journal'
  /** lower = earlier in the list */
  priority: number
  title: string
  detail?: string
  href: string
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
      href: '/courses',
    })
  }

  if (input.dueCount > 0) {
    items.push({
      kind: 'review',
      priority: 1,
      title: `Review ${input.dueCount} due card${input.dueCount === 1 ? '' : 's'}`,
      href: '/review',
    })
  }

  for (const lesson of input.inProgressLessons.slice(0, 2)) {
    items.push({
      kind: 'lesson',
      priority: 2,
      title: `Continue: ${lesson.title}`,
      detail: lesson.courseTitle,
      href: `/courses/lesson?id=${lesson.lessonId}`,
    })
  }

  if (input.focusMinutesToday < input.focusTargetMinutes) {
    items.push({
      kind: 'focus',
      priority: 3,
      title: `One focus block (${input.focusTargetMinutes} min)`,
      detail: input.focusMinutesToday > 0 ? `${input.focusMinutesToday} min done today` : undefined,
      href: '/focus',
    })
  }

  if (input.quest && !input.quest.completed) {
    items.push({
      kind: 'quest',
      priority: 4,
      title: input.quest.title ? `Daily quest: ${input.quest.title}` : 'Daily quest',
      href: '/motivation',
    })
  }

  if (!input.journalDoneToday) {
    items.push({
      kind: 'journal',
      priority: 5,
      title: 'Log a small win',
      href: '/journal',
    })
  }

  return items.sort((a, b) => a.priority - b.priority)
}

const DAY_MS = 86_400_000

function parseDayKey(key: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(key)
  if (!m) {
    return NaN
  }
  const month = Number(m[2])
  const day = Number(m[3])
  if (month < 1 || month > 12 || day < 1 || day > 31) {
    return NaN
  }
  return Date.UTC(Number(m[1]), month - 1, day)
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
