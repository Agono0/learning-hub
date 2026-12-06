/**
 * Course announcements (spec LMS-192, LMS-193, LMS-194, LMS-196, LMS-198, LMS-199). The rules live in
 * `@learning-hub/core/courses`; this file counts the enrolled learners now, writes the row, asks the
 * notification center what to do for each learner, and reads the live list.
 *
 * A post is one transaction: the announcement, one delivery decision per enrolled learner and one
 * notification-log row per decision. The delivery table records what was decided, never a read.
 */
import { and, desc, eq, gte, inArray, lt, max } from 'drizzle-orm'
import {
  ANNOUNCEMENT_WITHDRAW_WINDOW_MS,
  changeNoticeBilingual,
  countDeliveries,
  decideAnnouncementDelivery,
  DEFAULT_ANNOUNCEMENT_LEVEL,
  parseAnnouncementKind,
  parseAnnouncementLevel,
  validateAnnouncement,
  withdrawalOpen,
  type AnnouncementError,
  type AnnouncementKind,
  type AnnouncementLevel,
  type CourseChangeRecord,
  type CourseMember,
  type DeliveryCounts,
} from '@learning-hub/core/courses'
import { buildDeepLink } from '@learning-hub/core/notification-center/gate'
import { localDayBoundsIso, type NotificationPrefs } from '@learning-hub/core/notification-center'
import { getDb, type LearningHubDB } from '../client'
import {
  courseAnnouncementDeliveries,
  courseAnnouncements,
  courseNotificationLevels,
  courses,
  enrollments,
  notificationLog,
} from '../schema'
import { withTransaction, type Transaction } from '../transaction'
import { getNotificationPrefs } from './notification-center'

export interface AnnouncementView {
  id: number
  courseId: number
  authorId: string
  title: string
  /** Empty once withdrawn: the body is removed and the line stays (LMS-196 rule 2). */
  body: string
  postedAt: number
  /** How many learners it reached when it was posted. Taken before any withdrawal. */
  recipients: number
  kind: AnnouncementKind
  /** The earlier announcement this one corrects, if any. */
  correctsId: number | null
  /** When it was withdrawn, or null while it stands. */
  withdrawnAt: number | null
}

export type AnnouncementFailure =
  | AnnouncementError
  | { code: 'unknown_course' }
  | { code: 'not_found' }
  | { code: 'window_closed'; windowMs: number }
  | { code: 'bad_level' }
  | { code: 'bad_correction' }

/** What the caller knows about the learners' devices. Both default to a plain, unrestricted day. */
export interface DeliveryOptions {
  /** `Date#getTimezoneOffset()` of the person: minutes to add to local time to get UTC. */
  tzOffsetMinutes?: number
  /** The device's notification permission for a learner, when it is known. Default: granted. */
  permissionFor?: (userId: string) => 'granted' | 'denied' | 'unknown'
  /** Read once by the caller in tests; defaults to the install's stored policy. */
  prefs?: NotificationPrefs
}

/** Learners enrolled now. One who left, or only asked to join, is not counted (LMS-192 rule 5). */
export function announcementRecipients(courseId: number, db: LearningHubDB = getDb()): number {
  return db
    .select({ id: enrollments.id })
    .from(enrollments)
    .where(and(eq(enrollments.courseId, courseId), eq(enrollments.state, 'active')))
    .all().length
}

function toView(row: typeof courseAnnouncements.$inferSelect): AnnouncementView {
  const withdrawn = row.withdrawnAt !== null
  return {
    id: row.id,
    courseId: row.courseId,
    authorId: row.authorId,
    title: row.title,
    body: withdrawn ? '' : row.body,
    postedAt: row.postedAt,
    recipients: row.recipients,
    kind: parseAnnouncementKind(row.kind) ?? 'routine',
    correctsId: row.correctsId,
    withdrawnAt: row.withdrawnAt,
  }
}

/** A learner's level for one course. A learner who never chose has 'all'. */
export function getCourseNotificationLevel(
  courseId: number,
  userId: string,
  db: LearningHubDB = getDb(),
): AnnouncementLevel {
  const row = db
    .select({ level: courseNotificationLevels.level })
    .from(courseNotificationLevels)
    .where(
      and(
        eq(courseNotificationLevels.courseId, courseId),
        eq(courseNotificationLevels.userId, userId),
      ),
    )
    .all()[0]
  return parseAnnouncementLevel(row?.level) ?? DEFAULT_ANNOUNCEMENT_LEVEL
}

