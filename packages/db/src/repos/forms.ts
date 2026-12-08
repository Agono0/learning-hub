/**
 * Forms repository (bundle 9 slice 9b, spec 14.2/14.3).
 *
 * Persistence for the form model: forms and fields (FFM-001/002), published
 * versions (FFM-008), submissions with idempotency (FRS-004), submitter
 * tokens (FRS-009), drafts (FFM-004) and abuse counters (FRS-005). The
 * validation rules themselves live in `@learning-hub/core/forms`; this repo
 * stores outcomes and never re-implements a rule.
 */
import { and, asc, desc, eq, gt, gte, inArray, isNull, lte, lt, notInArray, sql } from 'drizzle-orm'
import {
  planRestore,
  readRatingAnswer,
  selectBurst,
  type VersionDefinition,
} from '@learning-hub/core/forms'
import { randomBytes, createHash } from 'node:crypto'
import type { CellValue } from '@learning-hub/core/databases/index'
import { getDb, type LearningHubDB } from '../client'
import { withTransaction, type Transaction } from '../transaction'
import { createStoredDatabaseRow } from './database-rows'
import {
  databases,
  formAbuseEvents,
  formAttempts,
  formAuditLog,
  formEmbeds,
  formUploadBlobs,
  formUploads,
  formDeletionRequests,
  formDrafts,
  formFields,
  formSubmissionKeys,
  formSubmissions,
  formResponseIdentities,
  formSubmissionTokens,
  formVersions,
  forms,
  type FormAttemptRow,
  workspacePages,
  type FormDeletionRequestRow,
  type FormEmbedRow,
  type FormFieldRow,
  type FormRow,
  type FormSubmissionRow,
  type FormVersionRow,
} from '../schema'

export type { FormEmbedRow, FormFieldRow, FormRow, FormSubmissionRow, FormVersionRow }

/**
 * The form's embed settings (EMB-001), or null when the owner never touched
 * them — which means the default: restricted, nobody may frame the form.
 */
export function readFormEmbed(formId: string, db: LearningHubDB = getDb()): FormEmbedRow | null {
  return db.select().from(formEmbeds).where(eq(formEmbeds.formId, formId)).get() ?? null
}

/**
 * Store the form's embed settings (EMB-001 rule 10). The audit row is written
 * by the caller through `logFormAction` with `embed.settings.changed`, because
 * the actor is the route's business, not the repo's.
 */
export function upsertFormEmbed(
  formId: string,
  input: {
    mode: 'restricted' | 'anyone'
    allowedOrigins: string[]
    /** EMB-004 rule 4: whether a single-question embed links to the full form. */
    singleQuestionFullLink?: boolean
  },
  db: LearningHubDB = getDb(),
): FormEmbedRow {
  const now = nowIso()
  const link = input.singleQuestionFullLink === false ? 0 : 1
  db.insert(formEmbeds)
    .values({
      formId,
      mode: input.mode,
      allowedOrigins: input.allowedOrigins,
      singleQuestionFullLink: link,
      createdAt: now,
      updatedAt: now,
    })
    .onConflictDoUpdate({
      target: formEmbeds.formId,
      set: {
        mode: input.mode,
        allowedOrigins: input.allowedOrigins,
        // Omitted means unchanged, so an older caller never resets the switch.
        ...(input.singleQuestionFullLink === undefined ? {} : { singleQuestionFullLink: link }),
        updatedAt: now,
      },
    })
    .run()
  return readFormEmbed(formId, db)!
}

const newId = (prefix: string) => `${prefix}_${randomBytes(12).toString('hex')}`
const nowIso = () => new Date().toISOString()

/** Hash a token or key for storage (FRS-004 rule 9, FRS-009): a leaked
 * table can never be used to replay a submission or read a confirmation. */
export const hashSecret = (value: string) => createHash('sha256').update(value).digest('hex')

/** An unguessable public link id (FRS-001 rule 3), separate from the form id. */
const newPublicId = () => `f${randomBytes(16).toString('base64url')}`

// ─── Forms ──────────────────────────────────────────────────────────────────

export interface CreateFormInput {
  databaseId: string
  workspaceId: string
  ownerId: string
  title: string
  description?: string
  settings: Record<string, unknown>
}

export function createForm(input: CreateFormInput, db: LearningHubDB = getDb()): FormRow {
  const now = nowIso()
  const row: FormRow = {
    id: newId('form'),
    databaseId: input.databaseId,
    workspaceId: input.workspaceId,
    ownerId: input.ownerId,
    title: input.title,
    description: input.description ?? '',
    state: 'draft',
    publicId: null,
    publicIdRotatedAt: null,
    opensAt: null,
    opensAtTz: null,
    closesAt: null,
    timeLimitMinutes: null,
    maxResponses: null,
    closedReason: null,
    // ORP-001: a new form starts with the limit off, the column's own default.
    oneResponsePer: 'off',
    settings: input.settings,
    createdAt: now,
    updatedAt: now,
  }
  db.insert(forms).values(row).run()
  return row
}

export function getForm(id: string, db: LearningHubDB = getDb()): FormRow | null {
  return db.select().from(forms).where(eq(forms.id, id)).get() ?? null
}

/**
 * The form with this id, only when it lives in this workspace.
 *
 * `getForm` answers by id alone, and a form row carries the workspace it belongs to. A handler that
 * loaded by id and then used the row was acting on a row in a workspace the request had not named,
 * so the load itself takes the workspace and answers null when the two disagree. Null is the same
 * answer an unknown id gets, so a refusal never confirms that the form exists elsewhere.
 */
export function getFormInWorkspace(
  id: string,
  workspaceId: string,
  db: LearningHubDB = getDb(),
): FormRow | null {
  return (
    db
      .select()
      .from(forms)
      .where(and(eq(forms.id, id), eq(forms.workspaceId, workspaceId)))
      .get() ?? null
  )
}

export function getFormByPublicId(publicId: string, db: LearningHubDB = getDb()): FormRow | null {
  return db.select().from(forms).where(eq(forms.publicId, publicId)).get() ?? null
}

/** Every form in a workspace, oldest first. The date watcher picker reads this. */
export function listFormsByWorkspace(workspaceId: string, db: LearningHubDB = getDb()): FormRow[] {
  return db
    .select()
    .from(forms)
    .where(eq(forms.workspaceId, workspaceId))
    .orderBy(asc(forms.createdAt))
    .all()
}

