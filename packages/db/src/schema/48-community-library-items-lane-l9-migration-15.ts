/** Split from schema.ts — // ─── Community library items (lane L9, migration 150) ─────────────────────── */

import {
  sqliteTable as table,
  index,
  integer,
  real,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'
import { notes } from './01-content'
import { courses, tracks } from './04-curriculum'

// ─── Community library items (lane L9, migration 150) ───────────────────────

/** A shared snapshot of a deck, card set or quiz, with its licence line and listing state (SOC-701). */
export const communityItems = table(
  'community_items',
  {
    id: text('id').primaryKey(),
    kind: text('kind').$type<'deck' | 'card_set' | 'quiz'>().notNull(),
    author: text('author').notNull(),
    language: text('language').notNull(),
    licenceLine: text('licence_line'),
    /** What the person publishing called it (migration 611). Null on rows written before it. */
    title: text('title'),
    /** The item's own version when it was shared (migration 611). Null on older rows. */
    version: integer('version'),
    snapshot: text('snapshot').notNull(),
    copyCount: integer('copy_count').notNull().default(0),
    state: text('state')
      .$type<'pending' | 'listed' | 'changes_requested' | 'rejected' | 'unshared'>()
      .notNull(),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
  },
  (t) => [index('community_items_state_idx').on(t.state, t.language)],
)
export type CommunityItemRow = typeof communityItems.$inferSelect

/** Party raids (SOC-1404): the raid state as validated JSON, with its event, target and end time. */
export const partyRaids = table(
  'party_raids',
  {
    id: text('id').primaryKey(),
    eventId: text('event_id'),
    /**
     * The workspace the raid belongs to. Reads by raid id check a seat in this workspace, so knowing an id
     * is not enough to read another workspace's raid. `local` is the install's own workspace and what every
     * row written before migration 718 carries.
     */
    workspaceId: text('workspace_id').notNull().default('local'),
    /** Validated by partyRaidStateSchema in @learning-hub/core/online before it is written or read. */
    stateJson: text('state_json').notNull(),
    target: integer('target').notNull(),
    endsAt: text('ends_at'),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [index('party_raids_event_idx').on(t.eventId)],
)
export type PartyRaidRow = typeof partyRaids.$inferSelect

/**
 * An event's result (SOC-1406), written once when it ends. There is no member column and no member
 * table: the result cannot rank people because there is nowhere to put them.
 */
export const eventResults = table('event_results', {
  eventId: text('event_id').primaryKey(),
  total: integer('total').notNull(),
  goal: integer('goal').notNull(),
  met: integer('met').notNull(),
  membersJoined: integer('members_joined').notNull(),
  milestoneLevel: integer('milestone_level'),
  bonusPercent: integer('bonus_percent').notNull(),
  computedAt: text('computed_at').notNull(),
})
export type EventResultRow = typeof eventResults.$inferSelect

/** One recorded listing decision with the automated results that preceded it (SOC-702). */
export const communityReviews = table(
  'community_reviews',
  {
    id: text('id').primaryKey(),
    itemId: text('item_id').notNull(),
    automatedResults: text('automated_results').notNull(),
    path: text('path').$type<'automated_only' | 'human'>().notNull(),
    decision: text('decision').$type<'list' | 'changes' | 'reject'>(),
    reasonCode: text('reason_code'),
    note: text('note'),
    reviewer: text('reviewer'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('community_reviews_item_idx').on(t.itemId, t.createdAt)],
)
export type CommunityReviewRow = typeof communityReviews.$inferSelect

/** One row per copier of a listed item, so the count rises once per person (SOC-703). */
export const communityCopies = table(
  'community_copies',
  {
    id: text('id').primaryKey(),
    itemId: text('item_id').notNull(),
    copier: text('copier').notNull(),
    deckId: text('deck_id').notNull(),
    creditVisible: integer('credit_visible').notNull().default(1),
    withdrawnNotice: integer('withdrawn_notice').notNull().default(0),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [
    index('community_copies_copier_idx').on(t.copier, t.createdAt),
    index('community_copies_item_idx').on(t.itemId, t.copier),
  ],
)
export type CommunityCopyRow = typeof communityCopies.$inferSelect

/** One report of a listed item per person, kept for the life of the item (SOC-707). */
export const communityReports = table(
  'community_reports',
  {
    id: text('id').primaryKey(),
    itemId: text('item_id').notNull(),
    reporter: text('reporter').notNull(),
    reasonCode: text('reason_code').notNull(),
    note: text('note'),
    state: text('state').$type<'open' | 'unfounded' | 'upheld'>().notNull(),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    decidedAt: integer('decided_at'),
    decidedBy: text('decided_by'),
  },
  (t) => [
    index('community_reports_reporter_idx').on(t.reporter, t.state),
    index('community_reports_item_idx').on(t.itemId, t.state),
  ],
)
export type CommunityReportRow = typeof communityReports.$inferSelect

/** One message in a group room; a reply points at its thread's root (SOC-1701, SOC-1702). */
export const groupMessages = table(
  'group_messages',
  {
    id: text('id').primaryKey(),
    guildId: integer('guild_id').notNull(),
    author: text('author').notNull(),
    body: text('body').notNull(),
    parentId: text('parent_id'),
    createdAt: integer('created_at').notNull(),
    editedAt: integer('edited_at'),
    deletedAt: integer('deleted_at'),
  },
  (t) => [index('group_messages_guild_idx').on(t.guildId, t.createdAt)],
)
export type GroupMessageRow = typeof groupMessages.$inferSelect

/**
 * A link preview on a group message (SOC-1707). One row per message at most. Only filtered text is
 * stored, never the raw page, and the row can be removed without touching the message.
 */
export const groupLinkPreviews = table('group_link_previews', {
  messageId: text('message_id').primaryKey(),
  guildId: integer('guild_id').notNull(),
  url: text('url').notNull(),
  host: text('host'),
  title: text('title'),
  description: text('description'),
  state: text('state').$type<'ready' | 'pending' | 'refused'>().notNull(),
  refusal: text('refusal'),
  filtered: integer('filtered').notNull().default(0),
  fetchedAt: text('fetched_at'),
})
export type GroupLinkPreviewRow = typeof groupLinkPreviews.$inferSelect

/** A shareable course link (LMS-147). Withdrawing sets a date; the row stays so enrolment history stands. */
export const courseShareLinks = table(
  'course_share_links',
  {
    token: text('token').primaryKey(),
    courseId: integer('course_id').notNull(),
    sharedBy: text('shared_by').notNull(),
    visibility: text('visibility').$type<'link' | 'invite'>().notNull(),
    createdAt: text('created_at').notNull(),
    withdrawnAt: text('withdrawn_at'),
  },
  (t) => [index('course_share_links_course_idx').on(t.courseId)],
)
export type CourseShareLinkRow = typeof courseShareLinks.$inferSelect

/** A theme collection (MKT-1400): 2 to 20 themes in a manual order, owned by a person or a team. */
export const themeCollections = table(
  'theme_collections',
  {
    id: text('id').primaryKey(),
    title: text('title').notNull(),
    description: text('description'),
    ownerKind: text('owner_kind').$type<'user' | 'team'>().notNull(),
    ownerId: text('owner_id').notNull(),
    itemsJson: text('items_json').notNull(),
    installs: integer('installs').notNull().default(0),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [index('theme_collections_owner_idx').on(t.ownerKind, t.ownerId)],
)
export type ThemeCollectionRow = typeof themeCollections.$inferSelect

/** A resolved mention: one row per person per message, so a repeat never doubles it (SOC-1701). */
export const messageMentions = table(
  'message_mentions',
  {
    id: text('id').primaryKey(),
    messageId: text('message_id').notNull(),
    guildId: integer('guild_id').notNull(),
    mentioned: text('mentioned').notNull(),
    resolved: integer('resolved').notNull().default(1),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('message_mentions_person_idx').on(t.mentioned, t.guildId)],
)
export type MessageMentionRow = typeof messageMentions.$inferSelect

/** One read position per person per group, which is what the unread count comes from (SOC-1704). */
export const groupReadPositions = table('group_read_positions', {
  guildId: integer('guild_id').notNull(),
  reader: text('reader').notNull(),
  lastReadMessageId: text('last_read_message_id'),
  lastReadAt: integer('last_read_at').notNull(),
})
export type GroupReadPositionRow = typeof groupReadPositions.$inferSelect

/** One connection beat per person per room; a stale beat is deleted, so no presence history stays (SOC-801). */
export const presenceBeats = table(
  'presence_beats',
  {
    guildId: integer('guild_id').notNull(),
    alias: text('alias').notNull(),
    lastSeenAt: integer('last_seen_at').notNull(),
    hidden: integer('hidden').notNull().default(0),
  },
  (t) => [index('presence_beats_guild_idx').on(t.guildId, t.lastSeenAt)],
)
export type PresenceBeatRow = typeof presenceBeats.$inferSelect

/** A room's readable code and the moment it was released, for the 24 hour reuse window (SOC-803). */
export const roomCodes = table(
  'room_codes',
  {
    code: text('code').primaryKey(),
    guildId: integer('guild_id').notNull(),
    createdAt: integer('created_at').notNull(),
    releasedAt: integer('released_at'),
  },
  (t) => [index('room_codes_guild_idx').on(t.guildId)],
)
export type RoomCodeRow = typeof roomCodes.$inferSelect

/** Wrong join attempts, kept only for the five-a-minute wait (SOC-803). */
export const roomCodeAttempts = table(
  'room_code_attempts',
  {
    id: text('id').primaryKey(),
    actor: text('actor').notNull(),
    at: integer('at').notNull(),
  },
  (t) => [index('room_code_attempts_actor_idx').on(t.actor, t.at)],
)
export type RoomCodeAttemptRow = typeof roomCodeAttempts.$inferSelect

/** A report about a group, a room or a person, with ids of attached messages and no message text (SOC-2101). */
export const subjectReports = table(
  'subject_reports',
  {
    id: text('id').primaryKey(),
    reporter: text('reporter').notNull(),
    subjectKind: text('subject_kind').$type<'group' | 'room' | 'person'>().notNull(),
    subjectId: text('subject_id').notNull(),
    category: text('category').notNull(),
    note: text('note'),
    attachments: text('attachments', { mode: 'json' }).$type<string[]>().notNull(),
    routing: text('routing').$type<'group' | 'moderation'>().notNull(),
    state: text('state')
      .$type<'open' | 'needs_information' | 'closed_with_action' | 'closed_without_action'>()
      .notNull(),
    closingReason: text('closing_reason'),
    createdAt: integer('created_at').notNull(),
    closedAt: integer('closed_at'),
  },
  (t) => [
    index('subject_reports_reporter_idx').on(t.reporter, t.state),
    index('subject_reports_subject_idx').on(t.subjectKind, t.subjectId, t.state),
  ],
)
export type SubjectReportRow = typeof subjectReports.$inferSelect

/** Who read a report, kept for the moderation path alone (SOC-2103). */
export const subjectReportReads = table(
  'subject_report_reads',
  {
    id: text('id').primaryKey(),
    reportId: text('report_id').notNull(),
    reader: text('reader').notNull(),
    readAt: integer('read_at').notNull(),
  },
  (t) => [index('subject_report_reads_report_idx').on(t.reportId, t.readAt)],
)
export type SubjectReportReadRow = typeof subjectReportReads.$inferSelect

/** One closure per group: when it closed, when members were told, and how many there were (SOC-1805). */
export const guildClosures = table('guild_closures', {
  guildId: integer('guild_id').primaryKey(),
  closedAt: integer('closed_at').notNull(),
  noticeSentAt: integer('notice_sent_at'),
  memberCount: integer('member_count').notNull().default(0),
})
export type GuildClosureRow = typeof guildClosures.$inferSelect

/** One learner's enrolment in one course (LMS-083): state, the times that matter, last activity. */
export const enrollments = table(
  'enrollments',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    state: text('state').$type<'active' | 'requested' | 'left'>().notNull(),
    enrolledAt: integer('enrolled_at'),
    requestedAt: integer('requested_at'),
    leftAt: integer('left_at'),
    /** Shown in the learner's course list, so the list is ordered by what happened last. */
    lastActivityAt: integer('last_activity_at'),
  },
  (t) => [
    uniqueIndex('enrollments_course_user_idx').on(t.courseId, t.userId),
    index('enrollments_user_idx').on(t.userId),
  ],
)
export type EnrollmentRow = typeof enrollments.$inferSelect

/** An assignment in a course (LMS-090): what to hand in, how it is judged, when it is due. */
export const assignments = table(
  'assignments',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    unitId: integer('unit_id'),
    title: text('title').notNull(),
    instructions: text('instructions').notNull().default(''),
    /** Absolute time; the zone is stated beside it, so the due moment never moves. */
    dueAt: integer('due_at'),
    zone: text('zone'),
    /** A whole number, not money: it cannot be exchanged for anything (LMS-090 rule 6). */
    pointsMax: integer('points_max'),
    submissionKind: text('submission_kind')
      .$type<'text' | 'file' | 'files' | 'project_stage'>()
      .notNull()
      .default('text'),
    rubricId: text('rubric_id'),
    state: text('state').$type<'draft' | 'published'>().notNull().default('draft'),
    /** Another version is allowed, and how many (LMS-093 rule 1: one by default). */
    resubmissionAllowed: integer('resubmission_allowed', { mode: 'boolean' })
      .notNull()
      .default(true),
    resubmissionMax: integer('resubmission_max').notNull().default(1),
    /** The version being graded: the latest unless a teacher marked an earlier one. */
    gradedSubmissionId: integer('graded_submission_id'),
    /** Set when a teacher reopened an assignment after a grade (LMS-093 rule 6). */
    reopenedAt: integer('reopened_at'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    publishedAt: integer('published_at'),
  },
  (t) => [index('assignments_course_idx').on(t.courseId, t.state)],
)
export type AssignmentRow = typeof assignments.$inferSelect

/** Work handed in for an assignment (LMS-091): the bytes' checksum, the time, the late mark, a reference. */
export const submissions = table(
  'submissions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    assignmentId: integer('assignment_id')
      .notNull()
      .references(() => assignments.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    kind: text('kind')
      .$type<'text' | 'file' | 'files' | 'project_stage'>()
      .notNull()
      .default('text'),
    text: text('text'),
    /** Names and sizes only: the bytes live in the media store (LMS-072). */
    files: text('files', { mode: 'json' })
      .$type<{ name: string; bytes: number }[]>()
      .notNull()
      .default([]),
    /** The checksum of what was submitted, so a later dispute is settled from the record. */
    checksum: text('checksum').notNull(),
    /** Short, Latin and digits, unique, and carrying no ids (LMS-092 rule 1 and 5). */
    reference: text('reference').notNull(),
    submittedAt: integer('submitted_at').notNull(),
    /** Each submission is its own version with its own time and receipt; none is overwritten. */
    versionNo: integer('version_no').notNull().default(1),
    /** True on the version being graded, so the learner sees which one counts. */
    graded: integer('graded', { mode: 'boolean' }).notNull().default(false),
    late: integer('late', { mode: 'boolean' }).notNull().default(false),
    deletedAt: integer('deleted_at'),
  },
  (t) => [
    uniqueIndex('submissions_reference_idx').on(t.reference),
    index('submissions_assignment_user_idx').on(t.assignmentId, t.userId),
  ],
)
export type SubmissionRow = typeof submissions.$inferSelect

/** A later due time for one learner, recorded with who granted it (LMS-094 rule 8). */
export const extensions = table(
  'extensions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    assignmentId: integer('assignment_id')
      .notNull()
      .references(() => assignments.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    newDueAt: integer('new_due_at').notNull(),
    grantedBy: text('granted_by').notNull(),
    createdAt: integer('created_at').notNull(),
    /** The reason code the extension states (LMS-168 rule 2); null on rows granted before it. */
    reasonCode: text('reason_code'),
    /** Internal note, kept to the course owner. */
    note: text('note').notNull().default(''),
    /** Withdrawing restores the course due time and keeps the record (LMS-168 rule 5). */
    withdrawnAt: integer('withdrawn_at'),
  },
  (t) => [uniqueIndex('extensions_assignment_user_idx').on(t.assignmentId, t.userId)],
)
export type ExtensionRow = typeof extensions.$inferSelect

/** A message to everyone enrolled in a course (migration 211, LMS-192). No reply, no reaction. */
export const courseAnnouncements = table(
  'course_announcements',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    authorId: text('author_id').notNull(),
    title: text('title').notNull(),
    body: text('body').notNull(),
    postedAt: integer('posted_at').notNull(),
    /** The enrolled learners it reached when it was posted. */
    recipients: integer('recipients').notNull(),
    /** Withdrawing hides it from the course page and keeps the record. */
    withdrawnAt: integer('withdrawn_at'),
    /** 'routine', 'important' or 'material_change' (the generated notice of LMS-195). Migration 719. */
    kind: text('kind').notNull().default('routine'),
    /** The earlier announcement this one corrects (LMS-196 rule 4): a correction is a new row. */
    correctsId: integer('corrects_id'),
  },
  (t) => [index('course_announcements_course_idx').on(t.courseId, t.postedAt)],
)
export type CourseAnnouncementRow = typeof courseAnnouncements.$inferSelect

/**
 * Who teaches a course (LMS-056 roles, LMS-205 a record that survives the teacher leaving). A row is
 * added when a teacher joins and stays when they leave: `removed_at` records the leaving and deletes
 * nothing, so a mark given in that time still names its author. A course with rows but no current one
 * is unstaffed: it stays listed, its learners keep their records, and new enrolments pause. A course
 * with no rows at all predates the roster and is not called unstaffed.
 */
export const courseTeachers = table(
  'course_teachers',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    /** The account that teaches it. */
    teacherId: text('teacher_id').notNull(),
    /** The name kept on the row, so a departed teacher still has a name on every mark they gave. */
    teacherName: text('teacher_name').notNull(),
    role: text('role')
      .$type<'owner' | 'co_teacher' | 'assistant'>()
      .notNull()
      .default('co_teacher'),
    addedAt: integer('added_at').notNull(),
    addedBy: text('added_by').notNull(),
    /** Leaving deletes nothing: the row keeps who left, when, and why. */
    removedAt: integer('removed_at'),
    removedBy: text('removed_by'),
    removedReason: text('removed_reason'),
  },
  (t) => [
    index('course_teachers_course_idx').on(t.courseId, t.removedAt),
    index('course_teachers_teacher_idx').on(t.teacherId),
  ],
)
export type CourseTeacherRow = typeof courseTeachers.$inferSelect

/** Every add and removal with its actor, so a returning teacher's path is on the record (LMS-205). */
export const courseTeacherAudit = table(
  'course_teacher_audit',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    teacherId: text('teacher_id').notNull(),
    action: text('action').$type<'added' | 'removed'>().notNull(),
    role: text('role').$type<'owner' | 'co_teacher' | 'assistant'>().notNull(),
    at: integer('at').notNull(),
    actorId: text('actor_id').notNull(),
    reason: text('reason'),
  },
  (t) => [index('course_teacher_audit_course_idx').on(t.courseId, t.at)],
)
export type CourseTeacherAuditRow = typeof courseTeacherAudit.$inferSelect

/** What "complete" means for a course, versioned so an older audit can be marked out of date (212). */
export const courseCompletionRules = table('course_completion_rules', {
  courseId: integer('course_id')
    .primaryKey()
    .references(() => courses.id, { onDelete: 'cascade' }),
  version: integer('version').notNull(),
  minLessonCompletion: real('min_lesson_completion').notNull(),
  requireFinalExam: integer('require_final_exam', { mode: 'boolean' }).notNull(),
  examPassScore: real('exam_pass_score').notNull(),
  requireProjects: integer('require_projects', { mode: 'boolean' }).notNull(),
  updatedAt: integer('updated_at').notNull(),
  updatedBy: text('updated_by').notNull(),
})

/** One audit run (LMS-130). The row is the record; nothing edits it afterwards. */
export const completionAudits = table(
  'completion_audits',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    ruleVersion: integer('rule_version'),
    contentVersion: integer('content_version').notNull(),
    ranAt: integer('ran_at').notNull(),
    ranBy: text('ran_by').notNull(),
    fingerprint: text('fingerprint').notNull(),
    resultJson: text('result_json').notNull(),
  },
  (t) => [index('completion_audits_course_idx').on(t.courseId, t.ranAt)],
)

