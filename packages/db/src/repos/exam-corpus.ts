/**
 * Authored exam corpus (spec 24/09 ARE-128, 24/20 ARE-210 and ARE-211).
 *
 * The rules live in `@learning-hub/core/exam-corpus`; this file stores them.
 * Invariants kept here:
 * - a question's `stableId` never changes and is never reused, so statistics
 *   follow one question across its edits (ARE-211);
 * - every edit appends a revision and never rewrites an older one, so an
 *   attempt can always read the wording and the key it was sat under (ARE-210);
 * - publishing freezes the current revisions into the profile version, in the
 *   same transaction that bumps the profile, so version and snapshot never
 *   disagree.
 */
import { and, asc, desc, eq, isNull } from 'drizzle-orm'
import { normaliseProvenance } from '@learning-hub/core/exam-attribution'
import {
  isKeyChange,
  questionKeyHash,
  toPassageAtVersion,
  validateExamQuestion,
  type ExamPassageAtVersion,
  type ExamQuestion,
  type ExamQuestionAtVersion,
  type ExamQuestionDraft,
  type ExamQuestionRevision,
} from '@learning-hub/core/exam-corpus'
import { snapshotFor } from '@learning-hub/core/exam-profiles'
import { getDb, type LearningHubDB } from '../client'
import { ValidationError } from '../review-service'
import {
  examPassages,
  examProfileVersions,
  examProfiles,
  examQuestionRevisions,
  examQuestions,
} from '../schema'
import { withTransaction } from '../transaction'

export interface ExamCorpusOptions {
  db?: LearningHubDB
  now?: Date
}

const nowIso = (opts: ExamCorpusOptions) => (opts.now ?? new Date()).toISOString()

/** Reject a draft that breaks a question rule, naming every violation. */
function assertValid(draft: ExamQuestionDraft): void {
  const violations = validateExamQuestion(draft)
  if (violations.length > 0) {
    // The handler re-validates to return the per-field list; this is the backstop.
    throw new ValidationError(`Invalid exam question: ${violations.map((v) => v.code).join(', ')}`)
  }
}

/**
 * A question may point at a passage by stable id (ARE-129). The reference is
 * checked on write, so a publish never freezes a question whose passage is not
 * in the corpus; a retired passage is refused too, because a new revision must
 * read from text that still exists.
 */
function assertPassageReference(
  profileId: number,
  draft: ExamQuestionDraft,
  db: LearningHubDB,
): void {
  const stableId = draft.passageStableId?.trim()
  if (!stableId) return
  const passage = db
    .select({ stableId: examPassages.stableId, retiredAt: examPassages.retiredAt })
    .from(examPassages)
    .where(and(eq(examPassages.profileId, profileId), eq(examPassages.stableId, stableId)))
    .get()
  if (!passage) {
    throw new ValidationError(`passage_reference_unknown: ${stableId} is not in this profile`)
  }
  if (passage.retiredAt) {
    throw new ValidationError(`passage_reference_retired: ${stableId} is retired`)
  }
}

/** The three provenance columns a question row stores (ARE-186). */
function provenanceColumns(draft: ExamQuestionDraft) {
  const provenance = normaliseProvenance(draft.provenance)
  return {
    provenanceSource: provenance.source,
    provenanceRef: provenance.ref,
    licenseNote: provenance.licenseNote,
  }
}

