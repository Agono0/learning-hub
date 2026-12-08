/** Split from schema.ts — // ─── Exam disputes, question flags and certificates (spec 24/14 ARE-166..173, 24.38 ARE-330, */

import {
  sqliteTable as table,
  index,
  integer,
  primaryKey,
  real,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core'
import { quickCaptures } from './15-desktop-mobile-power-tools-m12'
import { databases } from './25-ambient-focus-bundle-5'
import { examAttempts } from './51-exam-system-profiles-spec-24-01-are-001'

// ─── Exam disputes, question flags and certificates (spec 24/14 ARE-166..173, 24.38 ARE-330,
// 24.63 ARE-486..491) ─────────────────────────────────────────────────────────────────────────
// S11's block. Appended rather than slotted beside `examAttempts` so the section's eleven slices do
// not all edit the same lines of this file; the tables are read only through `repos/exam-disputes.ts`
// and `repos/exam-certificates.ts`.

/**
 * One question flagged during or after a sitting (ARE-166). A flag changes no timing, no score and no
 * grade: it is the learner's note to themselves and, on a teacher's exam, a row the teacher can list.
 */
export const examQuestionFlags = table(
  'exam_question_flags',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    attemptId: integer('attempt_id')
      .notNull()
      .references(() => examAttempts.id, { onDelete: 'cascade' }),
    // Nullable since 816/817: the install's own rows answer null (#8304). A fresh database is
    // built from this file, so the constraint and the default have to be absent here too.
    workspaceId: text('workspace_id'),
    /** The question's id inside the paper (ARE-166 rule 2). */
    cardId: integer('card_id').notNull(),
    /** unclear, suspected_key or check_later. */
    kind: text('kind').notNull(),
    note: text('note').notNull().default(''),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    createdBy: text('created_by').notNull(),
  },
  (t) => [
    index('exam_question_flags_attempt_idx').on(t.attemptId),
    index('exam_question_flags_workspace_idx').on(t.workspaceId),
  ],
)
export type ExamQuestionFlagRow = typeof examQuestionFlags.$inferSelect

/**
 * A dispute on one question of a closed sitting (ARE-167, ARE-330, ARE-470). `creditBefore` is frozen
 * when it is opened, so a later regrade cannot move the baseline the decision is read against.
 */
export const examDisputes = table(
  'exam_disputes',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    attemptId: integer('attempt_id')
      .notNull()
      .references(() => examAttempts.id, { onDelete: 'cascade' }),
    // Nullable since 816/817: the install's own rows answer null (#8304). A fresh database is
    // built from this file, so the constraint and the default have to be absent here too.
    workspaceId: text('workspace_id'),
    cardId: integer('card_id').notNull(),
    /** The question's stable id, so a dispute survives a re-edit of the paper. */
    stableId: text('stable_id'),
    /** open, in_review, decided, withdrawn or escalated (see core `dispute.ts`). */
    state: text('state').notNull().default('open'),
    reason: text('reason').notNull().default(''),
    /** Evidence refs the decider can open. Opaque strings, JSON array. */
    evidence: text('evidence', { mode: 'json' }).$type<string[]>().notNull().default([]),
    /** Credit the question earned when the dispute opened, 0 to 1. */
    creditBefore: real('credit_before').notNull().default(0),
    openedBy: text('opened_by').notNull(),
    openedAt: text('opened_at').notNull(),
    /** The dispute this one appeals, when it is an appeal (ARE-552). */
    appealOf: integer('appeal_of'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    index('exam_disputes_attempt_idx').on(t.attemptId),
    index('exam_disputes_workspace_state_idx').on(t.workspaceId, t.state),
  ],
)
export type ExamDisputeRow = typeof examDisputes.$inferSelect