/** Append-only record of audit and rule actions (LMS-136). No route updates or deletes a row. */
export const certificateAuditLog = table(
  'certificate_audit_log',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    at: integer('at').notNull(),
    actorId: text('actor_id').notNull(),
    actorRole: text('actor_role').notNull(),
    action: text('action').notNull(),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    ruleVersion: integer('rule_version'),
    summaryJson: text('summary_json').notNull(),
  },
  (t) => [index('certificate_audit_log_course_idx').on(t.courseId, t.at)],
)

/** A bulk re-certification run (LMS-137): its place, counts and state, so it can stop and resume. */
export const recertificationRuns = table(
  'recertification_runs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    /** Null means every course with a certificate. */
    courseId: integer('course_id').references(() => courses.id, { onDelete: 'cascade' }),
    startedBy: text('started_by').notNull(),
    startedAt: integer('started_at').notNull(),
    finishedAt: integer('finished_at'),
    countsJson: text('counts_json').notNull(),
    state: text('state').$type<'running' | 'stopped' | 'done'>().notNull().default('running'),
    /** The last certificate id handled; the next batch starts after it. */
    cursorCertificateId: integer('cursor_certificate_id').notNull().default(0),
  },
  (t) => [index('recertification_runs_state_idx').on(t.state, t.startedAt)],
)