/**
 * Sets the level the learner chose, from the announcement or from course settings: both call this,
 * so both write the same value (LMS-198 rule 4). It takes effect for the next announcement and
 * changes no delivery already decided (rule 7). Nothing here touches the enrolment or progress.
 */
export function setCourseNotificationLevel(
  input: { courseId: number; userId: string; level: string },
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): { ok: true; level: AnnouncementLevel } | { ok: false; error: AnnouncementFailure } {
  const level = parseAnnouncementLevel(input.level)
  if (!level) return { ok: false, error: { code: 'bad_level' } }
  const course = db
    .select({ id: courses.id })
    .from(courses)
    .where(eq(courses.id, input.courseId))
    .all()[0]
  if (!course) return { ok: false, error: { code: 'unknown_course' } }
  db.insert(courseNotificationLevels)
    .values({ courseId: input.courseId, userId: input.userId, level, updatedAt: now })
    .onConflictDoUpdate({
      target: [courseNotificationLevels.courseId, courseNotificationLevels.userId],
      set: { level, updatedAt: now },
    })
    .run()
  return { ok: true, level }
}

/** One decision per active learner for one send, written with its log row. */
function decideAndRecord(
  tx: Transaction,
  row: typeof courseAnnouncements.$inferSelect,
  learners: string[],
  sendNo: number,
  now: number,
  options: DeliveryOptions,
  prefs: NotificationPrefs,
): void {
  const tz = options.tzOffsetMinutes ?? 0
  const kind = parseAnnouncementKind(row.kind) ?? 'routine'
  const levels = new Map<string, AnnouncementLevel>()
  if (learners.length > 0) {
    for (const l of tx
      .select()
      .from(courseNotificationLevels)
      .where(
        and(
          eq(courseNotificationLevels.courseId, row.courseId),
          inArray(courseNotificationLevels.userId, learners),
        ),
      )
      .all()) {
      levels.set(l.userId, parseAnnouncementLevel(l.level) ?? DEFAULT_ANNOUNCEMENT_LEVEL)
    }
  }
  const bounds = localDayBoundsIso(tz, new Date(now))
  const dayStart = new Date(bounds.dayStartIso).getTime()
  const dayEnd = new Date(bounds.dayEndIso).getTime()
  for (const userId of learners) {
    // The daily cap is a person's own: it counts the pushes decided for this learner today, in the
    // learner's day, and not the pushes decided for everyone else in the course.
    const deliveredToday = tx
      .select({ id: courseAnnouncementDeliveries.id })
      .from(courseAnnouncementDeliveries)
      .where(
        and(
          eq(courseAnnouncementDeliveries.userId, userId),
          eq(courseAnnouncementDeliveries.push, true),
          gte(courseAnnouncementDeliveries.decidedAt, dayStart),
          lt(courseAnnouncementDeliveries.decidedAt, dayEnd),
        ),
      )
      .all().length
    const d = decideAnnouncementDelivery({
      kind,
      level: levels.get(userId) ?? DEFAULT_ANNOUNCEMENT_LEVEL,
      prefs,
      now: new Date(now),
      tzOffsetMinutes: tz,
      deliveredToday,
      permission: options.permissionFor?.(userId) ?? 'granted',
    })
    tx.insert(courseAnnouncementDeliveries)
      .values({
        announcementId: row.id,
        userId,
        sendNo,
        decision: d.decision,
        reason: d.reason,
        push: d.push,
        deliverAt: d.deliverAt ? d.deliverAt.getTime() : null,
        decidedAt: now,
      })
      .run()
    // The notification log has no learner column: it is this install's ledger. A row says what was
    // decided and why, so "why did I not get this" has an answer (LMS-194 rule 7).
    tx.insert(notificationLog)
      .values({
        channel: 'course_announcement',
        title: row.title.slice(0, 200),
        body: row.body.slice(0, 500),
        actionUrl: buildDeepLink('course_announcement', row.courseId),
        decision: d.decision,
        eventClass: 'course_announcement',
        targetKind: 'course',
        targetId: String(row.courseId),
        reason: d.reason,
        createdAt: new Date(now).toISOString(),
      })
      .run()
  }
}

function activeLearners(tx: Transaction, courseId: number): string[] {
  return tx
    .select({ userId: enrollments.userId })
    .from(enrollments)
    .where(and(eq(enrollments.courseId, courseId), eq(enrollments.state, 'active')))
    .all()
    .map((e) => e.userId)
}