/** One decision on a dispute. Append-only: a second look adds a row, it never replaces one (ARE-170). */
export const examDisputeDecisions = table(
  'exam_dispute_decisions',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    disputeId: integer('dispute_id')
      .notNull()
      .references(() => examDisputes.id, { onDelete: 'cascade' }),
    /** upheld, rejected or partially_upheld. */
    outcome: text('outcome').notNull(),
    /** Credit the question earns after this decision, and what it earned before. */
    credit: real('credit').notNull(),
    creditBefore: real('credit_before').notNull(),
    reason: text('reason').notNull(),
    decidedBy: text('decided_by').notNull(),
    role: text('role').notNull(),
    decidedAt: text('decided_at').notNull(),
    /** The result versions either side of the decision, so a regrade names what it replaced. */
    resultVersionBefore: integer('result_version_before'),
    resultVersionAfter: integer('result_version_after'),
  },
  (t) => [index('exam_dispute_decisions_dispute_idx').on(t.disputeId)],
)
export type ExamDisputeDecisionRow = typeof examDisputeDecisions.$inferSelect

/**
 * A certificate issued from a closed sitting (ARE-329, ARE-486). The attestation is frozen at issue
 * time, the code is random and unique, and a revocation keeps its class rather than a free-text reason
 * so the public check can state it.
 */
export const examCertificates = table(
  'exam_certificates',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    attemptId: integer('attempt_id')
      .notNull()
      .references(() => examAttempts.id, { onDelete: 'cascade' }),
    /** The workspace that issued it. Never part of a public answer. */
    // Nullable since 816/817: the install's own rows answer null (#8304). A fresh database is
    // built from this file, so the constraint and the default have to be absent here too.
    workspaceId: text('workspace_id'),
    /** The random verification code, normalised (ARE-486 rule 1). */
    code: text('code').notNull(),
    examNameEn: text('exam_name_en').notNull(),
    examNameAr: text('exam_name_ar').notNull(),
    /** The issuer's public name only (ARE-486 rule 2). */
    issuerName: text('issuer_name').notNull(),
    /** The stored score at issue time, with its denominator (ARE-327 rule 2). */
    points: real('points').notNull(),
    maxPoints: real('max_points').notNull(),
    fraction: real('fraction').notNull(),
    /** single_sitting, best_of_paper or latest_of_paper. */
    rule: text('rule').notNull(),
    /** The result version the attestation was taken from. */
    resultVersion: integer('result_version'),
    issuedAt: text('issued_at').notNull(),
    issuedBy: text('issued_by').notNull(),
    /** issued or revoked. */
    state: text('state').notNull().default('issued'),
    revokedAt: text('revoked_at'),
    /** score_changed, withdrawn_by_holder or issuer_revoked (ARE-486 rule 4). */
    revocationClass: text('revocation_class'),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
    updatedAt: text('updated_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('exam_certificates_code_uq').on(t.code),
    index('exam_certificates_attempt_idx').on(t.attemptId),
    index('exam_certificates_workspace_idx').on(t.workspaceId),
  ],
)
export type ExamCertificateRow = typeof examCertificates.$inferSelect

/**
 * Server side capture queue (spec 17.08 CRL-007, migration 629). Order is `queued_at`; a user retry
 * rewrites it to just before the oldest waiting item, an automatic retry leaves it alone.
 */
export const captureQueue = table(
  'capture_queue',
  {
    id: text('id').primaryKey(),
    /** The actor that queued it. Every read and write is scoped to it. */
    account: text('account').notNull(),
    /** The client's own id for the capture, so a resend is the same row. */
    clientId: text('client_id').notNull(),
    path: text('path').notNull(),
    /** Where the body is kept; the queue never holds the body itself. */
    bodyRef: text('body_ref').notNull(),
    attempts: integer('attempts').notNull().default(0),
    /** queued, sending, done or parked. */
    state: text('state').notNull().default('queued'),
    /** The last error code, set when the item parks. */
    parkedReason: text('parked_reason'),
    queuedAt: text('queued_at').notNull(),
    nextAttemptAt: text('next_attempt_at').notNull(),
  },
  (t) => [
    uniqueIndex('capture_queue_client_uq').on(t.account, t.clientId),
    index('capture_queue_order_idx').on(t.account, t.state, t.queuedAt),
  ],
)
export type CaptureQueueRow = typeof captureQueue.$inferSelect

/**
 * The image a capture keeps (migration 632, spec 17.05 OCR-001 rule 2). The bytes are base64 text
 * for the reason `form_upload_blobs` is: the schema has no blob column type. `clientId` is the
 * outbox key, so a retried upload returns the row it already made.
 */
