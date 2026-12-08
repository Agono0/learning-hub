import {
  evaluateDelivery,
  type DeliveryDecision,
  type NotificationPrefs,
} from '../notification-center'
import { isQuietHours } from '../reminders'

/**
 * Course announcements (spec LMS-192, LMS-193, LMS-195 to LMS-199). Pure rules: who may post, the title and
 * body bounds, the recipient count from current enrolments, and the generated change notice.
 * An announcement is not a conversation: it has no reply, no reaction and one link to the
 * course discussion.
 */

export const ANNOUNCEMENT_TITLE_MAX = 200
export const ANNOUNCEMENT_BODY_MAX = 500

export type CourseRole = 'teacher' | 'co_teacher' | 'learner'

export interface CourseMember {
  userId: string
  role: CourseRole
  /** Co-teachers whose role excludes publishing cannot post. */
  canPublish?: boolean
  enrolled: boolean
  withdrawn: boolean
}

export type AnnouncementError =
  | { code: 'not_allowed' }
  | { code: 'title_required' }
  | { code: 'title_too_long'; max: number }
  | { code: 'body_too_long'; max: number }
  | { code: 'no_recipients'; count: 0 }

export function mayPostAnnouncement(member: CourseMember | undefined): boolean {
  if (!member) return false
  if (member.role === 'teacher') return true
  return member.role === 'co_teacher' && member.canPublish !== false
}

/** Recipients are counted from current enrolments. A withdrawn learner is never counted. */
export function recipientIds(members: CourseMember[]): string[] {
  return members
    .filter((m) => m.role === 'learner' && m.enrolled && !m.withdrawn)
    .map((m) => m.userId)
}

export function validateAnnouncement(
  input: { title: string; body: string },
  author: CourseMember | undefined,
  members: CourseMember[],
): { ok: true; recipients: string[] } | { ok: false; error: AnnouncementError } {
  if (!mayPostAnnouncement(author)) return { ok: false, error: { code: 'not_allowed' } }
  const title = input.title.trim()
  if (title.length === 0) return { ok: false, error: { code: 'title_required' } }
  if ([...title].length > ANNOUNCEMENT_TITLE_MAX) {
    return { ok: false, error: { code: 'title_too_long', max: ANNOUNCEMENT_TITLE_MAX } }
  }
  if ([...input.body].length > ANNOUNCEMENT_BODY_MAX) {
    return { ok: false, error: { code: 'body_too_long', max: ANNOUNCEMENT_BODY_MAX } }
  }
  const recipients = recipientIds(members)
  if (recipients.length === 0) return { ok: false, error: { code: 'no_recipients', count: 0 } }
  return { ok: true, recipients }
}

/** What a rendered announcement offers: no reply, no reaction, one discussion link. */
export function announcementControls(courseId: string): {
  canReply: false
  canReact: false
  discussionLink: string
} {
  return { canReply: false, canReact: false, discussionLink: `/courses/${courseId}/discussion` }
}

export type CourseChangeKind = 'unpublish' | 'archive' | 'material_change'

export interface CourseChangeRecord {
  kind: CourseChangeKind
  courseTitle: string
  /** What changed, taken from the change record, for example "lesson 4 was replaced". */
  summary: string
  /** What the learner loses and what stays, in plain words. */
  loses: string
  stays: string
  /** When the change applies, as an ISO date. */
  effectiveOn: string
  enrolledCount: number
}

const TITLE_PATTERN: Record<CourseChangeKind, string> = {
  unpublish: 'Course unpublished',
  archive: 'Course archived',
  material_change: 'Course content changed',
}

/**
 * Builds the notice from the change record, never from teacher text. A change that affects no
 * enrolled learner makes no announcement. A teacher may add one sentence after the generated part.
 */
export function changeNotice(
  change: CourseChangeRecord,
  teacherSentence?: string,
): { title: string; body: string } | null {
  if (change.enrolledCount === 0) return null
  const generated = `${change.courseTitle}: ${change.summary}. You lose: ${change.loses}. Stays: ${change.stays}. From ${change.effectiveOn}.`
  const extra = teacherSentence?.trim()
  const body = extra ? `${generated} ${extra.split(/(?<=[.!?])\s/)[0]}` : generated
  return { title: TITLE_PATTERN[change.kind], body }
}

const TITLE_PATTERN_AR: Record<CourseChangeKind, string> = {
  unpublish: 'تم إلغاء نشر الدورة',
  archive: 'تمت أرشفة الدورة',
  material_change: 'تغيّر محتوى الدورة',
}

