/**
 * Notification center (M4): derive the "needs attention" list from dashboard
 * facts. Distinct from the agenda (things to DO today): notifications are
 * things that would otherwise be MISSED — due reviews, exams approaching, a
 * streak at risk, unfinished lessons. Pure module.
 */
import { AGENDA_HREFS, lessonHref } from './agenda'
import type { NotificationChannelId } from './notification-center'

export type NotificationTone = 'info' | 'warning' | 'danger'

export interface NotificationItem {
  id: string
  tone: NotificationTone
  title: string
  detail?: string
  href: string
  /** Message keys for the title and detail; `title` and `detail` stay as the English fallback. User text (an exam title) has no key. */
  titleKey?: string
  titleParams?: Record<string, string | number>
  detailKey?: string
  detailParams?: Record<string, string | number>
  /** False for an item that must not be hidden: an exam due today or tomorrow. */
  dismissible?: boolean
  /** Days the work has been sitting there, for an unfinished lesson (NTI-132). */
  ageDays?: number
}

export interface NotificationsInput {
  dueCount: number
  /** upcoming exams with days left (soonest first) */
  exams: { title: string; daysLeft: number; id?: number; courseId?: number | null }[]
  /**
   * streak state; lastActiveDate = last day (YYYY-MM-DD) a review happened.
   * `freezes` and `weekendAmulet` are the protections that can still save a missed day
   * (NTI-125): with either available the streak is covered, not lost.
   */
  streak: {
    current: number
    lastActiveDate: string | null
    freezes?: number
    weekendAmulet?: boolean
  }
  /** today's day key (YYYY-MM-DD) — a streak is at risk when lastActive ≠ today */
  today: string
  /** True when `today` is a Saturday or Sunday in the streak's own day bucket (NTI-125). */
  isWeekendDay?: boolean
  /** unfinished lessons; `startedAt` (ISO) is the day the lesson was opened (NTI-132) */
  openLessons: { lessonId: number; title: string; startedAt?: string | null }[]
}

/**
 * How far ahead an exam may reach the bell (NTI-123). Inside the horizon an exam is worth a
 * warning; outside it, a red badge every day for months is noise that trains the learner to
 * ignore the bell. Proposal value, to be settled with the notification-settings owner; the
 * Today open-loop list still shows a farther exam, so nothing is lost.
 */
export const NOTIFICATION_EXAM_HORIZON_DAYS = 14

/**
 * How long an unfinished lesson may sit before its row says how long (NTI-132). Proposal
 * value, not a measured one: the row keeps its place, it just stops pretending to be new.
 */
export const NOTIFICATION_LESSON_AGE_DAYS = 21

/**
 * Which notification channel each derived item belongs to (NTI-152). The bell's own list is
 * in-app, but the one OS reminder it may fire is a delivery, so it must name a channel the
 * user can switch off. Kept next to the derivation so a new item kind has to make this
 * decision too.
 */
export function notificationChannelFor(id: string): NotificationChannelId | null {
  if (id === 'due') return 'review_due'
  if (id === 'streak') return 'streak_saver'
  if (id.startsWith('exam:')) return 'exam_countdown'
  if (id.startsWith('lesson:')) return 'curriculum_nudge'
  return null
}

/** Bidi isolates: a title is shown inside a sentence whose direction it does not control. */
const FSI = '\u2068'
const PDI = '\u2069'