interface PostInput {
  courseId: number
  authorId: string
  title: string
  body: string
  /** 'important' is the teacher's own mark; 'material_change' is set only by the generated path. */
  important?: boolean
  /** A correction is a new announcement that points at an earlier one on the same course. */
  correctsId?: number
}

function writePost(
  input: PostInput,
  kind: AnnouncementKind,
  now: number,
  db: LearningHubDB,
  options: DeliveryOptions,
  skipBodyBound: boolean,
): { ok: true; announcement: AnnouncementView } | { ok: false; error: AnnouncementFailure } {
  const course = db
    .select({ id: courses.id })
    .from(courses)
    .where(eq(courses.id, input.courseId))
    .all()[0]
  if (!course) return { ok: false, error: { code: 'unknown_course' } }
  if (input.correctsId !== undefined) {
    const earlier = db
      .select({ courseId: courseAnnouncements.courseId })
      .from(courseAnnouncements)
      .where(eq(courseAnnouncements.id, input.correctsId))
      .all()[0]
    if (!earlier || earlier.courseId !== input.courseId) {
      return { ok: false, error: { code: 'bad_correction' } }
    }
  }
  // The route has already proved the author holds the course staff capability, so the author is
  // a teacher here. Members come from current enrolments: one who left is never counted.
  const members: CourseMember[] = db
    .select({ userId: enrollments.userId, state: enrollments.state })
    .from(enrollments)
    .where(eq(enrollments.courseId, input.courseId))
    .all()
    .map((e) => ({
      userId: e.userId,
      role: 'learner' as const,
      enrolled: e.state === 'active',
      withdrawn: e.state === 'left',
    }))
  const checked = validateAnnouncement(
    { title: input.title, body: skipBodyBound ? '' : input.body },
    { userId: input.authorId, role: 'teacher', enrolled: false, withdrawn: false },
    members,
  )
  if (!checked.ok) return { ok: false, error: checked.error }
  const prefs = options.prefs ?? getNotificationPrefs(db)
  return withTransaction((tx): { ok: true; announcement: AnnouncementView } => {
    const row = tx
      .insert(courseAnnouncements)
      .values({
        courseId: input.courseId,
        authorId: input.authorId,
        title: input.title.trim(),
        body: input.body,
        postedAt: now,
        recipients: checked.recipients.length,
        kind,
        correctsId: input.correctsId ?? null,
      })
      .returning()
      .all()[0]!
    decideAndRecord(tx, row, checked.recipients, 1, now, options, prefs)
    return { ok: true, announcement: toView(row) }
  }, db)
}

export function postAnnouncement(
  input: PostInput,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
  options: DeliveryOptions = {},
): { ok: true; announcement: AnnouncementView } | { ok: false; error: AnnouncementFailure } {
  return writePost(input, input.important ? 'important' : 'routine', now, db, options, false)
}

/**
 * The notice of LMS-195: built from the change record by `changeNotice`, never typed. A change
 * that reaches nobody makes no announcement (`announcement: null`) and the caller says so in the
 * change log. It is sent even to a learner whose level is none, with that exception in the reason.
 */
export function postChangeNotice(
  input: {
    courseId: number
    authorId: string
    change: Omit<CourseChangeRecord, 'enrolledCount'> & {
      summaryAr: string
      losesAr: string
      staysAr: string
    }
    teacherSentence?: string
  },
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
  options: DeliveryOptions = {},
): { ok: true; announcement: AnnouncementView | null } | { ok: false; error: AnnouncementFailure } {
  const enrolledCount = announcementRecipients(input.courseId, db)
  const notice = changeNoticeBilingual({ ...input.change, enrolledCount }, input.teacherSentence)
  if (!notice) return { ok: true, announcement: null }
  // The generated part states the learner impact in full, so the 500 character body bound of a
  // teacher's own message does not apply to it; the notification log row is clipped instead.
  return writePost(
    {
      courseId: input.courseId,
      authorId: input.authorId,
      title: `${notice.title} / ${notice.titleAr}`,
      body: notice.body,
    },
    'material_change',
    now,
    db,
    options,
    true,
  )
}

/**
 * A second send of the same announcement (LMS-194 rule 5): its own `send_no`, its own decisions and
 * its own count. Learners who left since are not sent to, and a withdrawn announcement is not re-sent.
 */