export function listFormsByDatabase(databaseId: string, db: LearningHubDB = getDb()): FormRow[] {
  return db
    .select()
    .from(forms)
    .where(eq(forms.databaseId, databaseId))
    .orderBy(asc(forms.createdAt))
    .all()
}

/**
 * The forms list, with the three facts a list needs and the form row does not
 * carry (FLS-001, spec 14.113): the name of the page the form lives on, when
 * it last moved, and how many real responses it holds.
 *
 * The page name comes from the database's own page, so "the form on the
 * onboarding page" is findable by the page's words (FLS-002 rule 2), which is
 * how owners actually remember forms. A form whose database row or page is
 * gone keeps its place in the list with an empty page name rather than
 * disappearing, because a broken form is exactly the one an owner is hunting.
 *
 * Activity is the latest of three facts (rule 4): the last response, the last
 * edit (`updated_at`) and the last publish (the newest version). The three are
 * computed here rather than stored, so a fact can never fall out of date.
 */
export interface FormListRow extends FormRow {
  /** The database page's title; empty when the page is gone. */
  pageName: string
  /** Newest submitted response, or null. */
  lastResponseAt: string | null
  /** Newest published version, or null. */
  lastPublishedAt: string | null
  /** The latest of the three; never empty, because a form has a created time. */
  lastActivityAt: string
  /** Submitted responses only. Spec 14.81's junk flag is not in the schema
   * yet; when it lands its count subtracts here and nowhere else. */
  responseCount: number
}

export function listFormsForList(databaseId: string, db: LearningHubDB = getDb()): FormListRow[] {
  const rows = db
    .select({ form: forms, pageName: workspacePages.title })
    .from(forms)
    .leftJoin(databases, eq(databases.id, forms.databaseId))
    .leftJoin(workspacePages, eq(workspacePages.id, databases.pageId))
    .where(eq(forms.databaseId, databaseId))
    .orderBy(asc(forms.createdAt))
    .all()
  if (rows.length === 0) return []
  const ids = rows.map((r) => r.form.id)

  // Two grouped reads rather than one per form: the list is bounded by a
  // workspace, but a query per row is how a list of forty forms becomes forty
  // round trips.
  const responseStats = db
    .select({
      formId: formSubmissions.formId,
      count: sql<number>`count(*)`,
      last: sql<string | null>`max(${formSubmissions.createdAt})`,
    })
    .from(formSubmissions)
    .where(inArray(formSubmissions.formId, ids))
    .groupBy(formSubmissions.formId)
    .all()
  const publishStats = db
    .select({
      formId: formVersions.formId,
      last: sql<string | null>`max(${formVersions.createdAt})`,
    })
    .from(formVersions)
    .where(inArray(formVersions.formId, ids))
    .groupBy(formVersions.formId)
    .all()

  const responses = new Map(responseStats.map((s) => [s.formId, s]))
  const publishes = new Map(publishStats.map((s) => [s.formId, s.last]))
  return rows.map(({ form, pageName }) => {
    const response = responses.get(form.id)
    const lastResponseAt = response?.last ?? null
    const lastPublishedAt = publishes.get(form.id) ?? null
    const lastActivityAt =
      [form.updatedAt, lastResponseAt, lastPublishedAt]
        .filter((v): v is string => typeof v === 'string' && v.length > 0)
        .sort()
        .at(-1) ?? form.createdAt
    return {
      ...form,
      pageName: pageName ?? '',
      lastResponseAt,
      lastPublishedAt,
      lastActivityAt,
      responseCount: response?.count ?? 0,
    }
  })
}

export function updateForm(
  id: string,
  patch: Partial<
    Pick<
      FormRow,
      | 'title'
      | 'description'
      | 'state'
      | 'publicId'
      | 'publicIdRotatedAt'
      | 'opensAt'
      | 'opensAtTz'
      | 'closesAt'
      | 'maxResponses'
      | 'timeLimitMinutes'
      | 'closedReason'
      | 'oneResponsePer'
      | 'settings'
    >
  >,
  db: LearningHubDB = getDb(),
): void {
  db.update(forms)
    .set({ ...patch, updatedAt: nowIso() })
    .where(eq(forms.id, id))
    .run()
}

/**
 * Delete a form (FFM-001 rule 7): the view and its metadata go, the
 * submissions stay — deleting a form deletes no rows.
 */
export function deleteForm(id: string, db: LearningHubDB = getDb()): void {
  // Every table that references forms.id is cleared here, in one transaction. Four of the nine used
  // to be missed - abuse counters, uploads, open attempts and the embed setting - so a form that had
  // any of them threw `FOREIGN KEY constraint failed` on the parent delete, after its fields,
  // versions, tokens and drafts were already gone: the form survived, stripped, with no way back.
  // Submissions stay (FFM-001 rule 7 - a submission outlives its form), which is why
  // form_submissions carries no foreign key.
  withTransaction((tx) => {
    tx.delete(formFields).where(eq(formFields.formId, id)).run()
    tx.delete(formVersions).where(eq(formVersions.formId, id)).run()
    tx.delete(formSubmissionKeys).where(eq(formSubmissionKeys.formId, id)).run()
    tx.delete(formSubmissionTokens).where(eq(formSubmissionTokens.formId, id)).run()
    tx.delete(formDrafts).where(eq(formDrafts.formId, id)).run()
    tx.delete(formAbuseEvents).where(eq(formAbuseEvents.formId, id)).run()
    tx.delete(formUploads).where(eq(formUploads.formId, id)).run()
    tx.delete(formAttempts).where(eq(formAttempts.formId, id)).run()
    tx.delete(formEmbeds).where(eq(formEmbeds.formId, id)).run()
    tx.delete(forms).where(eq(forms.id, id)).run()
  }, db)
}

/**
 * Count forms on a database (FFM-001 rule 8): the delete confirmation
 * names this count.
 */
export function countFormsByDatabase(databaseId: string, db: LearningHubDB = getDb()): number {
  return (
    db
      .select({ n: sql<number>`count(*)` })
      .from(forms)
      .where(eq(forms.databaseId, databaseId))
      .get()?.n ?? 0
  )
}

/**
 * Copy a form (FFM-001 rule 9, FFM-008 rule 1): fields, labels, conditions
 * and settings duplicate; published links and drafts never carry over.
 */