export const captureAttachments = table(
  'capture_attachments',
  {
    id: integer('id').primaryKey({ autoIncrement: true }),
    captureId: integer('capture_id')
      .notNull()
      .references(() => quickCaptures.id, { onDelete: 'cascade' }),
    /** Whose attachment this is (#2827, migration 779), taken from its capture. Nullable for a row written before the column. */
    ownerId: text('owner_id'),
    clientId: text('client_id').notNull(),
    mimeType: text('mime_type').notNull(),
    byteSize: integer('byte_size').notNull(),
    sha256: text('sha256').notNull(),
    dataBase64: text('data_base64').notNull(),
    createdAt: text('created_at')
      .notNull()
      .$defaultFn(() => new Date().toISOString()),
  },
  (t) => [
    uniqueIndex('capture_attachments_client_uq').on(t.clientId),
    index('capture_attachments_capture_idx').on(t.captureId),
  ],
)
export type CaptureAttachmentRow = typeof captureAttachments.$inferSelect

/**
 * Handwriting that may be searched (migration 665, SRCH-1, spec 18/17 LSR-005). A notebook is searchable only after
 * the reader opted it in; opting out deletes its recognized text. Derived and per device, never synced.
 */
export const inkSearchOptin = table(
  'ink_search_optin',
  {
    ownerType: text('owner_type').notNull(),
    ownerId: text('owner_id').notNull(),
    optedInAt: text('opted_in_at').notNull(),
  },
  (t) => [uniqueIndex('ink_search_optin_owner_uq').on(t.ownerType, t.ownerId)],
)
export type InkSearchOptinRow = typeof inkSearchOptin.$inferSelect

/** One row per recognized ink page: a re-run replaces the row, and a page that is gone takes its text with it. */
export const inkRecognizedPages = table(
  'ink_recognized_pages',
  {
    pageKey: text('page_key').primaryKey(),
    ownerType: text('owner_type').notNull(),
    ownerId: text('owner_id').notNull(),
    pageNo: integer('page_no').notNull().default(0),
    text: text('text').notNull(),
    confidence: real('confidence').notNull(),
    modelVersion: text('model_version').notNull(),
    recognizedAt: text('recognized_at').notNull(),
  },
  (t) => [index('ink_recognized_pages_owner_idx').on(t.ownerType, t.ownerId)],
)
export type InkRecognizedPageRow = typeof inkRecognizedPages.$inferSelect

/* -------------------------------------------------------------------------------------------------
 * Course authoring (spec 20.22 LMS-216..220, 20.26 LMS-241..245; migration 667, section 6 slice I).
 *
 * The rules for every table here live in `@learning-hub/core/courses` (`changelog.ts`,
 * `release-note.ts`, `feedback.ts`); these rows are what those rules read and write. Nothing in this
 * block decides a rule: a changelog line is built from a stored change, a release note keeps the
 * earlier texts it replaced, and a feedback note keeps the state the learner and the author moved it
 * through.
 * ---------------------------------------------------------------------------------------------- */

/**
 * One change to a course, as the changelog reads it back (LMS-241..244). `before`/`after` are the
 * values the line shows around its arrow, kept as JSON because a field can be a number, a list or a
 * word; `label` is data and is escaped at render, never stored as markup.
 */
