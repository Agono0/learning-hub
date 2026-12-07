/** Split from schema.ts — // ─── Forms (bundle 9 slice 9b) ────────────────────────────────────────────── */

import { sqliteTable as table, index, uniqueIndex, integer, text } from 'drizzle-orm/sqlite-core'

// ─── Forms (bundle 9 slice 9b) ──────────────────────────────────────────────

/**
 * Forms (FFM-001, spec 14.2): a form is a saved view over exactly one
 * database that writes rows. There is no second response store: a
 * submission is a database row, and the metadata linking it back to the
 * form lives on `form_submission_keys` and the row's properties. `settings`
 * is the JSON document the core model owns (identity, closing rules,
 * confirmation, notify, timezone, language). `publicId` is the unguessable
 * link id, separate from the form id (FRS-001 rule 3).
 */
export const forms = table(
  'forms',
  {
    id: text('id').primaryKey(),
    databaseId: text('database_id').notNull(),
    workspaceId: text('workspace_id').notNull(),
    ownerId: text('owner_id').notNull(),
    title: text('title').notNull(),
    description: text('description').notNull().default(''),
    state: text('state')
      .$type<'draft' | 'published' | 'closed' | 'broken'>()
      .notNull()
      .default('draft'),
    publicId: text('public_id'),
    publicIdRotatedAt: text('public_id_rotated_at'),
    /** Scheduled opening (SOP-001, spec 14.50): the instant the form starts
     * accepting responses, ISO UTC, and the zone the owner stated so the
     * moment reads back in the zone they chose. Null means it opens on
     * publish, which is the behaviour every existing form keeps. */
    opensAt: text('opens_at'),
    opensAtTz: text('opens_at_tz'),
    closesAt: text('closes_at'),
    /** A stated window per attempt (TMF-001, spec 14.127), in whole minutes.
     * Null means an untimed form. The attempt copies it at start, so
     * changing this never moves the finish line of a running attempt. */
    timeLimitMinutes: integer('time_limit_minutes'),
    maxResponses: integer('max_responses'),
    closedReason: text('closed_reason').$type<'switch' | 'date' | 'count'>(),
    /** ORP-001 (spec 14.118): off, one per account, or one per verified
     * address. A form property, so every surface is held to the same limit. */
    oneResponsePer: text('one_response_per')
      .$type<'off' | 'account' | 'email'>()
      .notNull()
      .default('off'),
    settings: text('settings', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    createdAt: text('created_at').notNull(),
    updatedAt: text('updated_at').notNull(),
  },
  (t) => [
    index('forms_database_idx').on(t.databaseId),
    index('forms_workspace_idx').on(t.workspaceId),
    index('forms_public_id_idx').on(t.publicId),
  ],
)
export type FormRow = typeof forms.$inferSelect

/**
 * Who answered, for the one-response-per-respondent limit (ORP-001). The key is
 * a hash of the normalized identity, never the address itself: a leaked table
 * must not be a list of who answered what (RRM's stance). No IP, no
 * fingerprint, no user agent, because the metadata stance refuses them.
 */
export const formResponseIdentities = table(
  'form_response_identities',
  {
    formId: text('form_id').notNull(),
    /** sha256 of `<mode>:<normalized identity>`. */
    identityKey: text('identity_key').notNull(),
    responseId: text('response_id').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [uniqueIndex('form_response_identities_key_idx').on(t.formId, t.identityKey)],
)
export type FormResponseIdentityRow = typeof formResponseIdentities.$inferSelect

/**
 * Form fields (FFM-002): one per mapped property, with the form's own
 * label, help and rules — view settings that never overwrite the property
 * (FFM-001 rule 2). `position` is an integer index in render order.
 */
export const formFields = table(
  'form_fields',
  {
    id: text('id').primaryKey(),
    formId: text('form_id')
      .notNull()
      .references(() => forms.id),
    propertyId: text('property_id').notNull(),
    propertyType: text('property_type').notNull(),
    label: text('label').notNull(),
    help: text('help').notNull().default(''),
    required: integer('required', { mode: 'boolean' }).notNull().default(false),
    readOnly: integer('read_only', { mode: 'boolean' }).notNull().default(false),
    position: integer('position').notNull(),
    sectionId: text('section_id'),
    defaultValue: text('default_value', { mode: 'json' }),
    rules: text('rules', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('form_fields_form_idx').on(t.formId, t.position)],
)
export type FormFieldRow = typeof formFields.$inferSelect

/**
 * Form versions (FFM-008): one per publish, never per keystroke, so the
 * history is a list of what submitters saw. `definition` holds the field
 * set, conditions, validation rules and the consent text (FRS-006 rule 5),
 * never submissions.
 */
export const formVersions = table(
  'form_versions',
  {
    id: text('id').primaryKey(),
    formId: text('form_id')
      .notNull()
      .references(() => forms.id),
    definition: text('definition', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    consentText: text('consent_text').notNull().default(''),
    publishedBy: text('published_by').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('form_versions_form_idx').on(t.formId, t.createdAt)],
)
export type FormVersionRow = typeof formVersions.$inferSelect

/**
 * Idempotency keys (FRS-004): unique per form, stored hashed (rule 9), so a
 * retried submit returns the original row instead of writing a second one.
 */
export const formSubmissionKeys = table(
  'form_submission_keys',
  {
    formId: text('form_id')
      .notNull()
      .references(() => forms.id),
    keyHash: text('key_hash').notNull(),
    rowId: text('row_id').notNull(),
    formVersionId: text('form_version_id'),
    createdAt: text('created_at').notNull(),
  },
  (t) => [uniqueIndex('form_submission_keys_unique_idx').on(t.formId, t.keyHash)],
)
export type FormSubmissionKeyRow = typeof formSubmissionKeys.$inferSelect

/**
 * Submission tokens (FRS-009): single-purpose, one per submission, lets the
 * submitter see their own confirmation and nothing else (rules 2 and 8).
 * Stored hashed like the idempotency keys.
 */
export const formSubmissionTokens = table(
  'form_submission_tokens',
  {
    tokenHash: text('token_hash').primaryKey(),
    rowId: text('row_id').notNull(),
    formId: text('form_id')
      .notNull()
      .references(() => forms.id),
    expiresAt: text('expires_at').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('form_submission_tokens_row_idx').on(t.rowId)],
)
export type FormSubmissionTokenRow = typeof formSubmissionTokens.$inferSelect

/**
 * Form drafts (FFM-004): server-side answers for save-and-resume, kept 30
 * days (`proposal`, rule 5) and deleted on submit (rule 6). The token hash
 * identifies the draft; the answers never live in the browser token
 * (rule 4).
 */
export const formDrafts = table(
  'form_drafts',
  {
    id: text('id').primaryKey(),
    formId: text('form_id')
      .notNull()
      .references(() => forms.id),
    tokenHash: text('token_hash').notNull(),
    answers: text('answers', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    createdAt: text('created_at').notNull(),
    expiresAt: text('expires_at').notNull(),
  },
  (t) => [index('form_drafts_token_idx').on(t.tokenHash)],
)
export type FormDraftRow = typeof formDrafts.$inferSelect

/**
 * Abuse counters (FRS-005): refused submissions aggregated per form, kind
 * and day. No raw client addresses are stored, only a salted hash inside
 * `kind`-scoped bookkeeping done by the repo (rule 10 and the Data note).
 */
export const formAbuseEvents = table(
  'form_abuse_events',
  {
    id: text('id').primaryKey(),
    formId: text('form_id')
      .notNull()
      .references(() => forms.id),
    kind: text('kind').notNull(),
    day: text('day').notNull(),
    count: integer('count').notNull().default(0),
  },
  (t) => [index('form_abuse_events_form_day_idx').on(t.formId, t.day)],
)
export type FormAbuseEventRow = typeof formAbuseEvents.$inferSelect

/**
 * Form uploads (FFM-006): file metadata for submissions; bytes live in the
 * shared media storage keyed by hash (rule 4: the same file twice is stored
 * once).
 */
export const formUploads = table(
  'form_uploads',
  {
    id: text('id').primaryKey(),
    formId: text('form_id')
      .notNull()
      .references(() => forms.id),
    submissionId: text('submission_id'),
    hash: text('hash').notNull(),
    filename: text('filename').notNull(),
    mime: text('mime').notNull(),
    bytes: integer('bytes').notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('form_uploads_form_idx').on(t.formId), index('form_uploads_hash_idx').on(t.hash)],
)
export type FormUploadRow = typeof formUploads.$inferSelect

/**
 * Submissions (FRS-002): the response rows. The spec's rule is "no second
 * store — the response is a database row"; database row persistence does
 * not exist in the tree yet (the typed contracts from bundle 5 are
 * storage-free), so this side table is the row store the spec allows
 * ("new columns on the row or a side table"), keyed by the database the
 * form targets. When database row persistence lands, these rows reconcile
 * onto it. `values` is the cell map keyed by property id; `status` is the
 * inbox triage state (new, read, archived); `submitterAccountId` is null
 * for anonymous (FRS-006 rule 3); `editPrevious` keeps the pre-edit values
 * so the owner can see what changed (FRS-009 rule 6).
 */
export const formSubmissions = table(
  'form_submissions',
  {
    id: text('id').primaryKey(),
    // No FK to forms: deleting a form deletes no rows (FFM-001 rule 7), so
    // a submission can outlive its form by design.
    formId: text('form_id').notNull(),
    formVersionId: text('form_version_id'),
    databaseId: text('database_id').notNull(),
    title: text('title').notNull().default(''),
    values: text('values', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    status: text('status').$type<'new' | 'read' | 'archived'>().notNull().default('new'),
    submitterAccountId: text('submitter_account_id'),
    // EMB-004 rule 2: a single-question embed answers one question and marks
    // the response partial, so analytics can count it apart (rule 9).
    partial: integer('partial').notNull().default(0),
    editedAt: text('edited_at'),
    editPrevious: text('edit_previous', { mode: 'json' }).$type<Record<string, unknown> | null>(),
    /** TMF-001 rule 4: when the attempt's clock started, and whether the person
     * or the clock sent this response. Stored, never inferred later, so the
     * inbox can tell an expired response from a deliberate one. */
    startedAt: text('started_at'),
    submittedBy: text('submitted_by').$type<'person' | 'timeout'>(),
    extensionMinutes: integer('extension_minutes'),
    /** FPF-002 rule 3: which prefilled fields the person changed. Marks only; the
     * prefilled original is never stored (rule 6). Null when nothing was prefilled. */
    prefill: text('prefill', { mode: 'json' }).$type<Record<string, { changed: boolean }> | null>(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [
    index('form_submissions_partial_idx').on(t.formId, t.partial),
    index('form_submissions_form_idx').on(t.formId, t.createdAt),
    index('form_submissions_database_idx').on(t.databaseId),
  ],
)
export type FormSubmissionRow = typeof formSubmissions.$inferSelect

/**
 * Attempts on a timed form (TMF-001, spec 14.127). One row per respondent's
 * run: the token hash (never the token), the minutes granted at start, any
 * extension, and when it was submitted. The clock is server state, so a
 * refresh or a second tab finds the same start and buys no time.
 */
export const formAttempts = table(
  'form_attempts',
  {
    tokenHash: text('token_hash').primaryKey(),
    formId: text('form_id')
      .notNull()
      .references(() => forms.id),
    startedAt: text('started_at').notNull(),
    minutes: integer('minutes').notNull(),
    extensionMinutes: integer('extension_minutes').notNull().default(0),
    submittedAt: text('submitted_at'),
  },
  (t) => [index('form_attempts_form_idx').on(t.formId, t.startedAt)],
)
export type FormAttemptRow = typeof formAttempts.$inferSelect

/**
 * Deletion requests (FRS-006 rule 10): a submitter cannot delete their own
 * response in the first release; they ask the owner, and the request lands
 * here as a task. No FK to forms or submissions: a request must outlive a
 * deleted form so the owner can still see it was made.
 */
export const formDeletionRequests = table(
  'form_deletion_requests',
  {
    id: text('id').primaryKey(),
    formId: text('form_id').notNull(),
    submissionId: text('submission_id').notNull(),
    status: text('status').$type<'open' | 'deleted' | 'declined'>().notNull().default('open'),
    createdAt: text('created_at').notNull(),
    resolvedAt: text('resolved_at'),
    resolvedBy: text('resolved_by'),
  },
  (t) => [index('form_deletion_requests_form_idx').on(t.formId, t.status)],
)
export type FormDeletionRequestRow = typeof formDeletionRequests.$inferSelect

/**
 * Owner-action log for forms (FRS-005 rule 8 "the action is logged", FFM-008
 * restore): who did what, with a small JSON detail (counts and ids, never
 * response bodies).
 */
export const formAuditLog = table(
  'form_audit_log',
  {
    id: text('id').primaryKey(),
    formId: text('form_id').notNull(),
    actor: text('actor').notNull(),
    action: text('action').notNull(),
    detail: text('detail', { mode: 'json' }).$type<Record<string, unknown>>().notNull(),
    createdAt: text('created_at').notNull(),
  },
  (t) => [index('form_audit_log_form_idx').on(t.formId, t.createdAt)],
)
export type FormAuditLogRow = typeof formAuditLog.$inferSelect

/**
 * Embed settings (EMB-001): one row per form that may be framed. `mode` is
 * 'restricted' (only these origins) or 'anyone' (every HTTPS origin); an empty
 * `allowedOrigins` in restricted mode means nobody may embed. Stored per form
 * and audited, because it decides who can show someone else's form (rule 10).
 */
export const formEmbeds = table('form_embeds', {
  formId: text('form_id')
    .primaryKey()
    .references(() => forms.id),
  mode: text('mode').$type<'restricted' | 'anyone'>().notNull().default('restricted'),
  allowedOrigins: text('allowed_origins', { mode: 'json' }).$type<string[]>().notNull(),
  // EMB-004 rule 4: the owner may turn off the "open the full form" link a
  // single-question embed offers after submission. On unless turned off.
  singleQuestionFullLink: integer('single_question_full_link').notNull().default(1),
  createdAt: text('created_at').notNull(),
  updatedAt: text('updated_at').notNull(),
})
export type FormEmbedRow = typeof formEmbeds.$inferSelect

/**
 * Upload bytes by content hash (FFM-006 rule 4): the same file uploaded twice
 * is stored once and every `form_uploads` row references it. Bytes are kept
 * as base64 text because the schema has no blob column type anywhere yet;
 * this table is the single place to swap for file storage later.
 */
export const formUploadBlobs = table('form_upload_blobs', {
  hash: text('hash').primaryKey(),
  mime: text('mime').notNull(),
  bytes: integer('bytes').notNull(),
  dataBase64: text('data_base64').notNull(),
  createdAt: text('created_at').notNull(),
})
export type FormUploadBlobRow = typeof formUploadBlobs.$inferSelect