/** Arabic, Hebrew and the other right-to-left scripts, including their presentation forms. */
const RTL_CHARS =
  /[\u0590-\u05FF\u0600-\u06FF\u0700-\u074F\u0750-\u077F\u08A0-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/

const ALREADY_WRAPPED = /^\u2068[\s\S]*\u2069$/

/**
 * Wrap user text that carries right-to-left characters in a first-strong isolate, so an Arabic exam
 * title inside an English sentence cannot reorder the punctuation around it (NTI-162 rule 4).
 *
 * Deliberately narrow: a string with no RTL character is returned byte-identical, so the English
 * output is unchanged for every learner whose titles are Latin, and the call is idempotent, so a
 * title that arrives already isolated is not wrapped twice.
 */
export function isolateBidi(text: string): string {
  if (!text || !RTL_CHARS.test(text) || ALREADY_WRAPPED.test(text)) return text
  return `${FSI}${text}${PDI}`
}

const DAY_MS = 86_400_000

/** Whole days between an ISO instant's day and a YYYY-MM-DD day key, or null. */
function ageInDays(startedAt: string | null | undefined, today: string): number | null {
  if (!startedAt) return null
  const start = Date.parse(startedAt.slice(0, 10) + 'T00:00:00Z')
  const end = Date.parse(today + 'T00:00:00Z')
  if (!Number.isFinite(start) || !Number.isFinite(end)) return null
  return Math.max(0, Math.round((end - start) / DAY_MS))
}

/**
 * Build the notification list — capped, deduped, calm. Empty when there is
 * genuinely nothing that needs attention.
 */
export function buildNotifications(input: NotificationsInput): NotificationItem[] {
  const out: NotificationItem[] = []
  const seen = new Set<string>()
  /** Keeps ids unique so a list key never repeats: a second item with the same id gets `#2`, `#3`. */
  const uniqueId = (id: string): string => {
    let next = id
    for (let n = 2; seen.has(next); n++) next = `${id}#${n}`
    seen.add(next)
    return next
  }

  // A farther exam stays out of the bell but keeps its place in the Today open-loop list.
  const inHorizon = input.exams.filter(
    (e) => !Number.isNaN(e.daysLeft) && e.daysLeft <= NOTIFICATION_EXAM_HORIZON_DAYS,
  )
  for (const exam of inHorizon.slice(0, 2)) {
    out.push({
      id: uniqueId(exam.id === undefined ? `exam:${exam.title}` : `exam:${exam.id}`),
      tone: exam.daysLeft <= 3 ? 'danger' : 'warning',
      // The id below keeps the raw title, so isolating the display never changes a dismissal id.
      title: isolateBidi(exam.title),
      detail: exam.daysLeft === 0 ? 'exam is today' : `in ${exam.daysLeft} day(s)`,
      ...(exam.daysLeft === 0
        ? { detailKey: 'notifications.exam.today' }
        : { detailKey: 'notifications.exam.inDays', detailParams: { n: exam.daysLeft } }),
      dismissible: exam.daysLeft > 1,
      // NTI-124: the exam itself, not just the course. The page reads `exam` and falls
      // back to the course view when the id is absent or unknown.
      href: exam.courseId
        ? `/courses/exam?id=${exam.courseId}${exam.id !== undefined ? `&exam=${exam.id}` : ''}`
        : AGENDA_HREFS.exam,
    })
  }

  if (input.dueCount > 0) {
    out.push({
      id: uniqueId('due'),
      tone: 'info',
      title: `${input.dueCount} card${input.dueCount === 1 ? '' : 's'} due`,
      detail: 'reviews keep the forgetting curve at bay',
      titleKey: 'notifications.due.title',
      titleParams: { n: input.dueCount },
      detailKey: 'notifications.due.detail',
      href: AGENDA_HREFS.review,
    })
  }

  const streakAtRisk =
    input.streak.current > 0 &&
    input.streak.lastActiveDate !== null &&
    input.streak.lastActiveDate !== input.today
  // A weekend amulet covers a missed weekend day, so on a weekend day with the amulet on
  // nothing can be lost today: the row would warn about a day that does not count (NTI-125).
  const amuletCoversToday = input.streak.weekendAmulet === true && input.isWeekendDay === true
  const freezeCoversToday = (input.streak.freezes ?? 0) > 0
  if (streakAtRisk && !amuletCoversToday) {
    const covered = freezeCoversToday
    out.push({
      id: uniqueId('streak'),
      // A covered streak is not attention: the bell badge counts every tone except `info`.
      tone: covered ? 'info' : 'warning',
      title: `${input.streak.current}-day streak at risk`,
      detail: covered ? 'a streak freeze would cover today' : 'one review today keeps it alive',
      titleKey: 'notifications.streak.title',
      titleParams: { n: input.streak.current },
      detailKey: covered ? 'notifications.streak.covered' : 'notifications.streak.detail',
      href: AGENDA_HREFS.review,
    })
  }

  for (const lesson of input.openLessons.slice(0, 2)) {
    const ageDays = ageInDays(lesson.startedAt, input.today)
    const stale = ageDays !== null && ageDays >= NOTIFICATION_LESSON_AGE_DAYS
    out.push({
      id: uniqueId(`lesson:${lesson.lessonId}`),
      tone: 'info',
      title: `Unfinished: ${isolateBidi(lesson.title)}`,
      detail: stale
        ? `paused for ${ageDays} day${ageDays === 1 ? '' : 's'}`
        : 'pick up where you left off',
      titleKey: 'notifications.lesson.title',
      titleParams: { title: isolateBidi(lesson.title) },
      ...(stale
        ? { detailKey: 'notifications.lesson.age', detailParams: { days: ageDays } }
        : { detailKey: 'notifications.lesson.detail' }),
      href: lessonHref(lesson.lessonId),
      ...(ageDays !== null ? { ageDays } : {}),
    })
  }

  return out
}

/** Dismissed item ids for one day. A new day clears them, so an item whose fact still holds comes back. */
export function readDismissed(raw: string | null, today: string): string[] {
  if (!raw) return []
  try {
    const v: unknown = JSON.parse(raw)
    if (typeof v !== 'object' || v === null) return []
    const { day, ids } = v as { day?: unknown; ids?: unknown }
    if (day !== today || !Array.isArray(ids)) return []
    return ids.filter((id): id is string => typeof id === 'string')
  } catch {
    return []
  }
}

export function writeDismissed(ids: readonly string[], today: string): string {
  return JSON.stringify({ day: today, ids: [...new Set(ids)] })
}

/** Items minus the dismissed ones. An item with `dismissible: false` is never hidden. */
export function applyDismissed(
  items: readonly NotificationItem[],
  ids: readonly string[],
): NotificationItem[] {
  const hidden = new Set(ids)
  return items.filter((n) => n.dismissible === false || !hidden.has(n.id))
}