export const courseChangelogEntries = table(
  'course_changelog_entries',
  {
    id: text('id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    courseId: text('course_id').notNull(),
    /** The course edition the change belongs to; a changelog is per edition. */
    edition: text('edition').notNull(),
    entity: text('entity').notNull(),
    kind: text('kind').notNull(),
    key: text('key').notNull(),
    label: text('label').notNull(),
    field: text('field'),
    before: text('before', { mode: 'json' }).$type<unknown>(),
    after: text('after', { mode: 'json' }).$type<unknown>(),
    detailFrom: text('detail_from'),
    detailTo: text('detail_to'),
    at: text('at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.id] }),
    index('course_changelog_course_idx').on(t.workspaceId, t.courseId, t.edition, t.at),
  ],
)
export type CourseChangelogRow = typeof courseChangelogEntries.$inferSelect

/**
 * An author's release note (LMS-245). `history` keeps every text an edit replaced, oldest first, so
 * a learner who read the earlier note is never shown a different story; the ten minute edit window
 * is enforced by `editNote`, not by a column.
 */
export const courseReleaseNotes = table(
  'course_release_notes',
  {
    id: text('id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    courseId: text('course_id').notNull(),
    edition: text('edition').notNull(),
    body: text('body').notNull(),
    locale: text('locale').notNull(),
    at: integer('at').notNull(),
    history: text('history', { mode: 'json' })
      .$type<{ body: string; at: number }[]>()
      .notNull()
      .default([]),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.id] }),
    uniqueIndex('course_release_notes_edition_uq').on(t.workspaceId, t.courseId, t.edition),
  ],
)
export type CourseReleaseNoteRow = typeof courseReleaseNotes.$inferSelect

/**
 * A learner's note to a course author (LMS-216..218): plain text, one kind, the edition they were
 * reading, and the state it moved through. `shareName` is the learner's own choice, so anonymous is
 * the default and `authorSees` never guesses.
 */
export const courseFeedbackNotes = table(
  'course_feedback_notes',
  {
    id: text('id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    courseId: text('course_id').notNull(),
    unitId: text('unit_id').notNull(),
    edition: text('edition').notNull(),
    learnerId: text('learner_id').notNull(),
    kind: text('kind').notNull(),
    body: text('body').notNull(),
    state: text('state').notNull().default('pending'),
    /** Epoch milliseconds, the unit the rule module counts in. */
    at: integer('at').notNull(),
    shareName: integer('share_name', { mode: 'boolean' }).notNull().default(false),
    readAt: integer('read_at'),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.id] }),
    index('course_feedback_course_idx').on(t.workspaceId, t.courseId, t.at),
    index('course_feedback_learner_idx').on(t.workspaceId, t.learnerId, t.at),
  ],
)
export type CourseFeedbackNoteRow = typeof courseFeedbackNotes.$inferSelect

/** An author's single reply to one note, to that learner only (LMS-218). */
export const courseFeedbackReplies = table(
  'course_feedback_replies',
  {
    id: text('id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    noteId: text('note_id').notNull(),
    authorId: text('author_id').notNull(),
    body: text('body').notNull(),
    at: integer('at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.id] }),
    uniqueIndex('course_feedback_replies_note_uq').on(t.workspaceId, t.noteId),
  ],
)
export type CourseFeedbackReplyRow = typeof courseFeedbackReplies.$inferSelect

/**
 * Notes on one unit, kind and edition merged into one issue (LMS-220). `noteIds` is the merge, so
 * closing an issue keeps every note it holds; the row never deletes a note.
 */
export const courseFeedbackIssues = table(
  'course_feedback_issues',
  {
    id: text('id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    courseId: text('course_id').notNull(),
    unitId: text('unit_id').notNull(),
    kind: text('kind').notNull(),
    edition: text('edition').notNull(),
    noteIds: text('note_ids', { mode: 'json' }).$type<string[]>().notNull().default([]),
    state: text('state').notNull().default('open'),
    reason: text('reason'),
    at: integer('at').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.id] }),
    index('course_feedback_issues_unit_idx').on(t.workspaceId, t.courseId, t.unitId),
  ],
)
export type CourseFeedbackIssueRow = typeof courseFeedbackIssues.$inferSelect

/* -------------------------------------------------------------------------------------------------
 * Reporting a wrong marked answer (spec 20.22 LMS-219; migration 668, section 6 slice I).
 *
 * The report carries the item, the bank version the learner answered and their own answer, and it
 * moves no mark by itself. An accepted report records a correction for new attempts; released marks
 * follow the released-marks rule, which the caller states as a number it is allowed to re-mark.
 * ---------------------------------------------------------------------------------------------- */