export function copyForm(id: string, db: LearningHubDB = getDb()): FormRow {
  const source = getForm(id, db)
  if (!source) throw new Error(`Unknown form ${id}`)
  const copy = createForm(
    {
      databaseId: source.databaseId,
      workspaceId: source.workspaceId,
      ownerId: source.ownerId,
      title: `${source.title} (copy)`,
      description: source.description,
      settings: source.settings,
    },
    db,
  )
  const fields = listFormFields(id, db)
  for (const field of fields) {
    addFormField(copy.id, { ...field, id: undefined }, db)
  }
  return copy
}

// ─── Fields ─────────────────────────────────────────────────────────────────

export function listFormFields(formId: string, db: LearningHubDB = getDb()): FormFieldRow[] {
  return db
    .select()
    .from(formFields)
    .where(eq(formFields.formId, formId))
    .orderBy(asc(formFields.position))
    .all()
}

export function addFormField(
  formId: string,
  input: Omit<FormFieldRow, 'id' | 'formId' | 'createdAt'> & { id?: string },
  db: LearningHubDB = getDb(),
): FormFieldRow {
  const row: FormFieldRow = {
    id: input.id ?? newId('ff'),
    formId,
    propertyId: input.propertyId,
    propertyType: input.propertyType,
    label: input.label,
    help: input.help,
    required: input.required,
    readOnly: input.readOnly,
    position: input.position,
    sectionId: input.sectionId,
    defaultValue: input.defaultValue,
    rules: input.rules,
    createdAt: nowIso(),
  }
  db.insert(formFields).values(row).run()
  return row
}

export function getFormField(fieldId: string, db: LearningHubDB = getDb()): FormFieldRow | null {
  return db.select().from(formFields).where(eq(formFields.id, fieldId)).get() ?? null
}

/** Edit one field (FFM-002). The property link and type never change here:
 * a different property is a different field, and a retyped property marks
 * the field broken instead of being converted (rule 8). */
export function updateFormField(
  fieldId: string,
  patch: Partial<
    Pick<FormFieldRow, 'label' | 'help' | 'required' | 'readOnly' | 'rules' | 'defaultValue'>
  >,
  db: LearningHubDB = getDb(),
): FormFieldRow | null {
  if (Object.keys(patch).length > 0)
    db.update(formFields).set(patch).where(eq(formFields.id, fieldId)).run()
  return getFormField(fieldId, db)
}

/** Set the field order (FFM-004). `orderedIds` must be exactly this form's
 * field ids, each once; anything else changes nothing and returns false, so
 * a stale browser list can never drop or duplicate a field. */
export function reorderFormFields(
  formId: string,
  orderedIds: string[],
  db: LearningHubDB = getDb(),
): boolean {
  const current = listFormFields(formId, db).map((f) => f.id)
  const same =
    orderedIds.length === current.length &&
    new Set(orderedIds).size === orderedIds.length &&
    current.every((id) => orderedIds.includes(id))
  if (!same) return false
  orderedIds.forEach((id, position) =>
    db.update(formFields).set({ position }).where(eq(formFields.id, id)).run(),
  )
  return true
}

export function deleteFormField(fieldId: string, db: LearningHubDB = getDb()): void {
  db.delete(formFields).where(eq(formFields.id, fieldId)).run()
}

// ─── Versions ───────────────────────────────────────────────────────────────

/**
 * Publish (FFM-008 rule 2): a version is written on every publish, holding
 * the field set, conditions, rules and the consent text (FRS-006 rule 5) —
 * never submissions. Returns the version; the caller sets the state and the
 * public id (created on first publish, kept on reopen: FRS-001 rule 5).
 */
export function publishFormVersion(
  formId: string,
  publishedBy: string,
  db: LearningHubDB = getDb(),
): FormVersionRow {
  const form = getForm(formId, db)
  if (!form) throw new Error(`Unknown form ${formId}`)
  const fields = listFormFields(formId, db)
  const settings = form.settings as { consentText?: string }
  const version: FormVersionRow = {
    id: newId('fv'),
    formId,
    definition: { fields, settings: form.settings },
    consentText: settings.consentText ?? '',
    publishedBy,
    createdAt: nowIso(),
  }
  db.insert(formVersions).values(version).run()
  if (!form.publicId) updateForm(formId, { publicId: newPublicId() }, db)
  return version
}

export function listFormVersions(formId: string, db: LearningHubDB = getDb()): FormVersionRow[] {
  return db
    .select()
    .from(formVersions)
    .where(eq(formVersions.formId, formId))
    .orderBy(desc(formVersions.createdAt))
    .all()
}

export function getFormVersion(
  versionId: string,
  db: LearningHubDB = getDb(),
): FormVersionRow | null {
  return db.select().from(formVersions).where(eq(formVersions.id, versionId)).get() ?? null
}

/**
 * Rotate the public link (FRS-005 rule 9): the old link stops at once.
 * Invite-token handling is the share-channel path's job; this repo only
 * moves the link id and stamps the rotation.
 */
export function rotateFormLink(formId: string, db: LearningHubDB = getDb()): string {
  const publicId = newPublicId()
  updateForm(formId, { publicId, publicIdRotatedAt: nowIso() }, db)
  return publicId
}

// ─── Submissions and idempotency ────────────────────────────────────────────

export interface SubmitInput {
  formId: string
  formVersionId: string | null
  databaseId: string
  title?: string
  values: Record<string, unknown>
  submitterAccountId?: string | null
  /** The raw idempotency key (FRS-004 rule 1), already form-scoped by the
   * caller; stored hashed (rule 9). Undefined for draft-driven submits
   * (rule 8). */
  idempotencyKey?: string
  /** TMF-001 rule 4: a timed attempt's start, how the response was sent, and
   * any extension granted. Null on an untimed form, which is most of them. */
  startedAt?: string | null
  submittedBy?: 'person' | 'timeout' | null
  extensionMinutes?: number | null
  /** FPF-002 rule 3: marks for prefilled fields only, never the prefilled values. */
  prefill?: Record<string, { changed: boolean }> | null
  /** EMB-004 rule 2: a single-question embed's answer. The row keeps the same
   * shape as a full submission and only this marker differs, so analytics can
   * count it apart and the inbox can say which questions were not asked. */
  partial?: boolean
}

