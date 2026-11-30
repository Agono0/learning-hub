/**
 * Notification center (M4): derive the "needs attention" list from dashboard
 * facts. Distinct from the agenda (things to DO today): notifications are
 * things that would otherwise be MISSED — due reviews, exams approaching, a
 * streak at risk, unfinished lessons. Pure module.
 */
import { AGENDA_HREFS, lessonHref } from './agenda'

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
}

export interface NotificationsInput {
  dueCount: number
  /** upcoming exams with days left (soonest first) */
  exams: { title: string; daysLeft: number; id?: number; courseId?: number | null }[]
  /** streak state; lastActiveDate = last day (YYYY-MM-DD) a review happened */
  streak: { current: number; lastActiveDate: string | null }
  /** today's day key (YYYY-MM-DD) — a streak is at risk when lastActive ≠ today */
  today: string
  /** unfinished lessons */
  openLessons: { lessonId: number; title: string }[]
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

  for (const exam of input.exams.slice(0, 2)) {
    out.push({
      id: uniqueId(exam.id === undefined ? `exam:${exam.title}` : `exam:${exam.id}`),
      tone: exam.daysLeft <= 3 ? 'danger' : 'warning',
      title: exam.title,
      detail: exam.daysLeft === 0 ? 'exam is today' : `in ${exam.daysLeft} day(s)`,
      ...(exam.daysLeft === 0
        ? { detailKey: 'notifications.exam.today' }
        : { detailKey: 'notifications.exam.inDays', detailParams: { n: exam.daysLeft } }),
      dismissible: exam.daysLeft > 1,
      href: exam.courseId ? `/courses/exam?id=${exam.courseId}` : AGENDA_HREFS.exam,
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
  if (streakAtRisk) {
    out.push({
      id: uniqueId('streak'),
      tone: 'warning',
      title: `${input.streak.current}-day streak at risk`,
      detail: 'one review today keeps it alive',
      titleKey: 'notifications.streak.title',
      titleParams: { n: input.streak.current },
      detailKey: 'notifications.streak.detail',
      href: AGENDA_HREFS.review,
    })
  }

  for (const lesson of input.openLessons.slice(0, 2)) {
    out.push({
      id: uniqueId(`lesson:${lesson.lessonId}`),
      tone: 'info',
      title: `Unfinished: ${lesson.title}`,
      detail: 'pick up where you left off',
      titleKey: 'notifications.lesson.title',
      titleParams: { title: lesson.title },
      detailKey: 'notifications.lesson.detail',
      href: lessonHref(lesson.lessonId),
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
