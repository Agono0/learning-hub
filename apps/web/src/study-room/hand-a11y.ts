/**
 * Raised-hand accessibility in a study room (spec 09 page 100, COL-1035).
 *
 * Makes the hand queue usable without a mouse and without relying on colour alone:
 * - the raise action has a keyboard shortcut, ignored while the member is typing (rule 1);
 * - the icon carries a text label, not colour alone (rule 5);
 * - a new hand is announced politely once, and announcements are limited to one per five seconds
 *   (rules 3 and 4, the five-second limit is a proposal in the spec);
 * - the queue is a labelled list that follows the room direction (Arabic and RTL).
 *
 * Pure: no DOM, no timers, no live region. The caller supplies the clock readings and the
 * announcement is written to the page's polite live region by the caller.
 */

export type HandLocale = 'en' | 'ar'

/** Minimum gap between two spoken announcements, in ms (COL-1035 rule 4, proposal). */
export const HAND_ANNOUNCE_MIN_INTERVAL_MS = 5_000

/** Key that raises or lowers the member's own hand. */
export const RAISE_HAND_SHORTCUT_KEY = 'h'

export interface KeyPressLike {
  key: string
  ctrlKey: boolean
  metaKey: boolean
  altKey: boolean
  /** True when the key was pressed inside a text field, so the letter is typed, not a shortcut. */
  targetIsEditable: boolean
}

/** True when a key press should raise or lower the member's own hand. */
export function isRaiseHandShortcut(press: KeyPressLike): boolean {
  if (press.targetIsEditable) return false
  if (press.ctrlKey || press.metaKey || press.altKey) return false
  return press.key.toLowerCase() === RAISE_HAND_SHORTCUT_KEY
}

/** The hand ids in `current` that were not in `previous`, in the order they appear now. */
export function newHandIds(previous: readonly string[], current: readonly string[]): string[] {
  const seen = new Set(previous)
  return current.filter((id) => !seen.has(id))
}

export interface AnnouncementDecision {
  /** True when the pending hands should be spoken now. */
  speak: boolean
  /** Hands still waiting to be spoken after this decision. Empty once spoken. */
  pending: string[]
  /** Local epoch ms of the last spoken announcement after this decision, or null if none yet. */
  lastAnnouncedAt: number | null
}

/**
 * Decides whether the waiting hands are spoken now. A hand that arrives inside the five-second
 * window is held and spoken once the window has passed, so it is announced once and not lost.
 */
export function decideAnnouncement(
  pending: readonly string[],
  lastAnnouncedAt: number | null,
  now: number,
): AnnouncementDecision {
  if (pending.length === 0) {
    return { speak: false, pending: [], lastAnnouncedAt }
  }
  const windowOpen =
    lastAnnouncedAt === null || now - lastAnnouncedAt >= HAND_ANNOUNCE_MIN_INTERVAL_MS
  if (windowOpen) {
    return { speak: true, pending: [], lastAnnouncedAt: now }
  }
  return { speak: false, pending: [...pending], lastAnnouncedAt }
}

/**
 * The local time at which held hands may be spoken, for a caller that wants to schedule the
 * next check. Returns `now` when the window is already open or nothing is waiting.
 */
export function nextAnnouncementAt(
  pendingCount: number,
  lastAnnouncedAt: number | null,
  now: number,
): number {
  if (pendingCount === 0 || lastAnnouncedAt === null) return now
  return Math.max(now, lastAnnouncedAt + HAND_ANNOUNCE_MIN_INTERVAL_MS)
}

/** Copy for the hand controls and announcements, English and Arabic side by side. */
export const HAND_A11Y_COPY = {
  en: {
    raiseLabel: 'Raise hand (press H)',
    lowerLabel: 'Lower hand (press H)',
    queueLabel: 'Raised hands, in the order raised',
    iconText: 'Hand raised',
    announceOne: 'A new hand is raised.',
    announceMany: 'New hands are raised: {n}.',
  },
  ar: {
    raiseLabel: 'رفع اليد (اضغط H)',
    lowerLabel: 'خفض اليد (اضغط H)',
    queueLabel: 'الأيدي المرفوعة، بحسب ترتيب رفعها',
    iconText: 'يد مرفوعة',
    announceOne: 'رُفعت يد جديدة.',
    announceMany: 'عدد الأيدي المرفوعة الجديدة: {n}.',
  },
} as const

/** The text of one announcement. `count` is the number of hands spoken together. */
export function handAnnouncementText(count: number, locale: HandLocale): string {
  const copy = HAND_A11Y_COPY[locale]
  if (count <= 1) return copy.announceOne
  const n = new Intl.NumberFormat(locale === 'ar' ? 'ar' : 'en', { useGrouping: false }).format(
    count,
  )
  return copy.announceMany.replace('{n}', n)
}

/** Text label for the hand icon. The icon never stands alone on colour. */
export function handIconLabel(locale: HandLocale): string {
  return HAND_A11Y_COPY[locale].iconText
}

/** Direction the queue list reads in. Arabic rooms read right to left. */
export function queueDirection(locale: HandLocale): 'ltr' | 'rtl' {
  return locale === 'ar' ? 'rtl' : 'ltr'
}