export type SubmitOutcome =
  | { kind: 'created'; submission: FormSubmissionRow; token: string }
  | { kind: 'duplicate'; submission: FormSubmissionRow }
  | { kind: 'conflict' }

/**
 * Record a submission (FRS-004): the same key twice returns the original
 * row and writes nothing new (rule 2); the same key with a different body
 * is a conflict (rule 3). The submitter token (FRS-009) is returned raw
 * once and stored hashed; it reads this submission and no other (rule 2).
 */
export function recordSubmission(input: SubmitInput, db: LearningHubDB = getDb()): SubmitOutcome {
  const now = nowIso()
  if (input.idempotencyKey) {
    const keyHash = hashSecret(`${input.formId}:${input.idempotencyKey}`)
    const existing = db
      .select()
      .from(formSubmissionKeys)
      .where(
        and(eq(formSubmissionKeys.formId, input.formId), eq(formSubmissionKeys.keyHash, keyHash)),
      )
      .get()
    if (existing) {
      const original = db
        .select()
        .from(formSubmissions)
        .where(eq(formSubmissions.id, existing.rowId))
        .get()
      if (!original) return { kind: 'conflict' }
      // Rule 3: a repeat with a different body is refused as a conflict.
      if (JSON.stringify(original.values) !== JSON.stringify(input.values))
        return { kind: 'conflict' }
      return { kind: 'duplicate', submission: original }
    }
  }
  // FRS-004 and FRS-009: the submission row, its idempotency key and its token are one unit.
  // Without a transaction a throw after the row lands leaves a submission with no key, so the
  // retry the key exists to absorb writes a second row instead of returning the first.
  return withTransaction((tx) => {
    const submission = insertSubmission(input, now, tx)
    if (input.idempotencyKey)
      tx.insert(formSubmissionKeys)
        .values({
          formId: input.formId,
          keyHash: hashSecret(`${input.formId}:${input.idempotencyKey}`),
          rowId: submission.id,
          formVersionId: input.formVersionId,
          createdAt: now,
        })
        .run()
    const token = insertSubmissionToken(input.formId, submission.id, tx)
    return { kind: 'created', submission, token }
  }, db)
}

function insertSubmission(
  input: SubmitInput,
  now: string,
  db: LearningHubDB | Transaction,
): FormSubmissionRow {
  const row: FormSubmissionRow = {
    id: newId('sub'),
    formId: input.formId,
    formVersionId: input.formVersionId,
    databaseId: input.databaseId,
    title: input.title ?? '',
    values: input.values,
    status: 'new',
    submitterAccountId: input.submitterAccountId ?? null,
    partial: input.partial ? 1 : 0,
    editedAt: null,
    editPrevious: null,
    startedAt: input.startedAt ?? null,
    submittedBy: input.submittedBy ?? null,
    extensionMinutes: input.extensionMinutes ?? null,
    prefill: input.prefill ?? null,
    createdAt: now,
  }
  db.insert(formSubmissions).values(row).run()
  return row
}

function insertSubmissionToken(
  formId: string,
  rowId: string,
  db: LearningHubDB | Transaction,
): string {
  const token = `fst.${randomBytes(24).toString('base64url')}`
  const expires = new Date(Date.now() + 24 * 3600 * 1000).toISOString()
  db.insert(formSubmissionTokens)
    .values({
      tokenHash: hashSecret(token),
      rowId,
      formId,
      expiresAt: expires,
      createdAt: nowIso(),
    })
    .run()
  return token
}

/** Read a submission by its raw token (FRS-009 rule 2): one token reads one
 * submission, and an expired token reads nothing. */
export function getSubmissionByToken(
  token: string,
  now: string,
  db: LearningHubDB = getDb(),
): FormSubmissionRow | null {
  const row = db
    .select()
    .from(formSubmissionTokens)
    .where(eq(formSubmissionTokens.tokenHash, hashSecret(token)))
    .get()
  if (!row || row.expiresAt < now) return null
  return db.select().from(formSubmissions).where(eq(formSubmissions.id, row.rowId)).get() ?? null
}

/**
 * Edit a submission inside the window (FRS-009 rules 3 to 6): the previous
 * values are kept so the owner sees the edit; validation is the caller's
 * job (rule 5).
 */
export function editSubmission(
  id: string,
  values: Record<string, unknown>,
  db: LearningHubDB = getDb(),
): void {
  const current = db.select().from(formSubmissions).where(eq(formSubmissions.id, id)).get()
  if (!current) throw new Error(`Unknown submission ${id}`)
  db.update(formSubmissions)
    .set({ values, editPrevious: current.values, editedAt: nowIso() })
    .where(eq(formSubmissions.id, id))
    .run()
}

/**
 * One response by id (RLK-001 rule 1): the address of a single response is the
 * response id and nothing else. A row that is gone returns null, so the caller
 * answers with the ordinary not-found rather than a tombstone (rule 4).
 */
export function getSubmission(
  formId: string,
  id: string,
  db: LearningHubDB = getDb(),
): FormSubmissionRow | null {
  return (
    db
      .select()
      .from(formSubmissions)
      .where(and(eq(formSubmissions.formId, formId), eq(formSubmissions.id, id)))
      .get() ?? null
  )
}

/** Inbox listing (FRS-002 rules 1, 5 and 6): cursor paginated, bounded. */
export function listSubmissions(
  formId: string,
  opts: {
    status?: 'new' | 'read' | 'archived'
    cursor?: string
    limit?: number
    /** EMB-004 rule 9: `exclude` leaves single-question answers out (the CSV
     * export and the completion rate), `only` reads just them (the count the
     * inbox shows beside the complete ones). */
    partial?: 'only' | 'exclude'
  } = {},
  db: LearningHubDB = getDb(),
): { rows: FormSubmissionRow[]; nextCursor: string | null } {
  const limit = Math.min(Math.max(opts.limit ?? 50, 1), 200)
  const conditions = [eq(formSubmissions.formId, formId)]
  if (opts.status) conditions.push(eq(formSubmissions.status, opts.status))
  if (opts.partial === 'only') conditions.push(eq(formSubmissions.partial, 1))
  if (opts.partial === 'exclude') conditions.push(eq(formSubmissions.partial, 0))
  // Keyset pagination (API-003): the cursor is `createdAt|id` of the last
  // row, and the next page is everything strictly older in the (createdAt,
  // id) descending order, so ties on the timestamp never skip or repeat.
  if (opts.cursor) {
    const [cursorTs, cursorId] = opts.cursor.split('|')
    conditions.push(
      sql`(${formSubmissions.createdAt} < ${cursorTs}) OR (${formSubmissions.createdAt} = ${cursorTs} AND ${formSubmissions.id} < ${cursorId})`,
    )
  }
  const rows = db
    .select()
    .from(formSubmissions)
    .where(and(...conditions))
    .orderBy(desc(formSubmissions.createdAt), desc(formSubmissions.id))
    .limit(limit + 1)
    .all()
  const page = rows.slice(0, limit)
  const last = page[page.length - 1]
  const nextCursor = rows.length > limit && last ? `${last.createdAt}|${last.id}` : null
  return { rows: page, nextCursor }
}

