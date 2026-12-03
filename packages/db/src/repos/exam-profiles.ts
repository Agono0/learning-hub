/**
 * Exam profiles, their version snapshots and their sittings (spec 24/01
 * ARE-001 to ARE-006, 24/03). The rules live in
 * `@learning-hub/core/exam-profiles`; this file stores them.
 *
 * Invariants kept here:
 * - a profile's `version` always matches its newest snapshot, written in the
 *   same transaction as the row update;
 * - archiving never deletes, so attempts keep reading their profile;
 * - an attempt stores the config snapshot and the assembled paper, so history
 *   never changes when the profile does.
 */
import { and, asc, desc, eq, inArray, isNull } from 'drizzle-orm'
import {
  buildPaper,
  configHash,
  snapshotFor,
  validateExamProfile,
  type ExamAnswerRecord,
  type ExamPaper,
  type ExamPoolCard,
  type ExamProfile,
  type ExamProfileConfig,
  type ExamProfileDraft,
  type PaperScore,
} from '@learning-hub/core/exam-profiles'
import { getDb, type LearningHubDB } from '../index'
import { ValidationError } from '../review-service'
import { cards, examAttempts, examProfileVersions, examProfiles } from '../schema'

export interface ExamProfileOptions {
  db?: LearningHubDB
  now?: Date
}

/**
 * The workspace a caller acts in when nothing pins it to another one: the
 * install's own workspace, where a single-owner database keeps its rows.
 */
export const EXAM_WORKSPACE_DEFAULT = 'local'

/**
 * Options for anything that reads or writes a profile, a sitting or a pack.
 *
 * The workspace is required rather than defaulted: every statement below names
 * it, so a row is never reached by its id alone.
 */
export interface ExamWorkspaceOptions extends ExamProfileOptions {
  workspaceId: string
}

const nowIso = (opts: ExamProfileOptions) => (opts.now ?? new Date()).toISOString()