/**
 * The change notice in both languages, from the same fields (LMS-195 Arabic line). The Arabic is
 * built from a template over the same record, not translated after the fact: the record carries
 * the English and Arabic phrases for what changed, what is lost and what stays.
 */
export function changeNoticeBilingual(
  change: CourseChangeRecord & {
    summaryAr: string
    losesAr: string
    staysAr: string
  },
  teacherSentence?: string,
): { title: string; titleAr: string; body: string } | null {
  const en = changeNotice(change, teacherSentence)
  if (!en) return null
  const ar = `${change.courseTitle}: ${change.summaryAr}. ما ستفقده: ${change.losesAr}. ما يبقى: ${change.staysAr}. ابتداءً من ${change.effectiveOn}.`
  return { title: en.title, titleAr: TITLE_PATTERN_AR[change.kind], body: `${en.body}\n${ar}` }
}

/** An announcement cannot be edited after posting; a correction is a second announcement. */
export function canEditAnnouncement(): false {
  return false
}

/* ------------------------------------------------------------------ */
/* LMS-194, LMS-198: delivery, quiet hours and the per-course level.   */
/* ------------------------------------------------------------------ */

/** What a learner may choose per course. `important` lets only important notices through. */
export const ANNOUNCEMENT_LEVELS = ['all', 'important', 'none'] as const
export type AnnouncementLevel = (typeof ANNOUNCEMENT_LEVELS)[number]
export const DEFAULT_ANNOUNCEMENT_LEVEL: AnnouncementLevel = 'all'

export function parseAnnouncementLevel(raw: unknown): AnnouncementLevel | null {
  return (ANNOUNCEMENT_LEVELS as readonly unknown[]).includes(raw)
    ? (raw as AnnouncementLevel)
    : null
}

/**
 * `routine` is an ordinary message, `important` is a teacher's own mark on it, and
 * `material_change` is the generated notice of LMS-195, which changes what the learner was promised.
 */
export const ANNOUNCEMENT_KINDS = ['routine', 'important', 'material_change'] as const
export type AnnouncementKind = (typeof ANNOUNCEMENT_KINDS)[number]

export function parseAnnouncementKind(raw: unknown): AnnouncementKind | null {
  return (ANNOUNCEMENT_KINDS as readonly unknown[]).includes(raw) ? (raw as AnnouncementKind) : null
}

/** Why a notification was or was not sent, beyond the notification center's own decisions. */
export const ANNOUNCEMENT_REASONS = {
  level_none: 'You set this course to no announcement notifications. It is on the course page.',
  level_important: 'You set this course to important announcements only. It is on the course page.',
  material_exception:
    'Sent although this course is set to none: a change to the course changes what you were promised.',
  no_permission:
    'Shown in the app only: notification permission is not granted, so no push was attempted.',
  held: 'Held and sent when the quiet period ends.',
} as const
export type AnnouncementReasonId = keyof typeof ANNOUNCEMENT_REASONS

export interface AnnouncementDeliveryInput {
  kind: AnnouncementKind
  /** The learner's level for this course. */
  level: AnnouncementLevel
  prefs: NotificationPrefs
  now: Date
  /** `Date#getTimezoneOffset()` of the learner: minutes to add to local time to get UTC. */
  tzOffsetMinutes: number
  /** OS notifications already delivered to this person today, for the daily cap. */
  deliveredToday: number
  permission: 'granted' | 'denied' | 'unknown'
}

export interface AnnouncementDelivery {
  /** The notification center's decision for the moment it is finally sent or dropped. */
  decision: DeliveryDecision
  /** One plain sentence for the log, so "why did I not get this" has an answer. */
  reason: string
  reasonId: AnnouncementReasonId | null
  /** Whether a push is attempted. The announcement is on the course page whatever this says. */
  push: boolean
  /** When the push goes out. Equals `now` when nothing holds it, null when it is never sent. */
  deliverAt: Date | null
}

/**
 * The wall clock of a person, as the "HH:MM" the quiet-hours rule reads. A value compared against
 * the stored quiet-hours strings, never shown, so it stays Latin.
 */
export function personHHMM(at: Date, tzOffsetMinutes: number): string {
  const local = new Date(at.getTime() - tzOffsetMinutes * 60_000)
  return `${String(local.getUTCHours()).padStart(2, '0')}:${String(local.getUTCMinutes()).padStart(2, '0')}`
}