export function setSubmissionStatus(
  ids: string[],
  status: 'new' | 'read' | 'archived',
  db: LearningHubDB = getDb(),
): void {
  for (const id of ids)
    db.update(formSubmissions).set({ status }).where(eq(formSubmissions.id, id)).run()
}

/**
 * How many responses a form has. The default counts every row, which is what
 * a response cap means (FRS-008): a single-question answer is still an answer
 * that arrived. `partial: 'exclude'` is the analytics and export reading
 * (EMB-004 rule 9): only whole-form submissions, so a completion rate is not
 * diluted by someone who answered one question on someone else's site.
 */
export function countSubmissions(
  formId: string,
  opts: { partial?: 'only' | 'exclude' } = {},
  db: LearningHubDB = getDb(),
): number {
  const conditions = [eq(formSubmissions.formId, formId)]
  if (opts.partial === 'only') conditions.push(eq(formSubmissions.partial, 1))
  if (opts.partial === 'exclude') conditions.push(eq(formSubmissions.partial, 0))
  return (
    db
      .select({ n: sql<number>`count(*)` })
      .from(formSubmissions)
      .where(and(...conditions))
      .get()?.n ?? 0
  )
}

/**
 * Delete a response (FRS-002 rule 10): the response is the row, so this
 * deletes it; the confirmation in the UI offers archive instead.
 */
export function deleteSubmission(id: string, db: LearningHubDB = getDb()): void {
  db.delete(formSubmissions).where(eq(formSubmissions.id, id)).run()
}

// ─── Drafts (FFM-004) ───────────────────────────────────────────────────────

/** A draft token: 192 bits from the platform CSPRNG in base64url, prefixed so
 * a value seen in a log is recognisable as a draft token and nothing else. */
function newDraftToken(): string {
  return `fdt.${randomBytes(24).toString('base64url')}`
}

/** Save a draft (rule 5): kept 30 days (`proposal`), identified by a hashed
 * token; the answers never live in the browser token (rule 4).
 *
 * The token is issued here and only here (#3518 item 2): a save that brings none
 * is issued a fresh 192-bit token, and a save that brings one is a resume, so that
 * token must already name a row. A token that names nothing is refused
 * (`draft_token_unknown`) instead of being stored, because storing it would let the
 * caller choose the only credential that reads the answers back, and the resume
 * route's reason ("random, stored only as a sha256 hash") would be true of the
 * server and false of the tree. A token already bound to another form is refused
 * too (`draft_token_taken`) rather than rewriting that form's answers (#3518 item
 * 3), and a fresh-token collision is retried instead of detected. */
export type SaveFormDraftResult =
  | { ok: true; token: string }
  | { ok: false; reason: 'draft_token_taken' | 'draft_token_unknown' | 'draft_token_unavailable' }

export function saveFormDraft(
  formId: string,
  requestedToken: string | null,
  answers: Record<string, unknown>,
  retentionDays: number,
  db: LearningHubDB = getDb(),
): SaveFormDraftResult {
  const expiresAt = new Date(Date.now() + retentionDays * 24 * 3600 * 1000).toISOString()
  if (requestedToken) {
    const tokenHash = hashSecret(requestedToken)
    const existing = db.select().from(formDrafts).where(eq(formDrafts.tokenHash, tokenHash)).get()
    // A token belongs to the form it first saved for (#3518 item 3): the same
    // token sent for another form must not rewrite this form's answers.
    // A token names a row this function issued. One that names nothing is refused
    // rather than stored (#3518 item 2): otherwise the caller picks the credential.
    if (!existing) return { ok: false, reason: 'draft_token_unknown' }
    if (existing.formId !== formId) return { ok: false, reason: 'draft_token_taken' }
    db.update(formDrafts).set({ answers, expiresAt }).where(eq(formDrafts.id, existing.id)).run()
    return { ok: true, token: requestedToken }
  }
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const token = newDraftToken()
    const tokenHash = hashSecret(token)
    // A collision must never rewrite another draft: issue a new token instead.
    const existing = db.select().from(formDrafts).where(eq(formDrafts.tokenHash, tokenHash)).get()
    if (existing) continue
    db.insert(formDrafts)
      .values({ id: newId('fd'), formId, tokenHash, answers, createdAt: nowIso(), expiresAt })
      .run()
    return { ok: true, token }
  }
  return { ok: false, reason: 'draft_token_unavailable' }
}

export function getFormDraft(token: string, now: string, db: LearningHubDB = getDb()) {
  const row = db
    .select()
    .from(formDrafts)
    .where(eq(formDrafts.tokenHash, hashSecret(token)))
    .get()
  if (!row || row.expiresAt < now) return null
  return row
}

/** Delete the draft on submit (rule 6): the same draft id cannot produce
 * two rows, because the submit path deletes the draft after the row write.
 * The delete is scoped to the form the submit is for: a token that belongs to
 * another form is inert here, and leaves that form's draft where it was. */
export function deleteFormDraft(token: string, formId: string, db: LearningHubDB = getDb()): void {
  db.delete(formDrafts)
    .where(and(eq(formDrafts.tokenHash, hashSecret(token)), eq(formDrafts.formId, formId)))
    .run()
}

// ─── Abuse counters (FRS-005) ───────────────────────────────────────────────

/** Count one refused submission (rule 7): aggregated per form, kind and
 * day; no raw client address is ever stored (rule 10). */