/** A reopen after a grade, recorded so resubmitting is never silent (LMS-093 rule 6). */
export const submissionReopens = table(
  'submission_reopens',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    assignmentId: integer('assignment_id')
      .notNull()
      .references(() => assignments.id, { onDelete: 'cascade' }),
    reopenedBy: text('reopened_by').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('submission_reopens_assignment_idx').on(t.assignmentId, t.createdAt)],
)
export type SubmissionReopenRow = typeof submissionReopens.$inferSelect

/** Retake rules of a course's final exam (214, LMS-224): null means no gap and no limit. */
export const courseExamSettings = table('course_exam_settings', {
  courseId: integer('course_id')
    .primaryKey()
    .references(() => courses.id, { onDelete: 'cascade' }),
  cooldownMinutes: integer('cooldown_minutes'),
  maxAttempts: integer('max_attempts'),
  updatedAt: integer('updated_at').notNull(),
  updatedBy: text('updated_by').notNull(),
})
/** A pass mark a course sets for itself, over the mark in its spec (441, LMS-027, LMS-225). */
export const coursePassMarks = table('course_pass_marks', {
  courseId: integer('course_id')
    .primaryKey()
    .references(() => courses.id, { onDelete: 'cascade' }),
  /** A fraction above 0 and up to 1. */
  passMark: real('pass_mark').notNull(),
  updatedAt: integer('updated_at').notNull(),
  updatedBy: text('updated_by').notNull(),
})
/** Every pass mark change with the value before and after (LMS-027 rule 8). */
export const coursePassMarkAudit = table(
  'course_pass_mark_audit',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    beforeMark: real('before_mark'),
    afterMark: real('after_mark'),
    at: integer('at').notNull(),
    actorId: text('actor_id').notNull(),
    /** Issued certificates whose stored score is under the new mark. Nothing is changed for them. */
    certificatesBelow: integer('certificates_below').notNull().default(0),
  },
  (t) => [index('course_pass_mark_audit_course_idx').on(t.courseId, t.at)],
)
/** The one warning before a learner's record window ends, kept once it has been read (213, LMS-200). */
export const learnerRecordNotices = table(
  'learner_record_notices',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    accessEndedAt: integer('access_ended_at').notNull(),
    warnedAt: integer('warned_at').notNull(),
  },
  (t) => [uniqueIndex('learner_record_notices_course_user_idx').on(t.courseId, t.userId)],
)