export const itemReports = table(
  'item_reports',
  {
    id: text('id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    itemId: text('item_id').notNull(),
    /** The bank version the learner answered, so a later fix does not rewrite history. */
    bankVersion: integer('bank_version').notNull(),
    learnerId: text('learner_id').notNull(),
    answer: text('answer').notNull(),
    state: text('state').notNull().default('sent'),
    at: integer('at').notNull(),
    /** The bank owner the report routes to, resolved when it is sent (LMS-219 rule 2). */
    bankOwnerId: text('bank_owner_id'),
    /** When the learner was told the outcome, so they hear it once (LMS-219 rule 4). */
    outcomeSeenAt: integer('outcome_seen_at'),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.id] }),
    index('item_reports_item_idx').on(t.workspaceId, t.itemId, t.at),
    index('item_reports_state_idx').on(t.workspaceId, t.state, t.at),
  ],
)
export type ItemReportRow = typeof itemReports.$inferSelect

/** A correction accepted from one report (LMS-219 rule 3). One per report, never edited. */
export const itemCorrections = table(
  'item_corrections',
  {
    id: text('id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    itemId: text('item_id').notNull(),
    correct: text('correct').notNull(),
    at: integer('at').notNull(),
    fromReportId: text('from_report_id').notNull(),
  },
  (t) => [
    primaryKey({ columns: [t.workspaceId, t.id] }),
    uniqueIndex('item_corrections_report_uq').on(t.workspaceId, t.fromReportId),
  ],
)
export type ItemCorrectionRow = typeof itemCorrections.$inferSelect

/**
 * Property conversions an author may undo (DBS-064): one row per conversion, holding the undo entry
 * the rule built. `undo` is that entry verbatim, so undoing needs no second rule.
 */
export const dbPropertyConversions = table(
  'db_property_conversions',
  {
    id: text('id').primaryKey(),
    workspaceId: text('workspace_id').notNull(),
    databaseId: text('database_id').notNull(),
    propertyId: text('property_id').notNull(),
    fromType: text('from_type').notNull(),
    toType: text('to_type').notNull(),
    undo: text('undo', { mode: 'json' })
      .$type<import('@learning-hub/core/databases/convert').ConversionUndo>()
      .notNull(),
    at: integer('at').notNull(),
    undoneAt: integer('undone_at'),
  },
  (t) => [index('db_property_conversions_db_idx').on(t.workspaceId, t.databaseId, t.at)],
)

/**
 * Plan shares (spec 19.14, PLN-230 to PLN-237): the row behind a link that lets another person
 * open one study plan, and the row that withdraws it. The rules live in
 * `packages/core/src/share/plan-share.ts`; this table is the storage they describe.
 *
 * The shape cannot hold a view count, a last-viewed time, an IP or a per-person viewer table
 * (PLN-237 rule 2). `copy_count` is a total with no identity (PLN-237 rule 5) and `token_hash` is
 * the sha256 of the token, so a leaked table cannot be turned back into a working link.
 * A withdrawal never deletes the row: `revoked_at` keeps the token hash reserved (PLN-234 rule 1).
 */
export const planShares = table(
  'plan_shares',
  {
    id: text('id').primaryKey(),
    /** `study_plans.id`: the saved weekly plan this share points at. */
    planId: integer('plan_id').notNull(),
    ownerId: text('owner_id').notNull(),
    tokenHash: text('token_hash').notNull(),
    /** 'link' | 'invite' (core `PlanShareVisibility`). */
    visibility: text('visibility').$type<'link' | 'invite'>().notNull(),
    groupId: text('group_id'),
    /** 'countdown' | 'plan' (core `PlanShareMode`). */
    mode: text('mode').$type<'countdown' | 'plan'>().notNull(),
    includeExamDate: integer('include_exam_date', { mode: 'boolean' }).notNull().default(false),
    includeTargets: integer('include_targets', { mode: 'boolean' }).notNull().default(false),
    allowCopy: integer('allow_copy', { mode: 'boolean' }).notNull().default(false),
    copyCount: integer('copy_count').notNull().default(0),
    /** Every real countdown/plan switch, with its time (PLN-235 rule 8). JSON, read as `ScopeChange[]`. */
    scopeChanges: text('scope_changes', { mode: 'json' })
      .$type<{ at: number; from: string; to: string }[]>()
      .notNull(),
    createdAt: integer('created_at').notNull(),
    /**
     * The `PlanSnapshot` the share was published from, as JSON (PLN-230 rule 4). A viewer sees this
     * and not live `study_plans` rows, so an edit after publishing does not reach a link already
     * out. Null only on a share created before migration 730; it is frozen on its first read.
     */
    snapshot: text('snapshot', { mode: 'json' }).$type<Record<string, unknown> | null>(),
    revokedAt: integer('revoked_at'),
    /** 'owner' | 'owner_deleted' | 'plan_deleted' | 'group_deleted' (core `ShareRevokeReason`). */
    revokedReason: text('revoked_reason'),
  },
  (t) => [
    uniqueIndex('plan_shares_token_uq').on(t.tokenHash),
    index('plan_shares_plan_idx').on(t.planId),
    index('plan_shares_owner_idx').on(t.ownerId),
  ],
)
export type PlanShareRow = typeof planShares.$inferSelect

/**
 * One named recipient's permission to open a plan share (spec 19.14, PLN-231): an expiry, a state
 * and nothing granted until the named person accepts. The handle is stored exactly as the owner
 * typed it, because that is what the owner sees later (PLN-237 rule 4); comparison goes through
 * `normalizeHandle` in core, never through this column.
 */
export const planShareInvites = table(
  'plan_share_invites',
  {
    id: text('id').primaryKey(),
    shareId: text('share_id')
      .notNull()
      .references(() => planShares.id, { onDelete: 'cascade' }),
    recipientHandle: text('recipient_handle').notNull(),
    /** 'pending' | 'accepted' | 'revoked' | 'expired' (core `InviteState`). */
    state: text('state').$type<'pending' | 'accepted' | 'revoked' | 'expired'>().notNull(),
    createdAt: integer('created_at').notNull(),
    expiresAt: integer('expires_at').notNull(),
    acceptedAt: integer('accepted_at'),
    acceptedBy: text('accepted_by'),
    /** Set by a re-scope after acceptance (PLN-231 rule 7). Null means the share's own mode. */
    modeOverride: text('mode_override').$type<'countdown' | 'plan'>(),
  },
  (t) => [index('plan_share_invites_share_idx').on(t.shareId)],
)
export type PlanShareInviteRow = typeof planShareInvites.$inferSelect

/**
 * One row per account per onboarding tip (spec 13.1328 replay, 13.1339 reset; COL-151 rule 10).
 *
 * A tip is shown, can be silenced for good, can be replayed on request and can be reset in one
 * action. Those four facts need to outlive a reload, so they live here rather than in the browser:
 * a silenced tip that comes back after a restart is the defect the rule exists to prevent. The row
 * is keyed by the account and not by the workspace, because a person who joins twenty workspaces
 * sees the welcome checklist once.
 *
 * The rules are in `packages/core/src/onboarding-tips/tips.ts`; this table only remembers.
 */
export const onboardingTips = table(
  'onboarding_tips',
  {
    ownerId: text('owner_id').notNull(),
    tipId: text('tip_id').notNull(),
    seenCount: integer('seen_count').notNull().default(0),
    lastSeenAt: text('last_seen_at'),
    /** Set while the tip is silenced; cleared by a replay or a reset. */
    silencedAt: text('silenced_at'),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [primaryKey({ columns: [t.ownerId, t.tipId] })],
)
export type OnboardingTipRow = typeof onboardingTips.$inferSelect

/**
 * One operator console attempt and the record it produced (spec 15.13 SUP-003, spec 27.18
 * ENC-178). Number 674. No column here can hold a secret value: the console refuses a
 * secret-shaped parameter before the row is built, and the table has nowhere to put one.
 */
export const operatorActions = table(
  'operator_actions',
  {
    id: text('id').primaryKey(),
    actor: text('actor').notNull(),
    target: text('target').notNull(),
    action: text('action').notNull(),
    reason: text('reason').notNull(),
    allowed: integer('allowed').notNull(),
    params: text('params', { mode: 'json' })
      .$type<Record<string, string | number | boolean>>()
      .notNull(),
    at: integer('at').notNull(),
  },
  (t) => [
    index('operator_actions_at_idx').on(t.at),
    index('operator_actions_target_idx').on(t.target, t.at),
  ],
)