function toProfile(row: typeof examProfiles.$inferSelect): ExamProfile {
  return {
    id: row.id,
    nameEn: row.nameEn,
    nameAr: row.nameAr,
    regionTag: row.regionTag,
    language: row.language,
    sourceNote: row.sourceNote,
    config: row.config,
    version: row.version,
    origin: row.origin,
    presetId: row.presetId,
    archivedAt: row.archivedAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

/** Reject a draft that breaks a profile rule, with every violation attached. */
function assertValid(draft: ExamProfileDraft): void {
  const violations = validateExamProfile(draft)
  if (violations.length > 0) {
    // The handler re-validates to return the per-field list; this is the backstop.
    throw new ValidationError(`Invalid exam profile: ${violations.map((v) => v.code).join(', ')}`)
  }
}

/** Active profiles newest first, or every profile when `includeArchived`. */
export function listExamProfiles(
  opts: ExamWorkspaceOptions & { includeArchived?: boolean },
): ExamProfile[] {
  const db = opts.db ?? getDb()
  const inWorkspace = eq(examProfiles.workspaceId, opts.workspaceId)
  const rows = opts.includeArchived
    ? db.select().from(examProfiles).where(inWorkspace).orderBy(desc(examProfiles.updatedAt)).all()
    : db
        .select()
        .from(examProfiles)
        .where(and(inWorkspace, isNull(examProfiles.archivedAt)))
        .orderBy(desc(examProfiles.updatedAt))
        .all()
  return rows.map(toProfile)
}

/** One profile by id, archived or not, within the caller's workspace. */
export function getExamProfile(id: number, opts: ExamWorkspaceOptions): ExamProfile | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(examProfiles)
    .where(and(eq(examProfiles.id, id), eq(examProfiles.workspaceId, opts.workspaceId)))
    .get()
  return row ? toProfile(row) : null
}

/** Create a profile and its version 1 snapshot in one transaction. */
export function createExamProfile(
  draft: ExamProfileDraft,
  opts: ExamWorkspaceOptions & { origin?: 'user' | 'preset'; presetId?: string | null },
): ExamProfile {
  assertValid(draft)
  const db = opts.db ?? getDb()
  const at = nowIso(opts)
  return db.transaction((tx) => {
    const row = tx
      .insert(examProfiles)
      .values({
        workspaceId: opts.workspaceId,
        nameEn: draft.nameEn.trim(),
        nameAr: draft.nameAr.trim(),
        regionTag: draft.regionTag.trim() || 'any',
        language: draft.language,
        sourceNote: draft.sourceNote,
        config: draft.config,
        version: 1,
        origin: opts.origin ?? 'user',
        presetId: opts.presetId ?? null,
        createdAt: at,
        updatedAt: at,
      })
      .returning()
      .get()
    const snap = snapshotFor(row.id, 1, draft.config, at)
    tx.insert(examProfileVersions)
      .values({
        profileId: snap.profileId,
        version: snap.version,
        config: draft.config,
        hash: snap.hash,
        createdAt: snap.createdAt,
      })
      .run()
    return toProfile(row)
  })
}

/**
 * Save an edited profile. The version goes up by one and a snapshot is written
 * only when the paper actually changed (same config re-saved keeps its
 * version). Returns null for an unknown id.
 */
export function updateExamProfile(
  id: number,
  draft: ExamProfileDraft,
  opts: ExamWorkspaceOptions,
): ExamProfile | null {
  assertValid(draft)
  const db = opts.db ?? getDb()
  const current = getExamProfile(id, opts)
  if (!current) return null
  const at = nowIso(opts)
  const changed = configHash(current.config) !== configHash(draft.config)
  return db.transaction((tx) => {
    const nextVersion = changed ? current.version + 1 : current.version
    const row = tx
      .update(examProfiles)
      .set({
        nameEn: draft.nameEn.trim(),
        nameAr: draft.nameAr.trim(),
        regionTag: draft.regionTag.trim() || 'any',
        language: draft.language,
        sourceNote: draft.sourceNote,
        config: draft.config,
        version: nextVersion,
        updatedAt: at,
      })
      .where(and(eq(examProfiles.id, id), eq(examProfiles.workspaceId, opts.workspaceId)))
      .returning()
      .get()
    if (changed) {
      const snap = snapshotFor(id, nextVersion, draft.config, at)
      tx.insert(examProfileVersions)
        .values({
          profileId: snap.profileId,
          version: snap.version,
          config: draft.config,
          hash: snap.hash,
          createdAt: snap.createdAt,
        })
        .run()
    }
    return toProfile(row)
  })
}

/** Archive a profile: it stops appearing in the list, its attempts stay readable. */
export function archiveExamProfile(id: number, opts: ExamWorkspaceOptions): boolean {
  const db = opts.db ?? getDb()
  const at = nowIso(opts)
  const changed = db
    .update(examProfiles)
    .set({ archivedAt: at, updatedAt: at })
    .where(
      and(
        eq(examProfiles.id, id),
        eq(examProfiles.workspaceId, opts.workspaceId),
        isNull(examProfiles.archivedAt),
      ),
    )
    .returning({ id: examProfiles.id })
    .all()
  return changed.length > 0
}

/** Bring an archived profile back into the list. */
export function restoreExamProfile(id: number, opts: ExamWorkspaceOptions): boolean {
  const db = opts.db ?? getDb()
  const at = nowIso(opts)
  const changed = db
    .update(examProfiles)
    .set({ archivedAt: null, updatedAt: at })
    .where(and(eq(examProfiles.id, id), eq(examProfiles.workspaceId, opts.workspaceId)))
    .returning({ id: examProfiles.id })
    .all()
  return changed.length > 0
}

/** Every stored version of a profile in the caller's workspace, oldest first. */
export function listExamProfileVersions(
  profileId: number,
  opts: ExamWorkspaceOptions,
): Array<{ version: number; hash: string; createdAt: string }> {
  const db = opts.db ?? getDb()
  return db
    .select({
      version: examProfileVersions.version,
      hash: examProfileVersions.hash,
      createdAt: examProfileVersions.createdAt,
    })
    .from(examProfileVersions)
    .innerJoin(examProfiles, eq(examProfiles.id, examProfileVersions.profileId))
    .where(
      and(
        eq(examProfileVersions.profileId, profileId),
        eq(examProfiles.workspaceId, opts.workspaceId),
      ),
    )
    .orderBy(asc(examProfileVersions.version))
    .all()
}

/** The config of one stored version, or null when that version does not exist in this workspace. */
export function getExamProfileVersion(
  profileId: number,
  version: number,
  opts: ExamWorkspaceOptions,
): ExamProfileConfig | null {
  const db = opts.db ?? getDb()
  const row = db
    .select({ config: examProfileVersions.config })
    .from(examProfileVersions)
    .innerJoin(examProfiles, eq(examProfiles.id, examProfileVersions.profileId))
    .where(
      and(
        eq(examProfileVersions.profileId, profileId),
        eq(examProfileVersions.version, version),
        eq(examProfiles.workspaceId, opts.workspaceId),
      ),
    )
    .get()
  return row?.config ?? null
}

/**
 * Cards from the chosen decks, in the shape a paper draws on. Cards whose
 * answer this build cannot grade (for example an exercise with a free-form
 * rubric) are left out, so a section that asks for them reports a shortfall
 * instead of scoring the learner on something it cannot mark.
 */
export function examPoolForDecks(
  deckIds: readonly number[],
  opts: ExamProfileOptions = {},
): ExamPoolCard[] {
  if (deckIds.length === 0) return []
  const db = opts.db ?? getDb()
  const rows = db
    .select({ id: cards.id, type: cards.type, content: cards.content })
    .from(cards)
    .where(and(inArray(cards.deckId, [...deckIds]), eq(cards.suspended, false)))
    .all()
  return rows.flatMap((row) => {
    const pool = poolCardFromRow(row)
    return pool ? [pool] : []
  })
}

/** Map one card row to a pool card, or null when it cannot be graded. */
function poolCardFromRow(row: { id: number; type: string; content: unknown }): ExamPoolCard | null {
  const content = (row.content ?? {}) as Record<string, unknown>
  const own = (content[row.type] ?? content) as Record<string, unknown>
  if (row.type === 'mcq') {
    const question = String(own.question ?? '')
    const options = Array.isArray(own.options) ? own.options.map(String) : []
    const answerIndex = Number(own.correctIndex)
    if (!question || options.length < 2 || !Number.isInteger(answerIndex)) return null
    return { id: row.id, type: row.type, prompt: question, options, answerIndex }
  }
  if (row.type === 'typein') {
    const question = String(own.question ?? '')
    const accepted = Array.isArray(own.acceptedAnswers) ? own.acceptedAnswers.map(String) : []
    if (!question || accepted.length === 0) return null
    return { id: row.id, type: row.type, prompt: question, accepted }
  }
  if (row.type === 'basic') {
    const front = String(own.front ?? '')
    const back = String(own.back ?? '')
    if (!front || !back) return null
    return { id: row.id, type: row.type, prompt: front, accepted: [back] }
  }
  if (row.type === 'cloze') {
    const text = String(own.text ?? '')
    const accepted = Array.isArray(own.answers) ? own.answers.map(String) : []
    if (!text || accepted.length === 0) return null
    return {
      id: row.id,
      type: row.type,
      prompt: text.replace(/\{\{c\d+::(.*?)\}\}/g, ' [_____] '),
      accepted,
    }
  }
  return null
}

export interface StartAttemptInput {
  profileId: number
  deckIds: readonly number[]
  /** Seed for the assembly; the caller picks it so a resumed run matches. */
  seed: number
  /** Server instant the sitting ends, epoch ms. */
  endsAtMs: number
  smallPool?: 'scale' | 'refuse'
}

/** Assemble a paper for a profile and store the attempt as `running`. */
export function startExamAttempt(
  input: StartAttemptInput,
  opts: ExamWorkspaceOptions,
): { attempt: typeof examAttempts.$inferSelect; paper: ExamPaper } {
  const db = opts.db ?? getDb()
  const profile = getExamProfile(input.profileId, opts)
  if (!profile) throw new ValidationError('Exam profile not found')
  if (profile.archivedAt) throw new ValidationError('This profile is archived')
  const pool = examPoolForDecks(input.deckIds, { db })
  const paper = buildPaper(profile.config, pool, {
    seed: input.seed,
    sourceCount: input.deckIds.length,
    smallPool: input.smallPool ?? 'scale',
  })
  const at = nowIso(opts)
  const attempt = db
    .insert(examAttempts)
    .values({
      workspaceId: opts.workspaceId,
      profileId: profile.id,
      profileVersion: profile.version,
      configSnapshot: profile.config,
      paper,
      answers: [],
      status: 'running',
      startedAt: at,
      endsAt: new Date(input.endsAtMs).toISOString(),
      createdAt: at,
      updatedAt: at,
    })
    .returning()
    .get()
  return { attempt, paper }
}

/** Store the answers saved so far (a resumed sitting keeps what was typed). */
export function saveExamAnswers(
  attemptId: number,
  answers: readonly ExamAnswerRecord[],
  opts: ExamWorkspaceOptions,
): boolean {
  const db = opts.db ?? getDb()
  const changed = db
    .update(examAttempts)
    .set({ answers: [...answers], updatedAt: nowIso(opts) })
    .where(
      and(
        eq(examAttempts.id, attemptId),
        eq(examAttempts.workspaceId, opts.workspaceId),
        eq(examAttempts.status, 'running'),
      ),
    )
    .returning({ id: examAttempts.id })
    .all()
  return changed.length > 0
}

/** Record the graded result and close the sitting. */
export function submitExamAttempt(
  attemptId: number,
  result: {
    answers: readonly ExamAnswerRecord[]
    score: PaperScore
    status: 'submitted' | 'expired'
    /** The diacritics policy the answers were graded under, kept so the review can regrade the same way. */
    diacriticsPolicy?: (typeof examAttempts.$inferSelect)['diacriticsPolicy']
  },
  opts: ExamWorkspaceOptions,
): boolean {
  const db = opts.db ?? getDb()
  const at = nowIso(opts)
  const changed = db
    .update(examAttempts)
    .set({
      answers: [...result.answers],
      score: result.score,
      passed: result.score.passed,
      bandNameEn: result.score.band?.nameEn ?? null,
      bandNameAr: result.score.band?.nameAr ?? null,
      status: result.status,
      diacriticsPolicy: result.diacriticsPolicy ?? null,
      submittedAt: at,
      updatedAt: at,
    })
    .where(
      and(
        eq(examAttempts.id, attemptId),
        eq(examAttempts.workspaceId, opts.workspaceId),
        eq(examAttempts.status, 'running'),
      ),
    )
    .returning({ id: examAttempts.id })
    .all()
  return changed.length > 0
}

/** One attempt by id, within the caller's workspace. */
export function getExamAttempt(
  id: number,
  opts: ExamWorkspaceOptions,
): typeof examAttempts.$inferSelect | null {
  const db = opts.db ?? getDb()
  return (
    db
      .select()
      .from(examAttempts)
      .where(and(eq(examAttempts.id, id), eq(examAttempts.workspaceId, opts.workspaceId)))
      .get() ?? null
  )
}

/** Attempts newest first, in the caller's workspace and optionally for one profile. */
export function listExamAttempts(
  opts: ExamWorkspaceOptions,
  profileId: number | null = null,
): Array<typeof examAttempts.$inferSelect> {
  const db = opts.db ?? getDb()
  const inWorkspace = eq(examAttempts.workspaceId, opts.workspaceId)
  const query = db.select().from(examAttempts)
  return profileId === null
    ? query.where(inWorkspace).orderBy(desc(examAttempts.startedAt)).all()
    : query
        .where(and(inWorkspace, eq(examAttempts.profileId, profileId)))
        .orderBy(desc(examAttempts.startedAt))
        .all()
}

/** Sittings still open in the caller's workspace, newest first (the resume offer, ARE-237). */
export function listRunningExamAttempts(
  opts: ExamWorkspaceOptions,
): Array<typeof examAttempts.$inferSelect> {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(examAttempts)
    .where(and(eq(examAttempts.workspaceId, opts.workspaceId), eq(examAttempts.status, 'running')))
    .orderBy(desc(examAttempts.startedAt))
    .all()
}

/**
 * Discard a sitting that is still open (ARE-237 rule 2). A closed sitting is
 * history and is never removed here: the `status = 'running'` guard is in the
 * statement, so a submit that lands first wins and this returns false.
 */
export function discardRunningExamAttempt(id: number, opts: ExamWorkspaceOptions): boolean {
  const db = opts.db ?? getDb()
  return (
    db
      .delete(examAttempts)
      .where(
        and(
          eq(examAttempts.id, id),
          eq(examAttempts.workspaceId, opts.workspaceId),
          eq(examAttempts.status, 'running'),
        ),
      )
      .returning({ id: examAttempts.id })
      .all().length > 0
  )
}