export function countAbuseEvent(
  formId: string,
  kind: string,
  day: string,
  db: LearningHubDB = getDb(),
): void {
  const existing = db
    .select()
    .from(formAbuseEvents)
    .where(
      and(
        eq(formAbuseEvents.formId, formId),
        eq(formAbuseEvents.kind, kind),
        eq(formAbuseEvents.day, day),
      ),
    )
    .get()
  if (existing) {
    db.update(formAbuseEvents)
      .set({ count: existing.count + 1 })
      .where(eq(formAbuseEvents.id, existing.id))
      .run()
    return
  }
  db.insert(formAbuseEvents)
    .values({ id: newId('fae'), formId, kind, day, count: 1 })
    .run()
}

export function listAbuseCounts(formId: string, db: LearningHubDB = getDb()) {
  return db
    .select()
    .from(formAbuseEvents)
    .where(eq(formAbuseEvents.formId, formId))
    .orderBy(desc(formAbuseEvents.day))
    .all()
}

/**
 * Mirror an accepted submission into the form's database as a real row
 * (spec 14.2 "a form is a database view with its own write path").
 *
 * The database row store (#248) owns row persistence, so this goes through
 * its repo and gets the same page, position and value writes as any other
 * row. `form_submissions` stays the response record (inbox, triage, edits,
 * tokens); this is the second, best-effort write: if the database or a
 * property is gone the response is still safe, so a failure returns null
 * instead of failing the submitter.
 *
 * `values` are keyed by form field id; each field's `propertyId` maps it to
 * the database column. Fields without a property are skipped.
 */
export function mirrorSubmissionToDatabase(
  formId: string,
  databaseId: string,
  values: Record<string, unknown>,
  db: LearningHubDB = getDb(),
): { rowId: string } | null {
  try {
    const stored = db.select().from(databases).where(eq(databases.id, databaseId)).get()
    if (!stored) return null
    const cells: Record<string, CellValue> = {}
    let title = ''
    for (const field of listFormFields(formId, db)) {
      const value = values[field.id]
      if (value === undefined || value === null || value === '') continue
      // The title property is the row page's title, not a stored cell.
      if (field.propertyType === 'title') {
        if (!title && typeof value === 'string') title = value
        continue
      }
      // RSF-001 rule 4: a rating answer carries its scale, but the database
      // column holds the point itself, so the row reads as a number.
      const rating = readRatingAnswer(value)
      cells[field.propertyId] = (rating ? rating.rating : value) as CellValue
    }
    const row = createStoredDatabaseRow(
      databaseId,
      stored.workspaceId,
      { title: title || 'Form response', values: cells, surface: 'commit', viaForm: formId },
      db,
    )
    return { rowId: row.id }
  } catch {
    return null
  }
}

// ─── Audit log, version restore, burst purge, deletion requests ─────────────

/** Append one owner action to the forms log (FRS-005 rule 8). `detail`
 * carries counts and ids only, never response bodies. */
export function logFormAction(
  formId: string,
  actor: string,
  action: string,
  detail: Record<string, unknown>,
  db: LearningHubDB = getDb(),
): void {
  db.insert(formAuditLog)
    .values({ id: newId('fl'), formId, actor, action, detail, createdAt: nowIso() })
    .run()
}

export function listFormLog(formId: string, db: LearningHubDB = getDb()) {
  return db
    .select()
    .from(formAuditLog)
    .where(eq(formAuditLog.formId, formId))
    .orderBy(desc(formAuditLog.createdAt))
    .all()
}

/** The newest version id, which new submissions are recorded against
 * (FFM-008 rule 3); null before the first publish. */
export function latestFormVersionId(formId: string, db: LearningHubDB = getDb()): string | null {
  return listFormVersions(formId, db)[0]?.id ?? null
}

/**
 * Restore a version (FFM-008 rules 4 and 10): the version's fields replace
 * the working set with their original ids, and a NEW version is written, so
 * the versions in between stay. Fields whose property is gone or retyped are
 * restored but reported as broken, and the form moves to `broken` so it
 * cannot accept submissions until the author fixes them. Runs in one
 * transaction-like sequence; the caller must own the form.
 */
export function restoreFormVersion(
  formId: string,
  versionId: string,
  actor: string,
  db: LearningHubDB = getDb(),
): { version: FormVersionRow; brokenFieldIds: string[] } | null {
  const form = getForm(formId, db)
  const old = getFormVersion(versionId, db)
  if (!form || !old || old.formId !== formId) return null
  const definition = old.definition as unknown as VersionDefinition
  const currentProps =
    (form.settings as { properties?: { id: string; type: string; deletedAt: number | null }[] })
      .properties ?? []
  const plan = planRestore(definition, currentProps)
  db.delete(formFields).where(eq(formFields.formId, formId)).run()
  for (const f of plan.fields)
    db.insert(formFields)
      .values({ ...f, formId, createdAt: nowIso() } as never)
      .run()
  // Settings come back from the version, but the property snapshot stays the
  // CURRENT one: it describes the database now, not then.
  const oldSettings = (definition as { settings?: Record<string, unknown> }).settings ?? {}
  updateForm(
    formId,
    {
      settings: { ...oldSettings, properties: currentProps },
      ...(plan.brokenFieldIds.length ? { state: 'broken' as const } : {}),
    },
    db,
  )
  const version = publishFormVersion(formId, actor, db)
  logFormAction(
    formId,
    actor,
    'form.version.restored',
    { fromVersionId: versionId, newVersionId: version.id, brokenFieldIds: plan.brokenFieldIds },
    db,
  )
  return { version, brokenFieldIds: plan.brokenFieldIds }
}

/** Candidate ids for a burst purge: the sample's identical-body responses in
 * the window, not yet archived (FRS-005 rules 3 and 8). */
export function previewBurst(
  formId: string,
  sampleId: string,
  window: { since: string; until: string },
  db: LearningHubDB = getDb(),
): string[] {
  const rows = db
    .select()
    .from(formSubmissions)
    .where(
      and(
        eq(formSubmissions.formId, formId),
        gte(formSubmissions.createdAt, window.since),
        lte(formSubmissions.createdAt, window.until),
      ),
    )
    .all()
  // The sample may sit outside the window; it still defines the body.
  const sample = db.select().from(formSubmissions).where(eq(formSubmissions.id, sampleId)).get()
  if (!sample || sample.formId !== formId) return []
  const pool = rows.some((r) => r.id === sampleId) ? rows : [...rows, sample]
  const ids = selectBurst(
    pool.map((r) => ({ id: r.id, values: r.values, createdAt: r.createdAt })),
    sampleId,
    window,
  )
  const archived = new Set(rows.filter((r) => r.status === 'archived').map((r) => r.id))
  return ids.filter((id) => !archived.has(id))
}