/** The feedback for one submission version (LMS-095): picks, per-criterion notes, the total, release. */
export const feedback = table(
  'feedback',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    submissionId: integer('submission_id')
      .notNull()
      .references(() => submissions.id, { onDelete: 'cascade' }),
    picks: text('picks', { mode: 'json' })
      .$type<{ criterionId: string; level: string; points: number }[]>()
      .notNull()
      .default([]),
    notes: text('notes', { mode: 'json' })
      .$type<{ criterionId: string; note: string }[]>()
      .notNull()
      .default([]),
    overallNote: text('overall_note').notNull().default(''),
    total: integer('total'),
    /** Null until the teacher releases it, which is what hides it from the learner. */
    releasedAt: integer('released_at'),
    releasedBy: text('released_by'),
    readAt: integer('read_at'),
  },
  (t) => [uniqueIndex('feedback_submission_idx').on(t.submissionId)],
)
export type FeedbackRow = typeof feedback.$inferSelect

/** A regrade keeps the previous total, the new one, the reason and the teacher (LMS-096). */
export const gradeChanges = table(
  'grade_changes',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    submissionId: integer('submission_id')
      .notNull()
      .references(() => submissions.id, { onDelete: 'cascade' }),
    previousTotal: integer('previous_total').notNull(),
    newTotal: integer('new_total').notNull(),
    reason: text('reason').notNull(),
    actorId: text('actor_id').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('grade_changes_submission_idx').on(t.submissionId, t.createdAt)],
)
export type GradeChangeRow = typeof gradeChanges.$inferSelect