/** A Date whose server-local fields read as the person's wall clock, for `evaluateDelivery`. */
function asPersonWallClock(at: Date, tzOffsetMinutes: number): Date {
  const l = new Date(at.getTime() - tzOffsetMinutes * 60_000)
  return new Date(
    l.getUTCFullYear(),
    l.getUTCMonth(),
    l.getUTCDate(),
    l.getUTCHours(),
    l.getUTCMinutes(),
    l.getUTCSeconds(),
  )
}

/** The first instant at or after `from` when the person's clock reads `hhmm`. */
export function nextPersonTime(from: Date, hhmm: string, tzOffsetMinutes: number): Date {
  const [h, m] = hhmm.split(':').map(Number)
  const local = new Date(from.getTime() - tzOffsetMinutes * 60_000)
  const nowMin = local.getUTCHours() * 60 + local.getUTCMinutes()
  const targetMin = (h ?? 0) * 60 + (m ?? 0)
  let delta = (targetMin - nowMin + 1440) % 1440
  const base = Math.floor(from.getTime() / 60_000) * 60_000
  if (delta === 0 && from.getTime() > base) delta = 1440
  return new Date(base + delta * 60_000)
}

/** Does the person's own clock fall inside quiet hours at this instant? */
function inQuiet(prefs: NotificationPrefs, at: Date, tz: number): boolean {
  return (
    prefs.quietHours.enabled &&
    isQuietHours(personHHMM(at, tz), prefs.quietHours.start, prefs.quietHours.end)
  )
}

/**
 * The delivery decision for one learner and one announcement (LMS-194, LMS-198). It runs the
 * notification center's own gate, `evaluateDelivery`, on the learner's wall clock, and adds only
 * what the center does not know: the per-course level and the held time.
 *
 * - Level `none` sends no push and leaves the announcement on the course page. `important` lets an
 *   important announcement and a material-change notice through. A material-change notice is sent
 *   even at `none`, with the exception named in the reason (LMS-198 rule 3).
 * - Quiet hours and do-not-disturb hold the push until they end, in the learner's own day, and it is
 *   sent then rather than dropped. A hold is checked again at its end, so a push that leaves do-not-
 *   disturb inside quiet hours waits for those too.
 * - Without notification permission nothing is pushed and the reason says so.
 */
export function decideAnnouncementDelivery(input: AnnouncementDeliveryInput): AnnouncementDelivery {
  const { kind, level, prefs, now, tzOffsetMinutes: tz } = input
  const material = kind === 'material_change'
  let exception = false
  if (level === 'none' && !material) {
    return {
      decision: 'suppress_channel',
      reason: ANNOUNCEMENT_REASONS.level_none,
      reasonId: 'level_none',
      push: false,
      deliverAt: null,
    }
  }
  if (level === 'none') exception = true
  if (level === 'important' && kind === 'routine') {
    return {
      decision: 'suppress_channel',
      reason: ANNOUNCEMENT_REASONS.level_important,
      reasonId: 'level_important',
      push: false,
      deliverAt: null,
    }
  }
  if (input.permission !== 'granted') {
    return {
      decision: 'suppress_master',
      reason: ANNOUNCEMENT_REASONS.no_permission,
      reasonId: 'no_permission',
      push: false,
      deliverAt: null,
    }
  }

  // Walk forward through do-not-disturb and quiet hours until neither holds. Two passes are
  // enough for one DND window followed by one quiet window; the loop is bounded anyway.
  let at = now
  let held = false
  for (let i = 0; i < 4; i++) {
    const until = prefs.doNotDisturbUntil ? new Date(prefs.doNotDisturbUntil) : null
    if (until && Number.isFinite(until.getTime()) && at < until) {
      at = until
      held = true
      continue
    }
    if (inQuiet(prefs, at, tz)) {
      at = nextPersonTime(at, prefs.quietHours.end, tz)
      held = true
      continue
    }
    break
  }
  const gate = evaluateDelivery(
    'course_announcement',
    { ...prefs, doNotDisturbUntil: null },
    {
      now: asPersonWallClock(at, tz),
      deliveredToday: input.deliveredToday,
    },
  )
  // A held push is judged again at its end; anything the gate still refuses is a real refusal.
  if (gate !== 'deliver') {
    return {
      decision: gate,
      reason: gateReason(gate),
      reasonId: null,
      push: false,
      deliverAt: null,
    }
  }
  return {
    decision: 'deliver',
    reason: exception
      ? ANNOUNCEMENT_REASONS.material_exception
      : held
        ? ANNOUNCEMENT_REASONS.held
        : 'Delivered',
    reasonId: exception ? 'material_exception' : held ? 'held' : null,
    push: true,
    deliverAt: at,
  }
}