/** Archive a previewed burst in one action and log it (rule 8). Returns the
 * archived count. Nothing is deleted. */
export function purgeBurst(
  formId: string,
  sampleId: string,
  window: { since: string; until: string },
  actor: string,
  db: LearningHubDB = getDb(),
): number {
  const ids = previewBurst(formId, sampleId, window, db)
  setSubmissionStatus(ids, 'archived', db)
  logFormAction(formId, actor, 'form.burst.purged', { count: ids.length, sampleId, ...window }, db)
  return ids.length
}

/** A submitter asks the owner to delete their response (FRS-006 rule 10).
 * The token is the one from the confirmation; a repeat while one is open
 * returns the same request. */
export function requestDeletion(
  token: string,
  db: LearningHubDB = getDb(),
): FormDeletionRequestRow | null {
  const submission = getSubmissionByToken(token, nowIso(), db)
  if (!submission) return null
  const open = db
    .select()
    .from(formDeletionRequests)
    .where(
      and(
        eq(formDeletionRequests.submissionId, submission.id),
        eq(formDeletionRequests.status, 'open'),
      ),
    )
    .get()
  if (open) return open
  const row: FormDeletionRequestRow = {
    id: newId('fd'),
    formId: submission.formId,
    submissionId: submission.id,
    status: 'open',
    createdAt: nowIso(),
    resolvedAt: null,
    resolvedBy: null,
  }
  db.insert(formDeletionRequests).values(row).run()
  return row
}

export function listDeletionRequests(
  formId: string,
  status: 'open' | 'deleted' | 'declined' | undefined,
  db: LearningHubDB = getDb(),
): FormDeletionRequestRow[] {
  const cond = [eq(formDeletionRequests.formId, formId)]
  if (status) cond.push(eq(formDeletionRequests.status, status))
  return db
    .select()
    .from(formDeletionRequests)
    .where(and(...cond))
    .orderBy(desc(formDeletionRequests.createdAt))
    .all()
}

/** The owner decides: delete the response or decline. Both are logged. */
export function resolveDeletionRequest(
  formId: string,
  requestId: string,
  decision: 'delete' | 'decline',
  actor: string,
  db: LearningHubDB = getDb(),
): FormDeletionRequestRow | null {
  const req = db
    .select()
    .from(formDeletionRequests)
    .where(eq(formDeletionRequests.id, requestId))
    .get()
  if (!req || req.formId !== formId || req.status !== 'open') return null
  if (decision === 'delete') deleteSubmission(req.submissionId, db)
  const patch = {
    status: decision === 'delete' ? ('deleted' as const) : ('declined' as const),
    resolvedAt: nowIso(),
    resolvedBy: actor,
  }
  db.update(formDeletionRequests).set(patch).where(eq(formDeletionRequests.id, requestId)).run()
  logFormAction(formId, actor, 'form.deletion.resolved', { requestId, decision }, db)
  return { ...req, ...patch }
}

// ─── Uploads (FFM-006) ──────────────────────────────────────────────────────

/** Store one checked upload. Bytes go in by hash, once (rule 4); the row
 * stays unclaimed until a submission claims it. */
export function storeUpload(
  formId: string,
  filename: string,
  checked: { mime: string; hash: string; bytes: number },
  base64: string,
  db: LearningHubDB = getDb(),
): { uploadId: string; deduped: boolean } {
  const existing = db
    .select()
    .from(formUploadBlobs)
    .where(eq(formUploadBlobs.hash, checked.hash))
    .get()
  if (!existing)
    db.insert(formUploadBlobs)
      .values({
        hash: checked.hash,
        mime: checked.mime,
        bytes: checked.bytes,
        dataBase64: base64,
        createdAt: nowIso(),
      })
      .run()
  const uploadId = newId('fu')
  db.insert(formUploads)
    .values({
      id: uploadId,
      formId,
      submissionId: null,
      hash: checked.hash,
      filename,
      mime: checked.mime,
      bytes: checked.bytes,
      createdAt: nowIso(),
    })
    .run()
  return { uploadId, deduped: Boolean(existing) }
}

/** Bytes this form accepted since `sinceIso` (the daily cap, FFM-006 rule 10).
 * Counts every upload row, claimed or not, because each one was accepted
 * storage; a deduped file still counts, as the submitter sent it again. */
export function uploadBytesSince(
  formId: string,
  sinceIso: string,
  db: LearningHubDB = getDb(),
): number {
  const row = db
    .select({ total: sql<number>`coalesce(sum(${formUploads.bytes}), 0)` })
    .from(formUploads)
    .where(and(eq(formUploads.formId, formId), gte(formUploads.createdAt, sinceIso)))
    .get()
  return Number(row?.total ?? 0)
}

/** The staged, unclaimed uploads of this form among `ids`. A submission
 * with an id outside this set is refused as a whole (rule 7). */
export function findStagedUploads(formId: string, ids: string[], db: LearningHubDB = getDb()) {
  if (ids.length === 0) return []
  return db
    .select()
    .from(formUploads)
    .where(
      and(
        eq(formUploads.formId, formId),
        inArray(formUploads.id, ids),
        isNull(formUploads.submissionId),
      ),
    )
    .all()
}

/** Attach staged uploads to the accepted submission. */
export function claimUploads(
  submissionId: string,
  ids: string[],
  db: LearningHubDB = getDb(),
): void {
  for (const id of ids)
    db.update(formUploads).set({ submissionId }).where(eq(formUploads.id, id)).run()
}

export function listSubmissionUploads(submissionId: string, db: LearningHubDB = getDb()) {
  return db.select().from(formUploads).where(eq(formUploads.submissionId, submissionId)).all()
}

/** Stored bytes for serving (rule 5); null when unknown. */
export function getUploadBlob(
  hash: string,
  db: LearningHubDB = getDb(),
): { mime: string; bytes: Uint8Array } | null {
  const row = db.select().from(formUploadBlobs).where(eq(formUploadBlobs.hash, hash)).get()
  if (!row) return null
  return { mime: row.mime, bytes: new Uint8Array(Buffer.from(row.dataBase64, 'base64')) }
}