export function resendAnnouncement(
  id: number,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
  options: DeliveryOptions = {},
): { ok: true; sendNo: number; recipients: number } | { ok: false; error: AnnouncementFailure } {
  const row = db.select().from(courseAnnouncements).where(eq(courseAnnouncements.id, id)).all()[0]
  if (!row || row.withdrawnAt !== null) return { ok: false, error: { code: 'not_found' } }
  const prefs = options.prefs ?? getNotificationPrefs(db)
  return withTransaction((tx) => {
    const last = tx
      .select({ n: max(courseAnnouncementDeliveries.sendNo) })
      .from(courseAnnouncementDeliveries)
      .where(eq(courseAnnouncementDeliveries.announcementId, id))
      .all()[0]?.n
    const sendNo = (last ?? 0) + 1
    const learners = activeLearners(tx, row.courseId)
    decideAndRecord(tx, row, learners, sendNo, now, options, prefs)
    return { ok: true as const, sendNo, recipients: learners.length }
  }, db)
}

/**
 * The announcements of a course, newest first. A withdrawn one stays in the list as a line with its
 * original time and no body (LMS-196 rule 2), the same for a learner who opened it and one who did not.
 */
export function listAnnouncements(
  courseId: number,
  db: LearningHubDB = getDb(),
): AnnouncementView[] {
  return db
    .select()
    .from(courseAnnouncements)
    .where(eq(courseAnnouncements.courseId, courseId))
    .orderBy(desc(courseAnnouncements.postedAt), desc(courseAnnouncements.id))
    .all()
    .map(toView)
}

/**
 * Withdraws an announcement posted in error. Inside the window a teacher may; after it, only the
 * support path may (`bySupport`). The body is removed and the row stays. Deliveries already decided
 * and notifications already in the log are not touched: a pushed notice is not recalled.
 */
export function withdrawAnnouncement(
  id: number,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
  options: { bySupport?: boolean } = {},
): { ok: true } | { ok: false; error: AnnouncementFailure } {
  const row = db.select().from(courseAnnouncements).where(eq(courseAnnouncements.id, id)).all()[0]
  if (!row || row.withdrawnAt !== null) return { ok: false, error: { code: 'not_found' } }
  if (!options.bySupport && !withdrawalOpen(row.postedAt, now)) {
    return {
      ok: false,
      error: { code: 'window_closed', windowMs: ANNOUNCEMENT_WITHDRAW_WINDOW_MS },
    }
  }
  db.update(courseAnnouncements)
    .set({ withdrawnAt: now, body: '' })
    .where(eq(courseAnnouncements.id, id))
    .run()
  return { ok: true }
}

/**
 * What a teacher sees about one announcement: the recipient count and delivery outcome counts,
 * labelled as delivery. Who opened it is not stored, so it cannot be returned (LMS-199).
 */
export function announcementDeliveryCounts(
  id: number,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): DeliveryCounts | null {
  const row = db.select().from(courseAnnouncements).where(eq(courseAnnouncements.id, id)).all()[0]
  if (!row) return null
  const rows = db
    .select()
    .from(courseAnnouncementDeliveries)
    .where(
      and(
        eq(courseAnnouncementDeliveries.announcementId, id),
        eq(courseAnnouncementDeliveries.sendNo, 1),
      ),
    )
    .all()
  return countDeliveries(rows, row.recipients, now)
}

/**
 * The notice that goes out when a course is retired (LMS-195 rule 1). The record is the retirement
 * itself, so the notice cannot describe a different change. A course nobody is enrolled in makes no
 * announcement. Called by the lifecycle route after `retireCourse` succeeds.
 */
export function announceRetirement(
  courseId: number,
  authorId: string,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
  options: DeliveryOptions = {},
): { ok: true; announcement: AnnouncementView | null } | { ok: false; error: AnnouncementFailure } {
  const course = db
    .select({ title: courses.title })
    .from(courses)
    .where(eq(courses.id, courseId))
    .all()[0]
  if (!course) return { ok: false, error: { code: 'unknown_course' } }
  return postChangeNotice(
    {
      courseId,
      authorId,
      change: {
        kind: 'archive',
        courseTitle: course.title,
        summary: 'the course was retired',
        loses: 'new lessons and new enrolments',
        stays: 'your progress, your work and your certificates',
        effectiveOn: new Date(now).toISOString().slice(0, 10),
        summaryAr: 'تم إسقاط الدورة',
        losesAr: 'الدروس الجديدة والتسجيل الجديد',
        staysAr: 'تقدمك وأعمالك وشهاداتك',
      },
    },
    now,
    db,
    options,
  )
}