function gateReason(decision: DeliveryDecision): string {
  switch (decision) {
    case 'suppress_master':
      return 'Notifications are turned off'
    case 'suppress_channel':
      return 'You turned course announcements off in notification settings'
    case 'suppress_channel_hours':
      return "Outside this channel's allowed hours"
    case 'suppress_cap':
      return 'Daily notification cap reached'
    case 'suppress_quiet_hours':
      return 'Quiet hours (sleep protected)'
    case 'suppress_dnd':
      return 'Do not disturb was active'
    default:
      return 'Delivered'
  }
}

/* ------------------------------------------------------------------ */
/* LMS-196: withdrawal inside a window, then support only.             */
/* ------------------------------------------------------------------ */

/** A teacher may withdraw an announcement posted in error for this long (a proposal in the spec). */
export const ANNOUNCEMENT_WITHDRAW_WINDOW_MS = 24 * 60 * 60 * 1000

export function withdrawalOpen(postedAt: number, now: number): boolean {
  return now - postedAt <= ANNOUNCEMENT_WITHDRAW_WINDOW_MS && now >= postedAt
}

/** The line that replaces a withdrawn body. It never claims a delivered notification is recalled. */
export const WITHDRAWN_LINE_KEY = 'l9.ann.withdrawnLine'
export const NOT_RECALLED_KEY = 'l9.ann.notRecalled'

/* ------------------------------------------------------------------ */
/* LMS-197: what an announcement may not carry.                        */
/* ------------------------------------------------------------------ */

export type ContentWarning = 'email' | 'phone'

const EMAIL_PATTERN = /[^\s@]+@[^\s@]+\.[^\s@]+/u
// Seven or more digits once spaces, dots, dashes and brackets are ignored.
const PHONE_PATTERN = /(?:\+?\d[\s().-]?){7,}/u

/** Warnings the composer shows without blocking: an address or a number that identifies someone. */
export function announcementWarnings(text: string): ContentWarning[] {
  const found: ContentWarning[] = []
  if (EMAIL_PATTERN.test(text)) found.push('email')
  // An ISO date is digits and dashes too, so it is set aside before the number check.
  if (PHONE_PATTERN.test(text.replace(/\d{4}-\d{2}-\d{2}/gu, ' '))) found.push('phone')
  return found
}

/**
 * What the composer offers. Every entry is a thing the spec says is absent: a subset of learners, a
 * mark inserted by a template, an automatic name, an attachment, a saved draft, a read receipt.
 */
export function announcementComposerOffers(): {
  recipientPicker: false
  templateFields: readonly string[]
  autoName: false
  attachments: false
  savedDrafts: false
  readReceipt: false
  acknowledgement: false
} {
  return {
    recipientPicker: false,
    templateFields: [],
    autoName: false,
    attachments: false,
    savedDrafts: false,
    readReceipt: false,
    acknowledgement: false,
  }
}

/* ------------------------------------------------------------------ */
/* LMS-199: delivery is recorded, reading is not.                      */
/* ------------------------------------------------------------------ */

/** Delivery outcomes a teacher sees as counts. The label is always "delivery", never "read". */
export interface DeliveryCounts {
  recipients: number
  sent: number
  held: number
  inAppOnly: number
  suppressed: number
}

/** The names a stored delivery record may carry. Nothing here says opened, seen or read. */
export const DELIVERY_RECORD_FIELDS = [
  'id',
  'announcement_id',
  'user_id',
  'send_no',
  'decision',
  'reason',
  'push',
  'deliver_at',
  'decided_at',
] as const

export function countDeliveries(
  rows: ReadonlyArray<{
    push: boolean
    deliverAt: number | null
    decidedAt: number
    decision: string
  }>,
  recipients: number,
  now: number,
): DeliveryCounts {
  let sent = 0
  let held = 0
  let inAppOnly = 0
  let suppressed = 0
  for (const r of rows) {
    if (r.push && r.deliverAt !== null) {
      if (r.deliverAt > now) held++
      else sent++
    } else if (r.decision === 'suppress_master') inAppOnly++
    else suppressed++
  }
  return { recipients, sent, held, inAppOnly, suppressed }
}