/** One regrade request per assignment per learner (LMS-096 rule 8). */
export const regradeRequests = table(
  'regrade_requests',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    submissionId: integer('submission_id')
      .notNull()
      .references(() => submissions.id, { onDelete: 'cascade' }),
    note: text('note').notNull().default(''),
    state: text('state').notNull().default('open'),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [uniqueIndex('regrade_requests_submission_idx').on(t.submissionId)],
)
export type RegradeRequestRow = typeof regradeRequests.$inferSelect

/** Every gradebook export is recorded with the teacher, the course and the row count (LMS-097). */
export const gradebookExports = table(
  'gradebook_exports',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id').notNull(),
    actorId: text('actor_id').notNull(),
    rowCount: integer('row_count').notNull(),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('gradebook_exports_course_idx').on(t.courseId, t.createdAt)],
)
export type GradebookExportRow = typeof gradebookExports.$inferSelect

/** One marking scale per course, with its bands, rounding rule and half mark setting (LMS-150, LMS-152). */
export const courseScales = table(
  'course_scales',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id').notNull(),
    kind: text('kind').notNull().default('points'),
    bands: text('bands', { mode: 'json' }).$type<unknown[]>().notNull().default([]),
    rounding: text('rounding').notNull().default('half_up'),
    halfMarks: integer('half_marks', { mode: 'boolean' }).notNull().default(false),
    passThreshold: integer('pass_threshold'),
    setAt: integer('set_at').notNull(),
    setBy: text('set_by').notNull().default(''),
  },
  (t) => [uniqueIndex('course_scales_course_idx').on(t.courseId)],
)
export type CourseScaleRow = typeof courseScales.$inferSelect