function toQuestion(row: typeof examQuestions.$inferSelect): ExamQuestion {
  return {
    id: row.id,
    profileId: row.profileId,
    stableId: row.stableId,
    type: row.type,
    level: row.level,
    prompt: row.prompt,
    promptDirection: row.promptDirection,
    payload: row.payload,
    explanation: row.explanation,
    passageStableId: row.passageStableId,
    provenance: {
      source: row.provenanceSource,
      ref: row.provenanceRef,
      licenseNote: row.licenseNote,
    },
    revision: row.revision,
    retiredAt: row.retiredAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

function toRevision(row: typeof examQuestionRevisions.$inferSelect): ExamQuestionRevision {
  return {
    questionId: row.questionId,
    revision: row.revision,
    prompt: row.prompt,
    promptDirection: row.promptDirection,
    payload: row.payload,
    explanation: row.explanation,
    keyHash: row.keyHash,
    keyChange: row.keyChange,
    changelog: row.changelog,
    createdAt: row.createdAt,
  }
}

/** Every question of a profile, newest first, retired ones only on request. */
export function listExamQuestions(
  profileId: number,
  opts: ExamCorpusOptions & { includeRetired?: boolean } = {},
): ExamQuestion[] {
  const db = opts.db ?? getDb()
  const where = opts.includeRetired
    ? eq(examQuestions.profileId, profileId)
    : and(eq(examQuestions.profileId, profileId), isNull(examQuestions.retiredAt))
  return db
    .select()
    .from(examQuestions)
    .where(where)
    .orderBy(desc(examQuestions.updatedAt), desc(examQuestions.id))
    .all()
    .map(toQuestion)
}

/** One question by its stable id, retired or not. */
export function getExamQuestion(
  profileId: number,
  stableId: string,
  opts: ExamCorpusOptions = {},
): ExamQuestion | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(examQuestions)
    .where(and(eq(examQuestions.profileId, profileId), eq(examQuestions.stableId, stableId)))
    .get()
  return row ? toQuestion(row) : null
}

/** Every stored revision of one question, oldest first. */
export function listExamQuestionRevisions(
  profileId: number,
  stableId: string,
  opts: ExamCorpusOptions = {},
): ExamQuestionRevision[] {
  const question = getExamQuestion(profileId, stableId, opts)
  if (!question) return []
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(examQuestionRevisions)
    .where(eq(examQuestionRevisions.questionId, question.id))
    .orderBy(asc(examQuestionRevisions.revision))
    .all()
    .map(toRevision)
}

/** One exact revision, or null when the question or the revision is unknown. */
export function getExamQuestionRevision(
  profileId: number,
  stableId: string,
  revision: number,
  opts: ExamCorpusOptions = {},
): ExamQuestionRevision | null {
  const question = getExamQuestion(profileId, stableId, opts)
  if (!question) return null
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(examQuestionRevisions)
    .where(
      and(
        eq(examQuestionRevisions.questionId, question.id),
        eq(examQuestionRevisions.revision, revision),
      ),
    )
    .get()
  return row ? toRevision(row) : null
}

/**
 * Write a new question and its first revision. The stable id comes from the
 * caller so an import can carry its own ids (ARE-211 rule 4); a duplicate is
 * refused rather than silently merged.
 */
export function createExamQuestion(
  profileId: number,
  draft: ExamQuestionDraft,
  opts: ExamCorpusOptions = {},
): ExamQuestion {
  assertValid(draft)
  const db = opts.db ?? getDb()
  assertPassageReference(profileId, draft, db)
  const at = nowIso(opts)
  const keyHash = questionKeyHash(draft.payload)
  return withTransaction((tx) => {
    const row = tx
      .insert(examQuestions)
      .values({
        profileId,
        stableId: draft.stableId.trim(),
        type: draft.type,
        level: draft.level,
        prompt: draft.prompt,
        promptDirection: draft.promptDirection,
        payload: draft.payload,
        explanation: draft.explanation,
        passageStableId: draft.passageStableId?.trim() || null,
        ...provenanceColumns(draft),
        revision: 1,
        createdAt: at,
        updatedAt: at,
      })
      .returning()
      .get()
    tx.insert(examQuestionRevisions)
      .values({
        questionId: row.id,
        revision: 1,
        prompt: draft.prompt,
        promptDirection: draft.promptDirection,
        payload: draft.payload,
        explanation: draft.explanation,
        keyHash,
        keyChange: false,
        changelog: '',
        createdAt: at,
      })
      .run()
    return toQuestion(row)
  }, db)
}

/**
 * Edit a question: appends the next revision and moves the question row to it.
 * The revision is flagged when the answer key changed, not when only the
 * wording did (ARE-211 rule 1). Returns null for an unknown question.
 */
export function updateExamQuestion(
  profileId: number,
  stableId: string,
  draft: ExamQuestionDraft,
  changelog: string,
  opts: ExamCorpusOptions = {},
): ExamQuestion | null {
  assertValid(draft)
  const db = opts.db ?? getDb()
  const current = getExamQuestion(profileId, stableId, { db })
  if (!current) return null
  assertPassageReference(profileId, draft, db)
  const at = nowIso(opts)
  const previous = getExamQuestionRevision(profileId, stableId, current.revision, { db })
  const keyHash = questionKeyHash(draft.payload)
  const keyChange = isKeyChange(previous?.keyHash ?? null, keyHash)
  return withTransaction((tx) => {
    const nextRevision = current.revision + 1
    const row = tx
      .update(examQuestions)
      .set({
        type: draft.type,
        level: draft.level,
        prompt: draft.prompt,
        promptDirection: draft.promptDirection,
        payload: draft.payload,
        explanation: draft.explanation,
        passageStableId: draft.passageStableId?.trim() || null,
        ...provenanceColumns(draft),
        revision: nextRevision,
        updatedAt: at,
      })
      .where(eq(examQuestions.id, current.id))
      .returning()
      .get()
    tx.insert(examQuestionRevisions)
      .values({
        questionId: current.id,
        revision: nextRevision,
        prompt: draft.prompt,
        promptDirection: draft.promptDirection,
        payload: draft.payload,
        explanation: draft.explanation,
        keyHash,
        keyChange,
        changelog: changelog.trim(),
        createdAt: at,
      })
      .run()
    return toQuestion(row)
  }, db)
}

/**
 * Retire a question (ARE-211 rule 3): it keeps its history and stops appearing
 * in new versions. Restoring it is allowed while it is still referenced by a
 * published version.
 */
export function retireExamQuestion(
  profileId: number,
  stableId: string,
  opts: ExamCorpusOptions & { retired?: boolean } = {},
): boolean {
  const db = opts.db ?? getDb()
  const current = getExamQuestion(profileId, stableId, { db })
  if (!current) return false
  const at = nowIso(opts)
  db.update(examQuestions)
    .set({ retiredAt: opts.retired === false ? null : at, updatedAt: at })
    .where(eq(examQuestions.id, current.id))
    .run()
  return true
}

/** The questions a version published, at the revisions it froze. */
export interface ExamVersionCorpus {
  version: number
  questions: readonly ExamQuestionAtVersion[]
  passages: readonly ExamPassageAtVersion[]
  changelog: string
  createdAt: string
}

/** One question row as the frozen shape a version stores. */
function toAtVersion(row: typeof examQuestions.$inferSelect): ExamQuestionAtVersion {
  return {
    stableId: row.stableId,
    revision: row.revision,
    type: row.type,
    level: row.level,
    prompt: row.prompt,
    promptDirection: row.promptDirection,
    payload: row.payload,
    explanation: row.explanation,
    passageStableId: row.passageStableId,
    provenance: {
      source: row.provenanceSource,
      ref: row.provenanceRef,
      licenseNote: row.licenseNote,
    },
  }
}

/**
 * Publish the corpus: bump the profile, freeze every live question at its
 * current revision into the next version, and record the author's changelog.
 * The profile row and its snapshot move in one transaction, so a reader never
 * sees a version without its corpus (ARE-210 rules 1 and 3).
 */
export function publishExamCorpus(
  profileId: number,
  changelog: string,
  opts: ExamCorpusOptions = {},
): ExamVersionCorpus | null {
  const db = opts.db ?? getDb()
  const at = nowIso(opts)
  return withTransaction((tx) => {
    const profile = tx.select().from(examProfiles).where(eq(examProfiles.id, profileId)).get()
    if (!profile) return null
    const live = tx
      .select()
      .from(examQuestions)
      .where(and(eq(examQuestions.profileId, profileId), isNull(examQuestions.retiredAt)))
      .orderBy(asc(examQuestions.id))
      .all()
    const questions: ExamQuestionAtVersion[] = live.map(toAtVersion)
    // Freeze the passages the live questions read from, in author order, so a
    // passage edited after this publish cannot change what the sitting read.
    const passages: ExamPassageAtVersion[] = tx
      .select()
      .from(examPassages)
      .where(and(eq(examPassages.profileId, profileId), isNull(examPassages.retiredAt)))
      .orderBy(asc(examPassages.id))
      .all()
      .map((row) =>
        toPassageAtVersion({
          stableId: row.stableId,
          title: row.title,
          body: row.body,
          language: row.language,
          direction: row.direction,
          footnotes: row.footnotes,
          wordsPerMinute: row.wordsPerMinute,
        }),
      )
    const nextVersion = profile.version + 1
    const line = changelog.trim()
    tx.update(examProfiles)
      .set({ version: nextVersion, updatedAt: at })
      .where(eq(examProfiles.id, profileId))
      .run()
    tx.insert(examProfileVersions)
      .values({
        profileId,
        version: nextVersion,
        config: profile.config,
        hash: snapshotFor(profileId, nextVersion, profile.config, at).hash,
        questions,
        passages,
        changelog: line,
        createdAt: at,
      })
      .run()
    return { version: nextVersion, questions, passages, changelog: line, createdAt: at }
  }, db)
}

/** The corpus frozen into one stored version, or null when it does not exist. */
export function getExamProfileVersionCorpus(
  profileId: number,
  version: number,
  opts: ExamCorpusOptions = {},
): ExamVersionCorpus | null {
  const db = opts.db ?? getDb()
  const row = db
    .select({
      version: examProfileVersions.version,
      questions: examProfileVersions.questions,
      passages: examProfileVersions.passages,
      changelog: examProfileVersions.changelog,
      createdAt: examProfileVersions.createdAt,
    })
    .from(examProfileVersions)
    .where(
      and(eq(examProfileVersions.profileId, profileId), eq(examProfileVersions.version, version)),
    )
    .get()
  if (!row) return null
  return {
    version: row.version,
    questions: row.questions,
    passages: row.passages ?? [],
    changelog: row.changelog,
    createdAt: row.createdAt,
  }
}