/** The cleanup for orphans (rule 8): unclaimed upload rows older than the
 * grace period, then blobs nothing references. Returns counts. */
export function purgeOrphanUploads(
  olderThanIso: string,
  db: LearningHubDB = getDb(),
): { uploads: number; blobs: number } {
  const stale = db
    .select({ id: formUploads.id })
    .from(formUploads)
    .where(and(isNull(formUploads.submissionId), lt(formUploads.createdAt, olderThanIso)))
    .all()
  for (const { id } of stale) db.delete(formUploads).where(eq(formUploads.id, id)).run()
  const referenced = db
    .select({ hash: formUploads.hash })
    .from(formUploads)
    .all()
    .map((r) => r.hash)
  const orphans = db
    .select({ hash: formUploadBlobs.hash })
    .from(formUploadBlobs)
    .where(referenced.length ? notInArray(formUploadBlobs.hash, referenced) : sql`1 = 1`)
    .all()
  for (const { hash } of orphans)
    db.delete(formUploadBlobs).where(eq(formUploadBlobs.hash, hash)).run()
  return { uploads: stale.length, blobs: orphans.length }
}

/**
 * New (unread) responses created after `sinceIso`, grouped by form, for the
 * owner notifier (FRS-003). Ids and times only: the answer text never leaves
 * the submission row (rule 6). `workspaceId` scopes the owner's forms when
 * given. Forms in draft or broken state are skipped, they take no responses.
 */
export function listNewResponsesSince(
  sinceIso: string,
  workspaceId?: string,
  db: LearningHubDB = getDb(),
) {
  const rows = db
    .select({
      formId: forms.id,
      title: forms.title,
      settings: forms.settings,
      submissionId: formSubmissions.id,
      createdAt: formSubmissions.createdAt,
    })
    .from(formSubmissions)
    .innerJoin(forms, eq(forms.id, formSubmissions.formId))
    .where(
      and(
        eq(formSubmissions.status, 'new'),
        gt(formSubmissions.createdAt, sinceIso),
        workspaceId ? eq(forms.workspaceId, workspaceId) : undefined,
      ),
    )
    .orderBy(asc(formSubmissions.createdAt))
    .limit(2000)
    .all()
  const groups = new Map<
    string,
    {
      formId: string
      title: string
      settings: Record<string, unknown>
      responses: { id: string; createdAt: string }[]
    }
  >()
  for (const r of rows) {
    const g = groups.get(r.formId) ?? {
      formId: r.formId,
      title: r.title,
      settings: (r.settings ?? {}) as Record<string, unknown>,
      responses: [],
    }
    g.responses.push({ id: r.submissionId, createdAt: r.createdAt })
    groups.set(r.formId, g)
  }
  return [...groups.values()]
}

// ─── One response per respondent (ORP-001, spec 14.118) ───────────────────

/** The response this identity already made on this form, or null. The key is
 * the hash the caller built (`identityKey` in core), never the address. */
export function findResponseByIdentity(
  formId: string,
  identityKey: string,
  db: LearningHubDB = getDb(),
): string | null {
  const row = db
    .select({ responseId: formResponseIdentities.responseId })
    .from(formResponseIdentities)
    .where(
      and(
        eq(formResponseIdentities.formId, formId),
        eq(formResponseIdentities.identityKey, identityKey),
      ),
    )
    .get()
  return row?.responseId ?? null
}

/** Remember who answered, so the second attempt is refused. Written after the
 * response row exists: a refused or failed submit records nothing. */
export function recordResponseIdentity(
  formId: string,
  identityKey: string,
  responseId: string,
  db: LearningHubDB = getDb(),
): void {
  db.insert(formResponseIdentities)
    .values({ formId, identityKey, responseId, createdAt: nowIso() })
    .run()
}

/** Set the one-response-per-respondent limit (ORP-001). Turning it on never
 * deletes a response: the limit applies from the next submit on, and an
 * identity that already answered is held to it from then on (rule 5). */
export function setOneResponsePer(
  formId: string,
  mode: 'off' | 'account' | 'email',
  db: LearningHubDB = getDb(),
): void {
  updateForm(formId, { oneResponsePer: mode }, db)
}

// ─── Timed attempts (TMF-001, spec 14.127) ──────────────────────────────────

/**
 * Start an attempt. The clock is server state (rule 2): the start instant is
 * recorded here, when the first interaction arrives, so a refresh, a second
 * tab or a closed page finds the same start and buys no time. Only the hash of
 * the attempt token is stored, so a leaked table cannot be replayed.
 */
export function createAttempt(
  input: { formId: string; token: string; minutes: number; now: string },
  db: LearningHubDB = getDb(),
): FormAttemptRow {
  const row: FormAttemptRow = {
    tokenHash: hashSecret(input.token),
    formId: input.formId,
    startedAt: input.now,
    minutes: input.minutes,
    extensionMinutes: 0,
    submittedAt: null,
  }
  db.insert(formAttempts).values(row).run()
  return row
}

/** The attempt behind a token, or null when it is unknown or already spent. */
export function getAttempt(token: string, db: LearningHubDB = getDb()): FormAttemptRow | null {
  const row = db
    .select()
    .from(formAttempts)
    .where(eq(formAttempts.tokenHash, hashSecret(token)))
    .get()
  if (!row || row.submittedAt !== null) return null
  return row
}

/** Grant more minutes to one attempt (rule 5). Returns the new total. */
export function extendAttemptRow(
  token: string,
  minutes: number,
  db: LearningHubDB = getDb(),
): FormAttemptRow | null {
  const row = getAttempt(token, db)
  if (!row) return null
  const extensionMinutes = row.extensionMinutes + minutes
  db.update(formAttempts)
    .set({ extensionMinutes })
    .where(eq(formAttempts.tokenHash, row.tokenHash))
    .run()
  return { ...row, extensionMinutes }
}

/**
 * Spend an attempt. A submitted attempt can never be reused, which is what
 * makes the second submit of the same token a fresh response rather than a
 * quiet extension of the first one's clock.
 */
export function markAttemptSubmitted(
  token: string,
  now: string,
  db: LearningHubDB = getDb(),
): void {
  db.update(formAttempts)
    .set({ submittedAt: now })
    .where(eq(formAttempts.tokenHash, hashSecret(token)))
    .run()
}