/** A rubric per assessment: criteria, their levels and each level's own points (LMS-151). */
export const rubrics = table(
  'rubrics',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    assignmentId: integer('assignment_id')
      .notNull()
      .references(() => assignments.id, { onDelete: 'cascade' }),
    criteria: text('criteria', { mode: 'json' }).$type<unknown[]>().notNull().default([]),
    totalPoints: integer('total_points').notNull().default(0),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [uniqueIndex('rubrics_assignment_idx').on(t.assignmentId)],
)
export type RubricRow = typeof rubrics.$inferSelect

/** The raw and released value of a mark, so rounding never loses what the teacher entered (LMS-152). */
export const attemptMarks = table(
  'attempt_marks',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    submissionId: integer('submission_id')
      .notNull()
      .references(() => submissions.id, { onDelete: 'cascade' }),
    rawValue: real('raw_value').notNull(),
    releasedValue: integer('released_value').notNull(),
    releasedAt: integer('released_at').notNull(),
    releasedBy: text('released_by').notNull().default(''),
  },
  (t) => [uniqueIndex('attempt_marks_submission_idx').on(t.submissionId)],
)
export type AttemptMarkRow = typeof attemptMarks.$inferSelect

/** A first and a second mark on one submission, each with its marker and comments (LMS-153). */
export const markReviews = table(
  'mark_reviews',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    submissionId: integer('submission_id')
      .notNull()
      .references(() => submissions.id, { onDelete: 'cascade' }),
    markerId: text('marker_id').notNull(),
    kind: text('kind').notNull().default('first'),
    value: real('value').notNull(),
    comments: text('comments').notNull().default(''),
    at: integer('at').notNull(),
  },
  (t) => [uniqueIndex('mark_reviews_marker_idx').on(t.submissionId, t.kind)],
)
export type MarkReviewRow = typeof markReviews.$inferSelect

/** The adjudicator's decision when the two marks are more than a band apart (LMS-153). */
export const markAdjudications = table(
  'mark_adjudications',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    submissionId: integer('submission_id')
      .notNull()
      .references(() => submissions.id, { onDelete: 'cascade' }),
    adjudicatorId: text('adjudicator_id').notNull(),
    value: real('value').notNull(),
    reason: text('reason').notNull(),
    at: integer('at').notNull(),
  },
  (t) => [uniqueIndex('mark_adjudications_submission_idx').on(t.submissionId)],
)
export type MarkAdjudicationRow = typeof markAdjudications.$inferSelect

/** How and when an assessment releases, with a hold per learner and its reason (LMS-154). */
export const assessmentReleases = table(
  'assessment_releases',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    assignmentId: integer('assignment_id')
      .notNull()
      .references(() => assignments.id, { onDelete: 'cascade' }),
    mode: text('mode').notNull().default('manual'),
    scheduledAt: integer('scheduled_at'),
    releasedAt: integer('released_at'),
    zone: text('zone').notNull().default('UTC'),
    held: text('held', { mode: 'json' }).$type<unknown[]>().notNull().default([]),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [uniqueIndex('assessment_releases_assignment_idx').on(t.assignmentId)],
)
export type AssessmentReleaseRow = typeof assessmentReleases.$inferSelect

/** One row per correction of a released mark, keeping the earlier value and its release time (LMS-157). */
export const markCorrections = table(
  'mark_corrections',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    submissionId: integer('submission_id')
      .notNull()
      .references(() => submissions.id, { onDelete: 'cascade' }),
    oldValue: real('old_value').notNull(),
    newValue: real('new_value').notNull(),
    oldReleasedAt: integer('old_released_at').notNull(),
    reason: text('reason').notNull(),
    note: text('note').notNull(),
    actorId: text('actor_id').notNull(),
    at: integer('at').notNull(),
  },
  (t) => [index('mark_corrections_submission_idx').on(t.submissionId, t.at)],
)
export type MarkCorrectionRow = typeof markCorrections.$inferSelect

/** A gradebook category with its weight (LMS-008). Weights are stated, never assumed. */
export const gradeCategories = table(
  'grade_categories',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id').notNull(),
    label: text('label').notNull(),
    weight: real('weight').notNull().default(0),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (t) => [index('grade_categories_course_idx').on(t.courseId, t.sortOrder)],
)
export type GradeCategoryRow = typeof gradeCategories.$inferSelect

/** A grading period: an item inside the window counts, one outside does not (LMS-008). */
export const gradePeriods = table(
  'grade_periods',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id').notNull(),
    label: text('label').notNull(),
    fromAt: integer('from_at').notNull(),
    toAt: integer('to_at').notNull(),
  },
  (t) => [index('grade_periods_course_idx').on(t.courseId, t.fromAt)],
)
export type GradePeriodRow = typeof gradePeriods.$inferSelect

/** Which category and period an assignment sits in, and whether it counts at all (LMS-008). */
export const gradeItems = table(
  'grade_items',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id').notNull(),
    assignmentId: integer('assignment_id').references(() => assignments.id, {
      onDelete: 'cascade',
    }),
    categoryId: text('category_id'),
    periodId: text('period_id'),
    excluded: integer('excluded', { mode: 'boolean' }).notNull().default(false),
  },
  (t) => [uniqueIndex('grade_items_assignment_idx').on(t.assignmentId)],
)
export type GradeItemRow = typeof gradeItems.$inferSelect

/** The missing grade rule per course: skip by default, or count as zero (LMS-008). */
export const gradebookSettings = table(
  'gradebook_settings',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id').notNull(),
    missingRule: text('missing_rule').notNull().default('skip'),
  },
  (t) => [uniqueIndex('gradebook_settings_course_idx').on(t.courseId)],
)
export type GradebookSettingsRow = typeof gradebookSettings.$inferSelect

/** Every gradebook change with who made it: a weight change is never silent (LMS-008). */
export const gradeHistory = table(
  'grade_history',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id').notNull(),
    action: text('action').notNull(),
    detail: text('detail').notNull().default(''),
    actorId: text('actor_id').notNull(),
    at: integer('at').notNull(),
  },
  (t) => [index('grade_history_course_idx').on(t.courseId, t.at)],
)
export type GradeHistoryRow = typeof gradeHistory.$inferSelect

/** Extra time on every timed assessment in one course for one learner (LMS-169). */
export const accommodations = table(
  'accommodations',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    /** percent adds to the base; minutes adds a stated number of minutes. */
    kind: text('kind').$type<'percent' | 'minutes'>().notNull(),
    factorValue: integer('factor_value').notNull(),
    reasonCode: text('reason_code').notNull(),
    note: text('note').notNull().default(''),
    grantedBy: text('granted_by').notNull(),
    grantedAt: integer('granted_at').notNull(),
    withdrawnAt: integer('withdrawn_at'),
    /** The learner may hide their own line; hiding changes nothing else (LMS-170 rule 7). */
    hiddenByLearner: integer('hidden_by_learner', { mode: 'boolean' }).notNull().default(false),
  },
  (t) => [index('accommodations_course_idx').on(t.courseId, t.userId)],
)
export type AccommodationRow = typeof accommodations.$inferSelect

/** The term review of live extensions and accommodations (LMS-174), append-only. */
export const accommodationReviews = table(
  'accommodation_reviews',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    termStart: integer('term_start').notNull(),
    termEnd: integer('term_end').notNull(),
    itemKind: text('item_kind').$type<'extension' | 'accommodation' | 'request'>().notNull(),
    itemId: integer('item_id').notNull(),
    /** null until the reviewer decides, so an unreviewed item is listed rather than expired. */
    decision: text('decision').$type<'keep' | 'end'>(),
    reviewerId: text('reviewer_id'),
    decidedAt: integer('decided_at'),
  },
  (t) => [uniqueIndex('accommodation_reviews_item_idx').on(t.termStart, t.itemKind, t.itemId)],
)
export type AccommodationReviewRow = typeof accommodationReviews.$inferSelect

/** A timed run with the limit it started with, so a resume never re-reads the accommodation (LMS-173). */
export const attemptRuns = table(
  'attempt_runs',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    attemptId: text('attempt_id').notNull(),
    userId: text('user_id').notNull(),
    startedAt: integer('started_at').notNull(),
    limitSeconds: integer('limit_seconds').notNull(),
    state: text('state').$type<'running' | 'submitted' | 'interrupted'>().notNull(),
    interruptedAt: integer('interrupted_at'),
    /** When the run ended, so a duration statistic is a real duration and not a limit. */
    endedAt: integer('ended_at'),
    /** Statistics only: an accommodated run is left out of duration averages. */
    accommodated: integer('accommodated', { mode: 'boolean' }).notNull().default(false),
  },
  (t) => [index('attempt_runs_attempt_idx').on(t.attemptId)],
)
export type AttemptRunRow = typeof attemptRuns.$inferSelect

/** A learner's skip of a retired course inside a track (LMS-178), recorded so completion stays honest. */
export const trackCourseSkips = table(
  'track_course_skips',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    trackId: integer('track_id')
      .notNull()
      .references(() => tracks.id, { onDelete: 'cascade' }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    skippedAt: integer('skipped_at').notNull(),
  },
  (t) => [uniqueIndex('track_course_skips_idx').on(t.trackId, t.courseId, t.userId)],
)
export type TrackCourseSkipRow = typeof trackCourseSkips.$inferSelect

/** A notice to a learner about what a retirement changes, and a cancellation when one is dropped (LMS-180, LMS-181). */
export const courseAccessNotices = table(
  'course_access_notices',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    courseId: integer('course_id')
      .notNull()
      .references(() => courses.id, { onDelete: 'cascade' }),
    userId: text('user_id').notNull(),
    kind: text('kind').$type<'retirement' | 'cancelled'>().notNull(),
    reason: text('reason').notNull().default(''),
    createdAt: integer('created_at').notNull(),
  },
  (t) => [index('course_access_notices_course_idx').on(t.courseId, t.userId)],
)
export type CourseAccessNoticeRow = typeof courseAccessNotices.$inferSelect
/** Snoozed notifications (migration 079). `redeliveredAt` set once the item came back. */
export const notificationSnoozes = table(
  'notification_snoozes',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    channel: text('channel').notNull(),
    title: text('title').notNull(),
    body: text('body').notNull().default(''),
    actionUrl: text('action_url'),
    until: text('until').notNull(),
    redeliveredAt: text('redelivered_at'),
    createdAt: text('created_at').notNull(),
    cancelledAt: text('cancelled_at'),
  },
  (t) => [index('notification_snoozes_due_idx').on(t.redeliveredAt, t.cancelledAt, t.until)],
)
export type NotificationSnoozeRow = typeof notificationSnoozes.$inferSelect
