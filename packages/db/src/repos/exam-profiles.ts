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
import { and, asc, desc, eq, inArray, isNull, or, sql } from 'drizzle-orm'
import {
  buildPaper,
  canHardDelete,
  configHash,
  copyNames,
  deriveDrillPlan,
  draftFromSnapshot,
  duplicateDraft,
  type ProfileReferenceCounts,
  snapshotFor,
  validateExamProfile,
  type DrillPlan,
  type ExamAnswerRecord,
  type ExamPaper,
  type ExamPoolCard,
  type ExamProfile,
  type ExamProfileConfig,
  type ExamProfileDraft,
  type PaperScore,
} from '@learning-hub/core/exam-profiles'
import { getDb, type LearningHubDB } from '../client'
import { ValidationError } from '../review-service'
import {
  cards,
  decks,
  examAttempts,
  examDates,
  examPacks,
  examPassages,
  examProfileVersions,
  examProfiles,
  examQuestions,
} from '../schema'
import { withTransaction } from '../transaction'
import { installScopeMatches } from './install-scope'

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
  workspaceId: string | null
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

/**
 * Active profiles newest first, or every profile when `includeArchived`, or
 * only the archived ones when `archivedOnly` (the archived view, ARE-019 rule 3).
 */
export function listExamProfiles(
  opts: ExamWorkspaceOptions & { includeArchived?: boolean; archivedOnly?: boolean },
): ExamProfile[] {
  const db = opts.db ?? getDb()
  const inWorkspace = installScopeMatches(examProfiles.workspaceId, opts.workspaceId)
  const where = opts.archivedOnly
    ? and(inWorkspace, sql`${examProfiles.archivedAt} is not null`)
    : opts.includeArchived
      ? inWorkspace
      : and(inWorkspace, isNull(examProfiles.archivedAt))
  const rows = db
    .select()
    .from(examProfiles)
    .where(where)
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
    .where(and(eq(examProfiles.id, id), installScopeMatches(examProfiles.workspaceId, opts.workspaceId)))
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
  return withTransaction((tx) => {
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
  }, db)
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
  return withTransaction((tx) => {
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
      .where(and(eq(examProfiles.id, id), installScopeMatches(examProfiles.workspaceId, opts.workspaceId)))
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
  }, db)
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
        installScopeMatches(examProfiles.workspaceId, opts.workspaceId),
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
    .where(and(eq(examProfiles.id, id), installScopeMatches(examProfiles.workspaceId, opts.workspaceId)))
    .returning({ id: examProfiles.id })
    .all()
  return changed.length > 0
}

/** Count of rows pointing at a profile, per kind (ARE-019 rule 1). */
export function examProfileReferenceCounts(
  id: number,
  opts: ExamProfileOptions = {},
): ProfileReferenceCounts {
  const db = opts.db ?? getDb()
  const attempts = db
    .select({ n: sql<number>`count(*)` })
    .from(examAttempts)
    .where(eq(examAttempts.profileId, id))
    .get()
  const packs = db
    .select({ n: sql<number>`count(*)` })
    .from(examPacks)
    .where(eq(examPacks.profileId, id))
    .get()
  const dates = db
    .select({ n: sql<number>`count(*)` })
    .from(examDates)
    .where(eq(examDates.profileId, id))
    .get()
  const questions = db
    .select({ n: sql<number>`count(*)` })
    .from(examQuestions)
    .where(eq(examQuestions.profileId, id))
    .get()
  const passages = db
    .select({ n: sql<number>`count(*)` })
    .from(examPassages)
    .where(eq(examPassages.profileId, id))
    .get()
  return {
    attempts: attempts?.n ?? 0,
    packs: packs?.n ?? 0,
    examDates: dates?.n ?? 0,
    questions: questions?.n ?? 0,
    passages: passages?.n ?? 0,
  }
}

/** Whether a profile may be hard-deleted right now (no references at all). */
export function examProfileCanHardDelete(id: number, opts: ExamProfileOptions = {}): boolean {
  return canHardDelete(examProfileReferenceCounts(id, opts))
}

export type HardDeleteOutcome =
  | { deleted: true }
  | { deleted: false; reason: 'not_found' }
  | { deleted: false; reason: 'referenced'; counts: ProfileReferenceCounts }

/**
 * Remove a profile and its version snapshots in one transaction, only when
 * nothing references it (ARE-019 rule 4). The check runs inside the same
 * transaction as the delete, so a sitting started in between cannot be left
 * pointing at a missing profile.
 */
export function deleteExamProfileIfUnreferenced(
  id: number,
  opts: ExamWorkspaceOptions,
): HardDeleteOutcome {
  const db = opts.db ?? getDb()
  return withTransaction((tx) => {
    const exists = tx
      .select({ id: examProfiles.id })
      .from(examProfiles)
      .where(and(eq(examProfiles.id, id), installScopeMatches(examProfiles.workspaceId, opts.workspaceId)))
      .get()
    if (!exists) return { deleted: false, reason: 'not_found' }
    const counts = examProfileReferenceCounts(id, { db: tx as unknown as LearningHubDB })
    if (!canHardDelete(counts)) return { deleted: false, reason: 'referenced', counts }
    tx.delete(examProfileVersions).where(eq(examProfileVersions.profileId, id)).run()
    tx.delete(examProfiles).where(eq(examProfiles.id, id)).run()
    return { deleted: true }
  }, db)
}

/**
 * What a from-attempt call needs on top of the workspace: the copy's name
 * prefixes and its source note, both resolved from the catalog by the caller.
 * They are required, not defaulted, so no English wording is hard-coded here
 * (ARE-018: the copy is a copy in both languages).
 */
export interface FromAttemptOptions extends ExamWorkspaceOptions {
  /** The prefix each language's name carries, already worded for that language. */
  namePrefix: { en: string; ar: string }
  /**
   * The one line stored with the draft, worded by the caller in the language it
   * is writing. It receives the sitting it describes, so the note can name the
   * profile version the sitting was assembled from (ARE-006).
   */
  sourceNote: (sitting: { attemptId: number; profileVersion: number }) => string
}

/** Why a from-attempt call produced nothing. */
export type FromAttemptReason = 'not_found' | 'snapshot_unreadable' | 'snapshot_invalid'

export type FromAttemptOutcome =
  { ok: true; profile: ExamProfile } | { ok: false; reason: FromAttemptReason }

/**
 * A new profile from a past sitting (ARE-018 rule 2): the config is the
 * sitting's own snapshot, never the live profile, and the copy is built by the
 * one rule module (`copyNames` + `draftFromSnapshot`) so the name suffix and
 * the fields copied cannot disagree with the duplicate path.
 *
 * A snapshot that is no longer readable or no longer validates is refused with
 * its reason instead of being copied half-broken: the caller answers 422, and
 * the sitting it came from stays untouched.
 */
export function createExamProfileFromAttempt(
  attemptId: number,
  opts: FromAttemptOptions,
): FromAttemptOutcome {
  const db = opts.db ?? getDb()
  const attempt = getExamAttempt(attemptId, { db, workspaceId: opts.workspaceId })
  if (!attempt) return { ok: false, reason: 'not_found' }
  const source = getExamProfile(attempt.profileId, { db, workspaceId: opts.workspaceId })
  if (!source) return { ok: false, reason: 'not_found' }
  const names = copyNames(
    { nameEn: source.nameEn, nameAr: source.nameAr },
    { en: opts.namePrefix.en, ar: opts.namePrefix.ar },
  )
  const draft = draftFromSnapshot(JSON.stringify(attempt.configSnapshot), {
    nameEn: names.nameEn,
    nameAr: names.nameAr,
    regionTag: source.regionTag,
    language: source.language,
    sourceNote: opts.sourceNote({
      attemptId: attempt.id,
      profileVersion: attempt.profileVersion,
    }),
  })
  if (!draft.ok) return { ok: false, reason: draft.reason }
  return {
    ok: true,
    profile: createExamProfile(draft.draft, { db, now: opts.now, workspaceId: opts.workspaceId }),
  }
}

/**
 * ARE-018 rule 1: a duplicate is an independent draft. The copy rule is `duplicateDraft` in core
 * ("copy of" in both languages, inside the 120 character name limit, and a config object with no
 * shared references), so the editor's Duplicate action and the rule cannot drift apart. The copy
 * always starts unshared: sharing is not part of a draft. Null when the source is not in the
 * caller's workspace.
 */
export function duplicateExamProfile(
  profileId: number,
  opts: ExamWorkspaceOptions,
): ExamProfile | null {
  const db = opts.db ?? getDb()
  const source = getExamProfile(profileId, { db, workspaceId: opts.workspaceId })
  if (!source) return null
  const draft = duplicateDraft({
    nameEn: source.nameEn,
    nameAr: source.nameAr,
    regionTag: source.regionTag,
    language: source.language,
    sourceNote: source.sourceNote,
    config: source.config,
  })
  return createExamProfile(draft, opts)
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
        installScopeMatches(examProfiles.workspaceId, opts.workspaceId),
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
        installScopeMatches(examProfiles.workspaceId, opts.workspaceId),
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
export interface ExamPoolOptions extends ExamProfileOptions {
  /**
   * The workspace the paper is drawn for, required on purpose: a deck id from a request body says
   * which deck, never whose, so without this a caller could be examined on another workspace's
   * cards. `null` is the install's own content, which is what a single-device install has.
   */
  workspaceId: string | null
}

export function examPoolForDecks(
  deckIds: readonly number[],
  opts: ExamPoolOptions,
): ExamPoolCard[] {
  if (deckIds.length === 0) return []
  const db = opts.db ?? getDb()
  // A deck in the caller's workspace, or an install-level one, which is content the install shares
  // with everyone on it. A deck in another workspace is not in the pool however it was named.
  const scope =
    opts.workspaceId === null
      ? isNull(decks.workspaceId)
      : or(isNull(decks.workspaceId), installScopeMatches(decks.workspaceId, opts.workspaceId))
  const rows = db
    .select({ id: cards.id, type: cards.type, content: cards.content })
    .from(cards)
    .innerJoin(decks, eq(cards.deckId, decks.id))
    .where(and(inArray(cards.deckId, [...deckIds]), eq(cards.suspended, false), scope))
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
  const pool = examPoolForDecks(input.deckIds, { db, workspaceId: opts.workspaceId })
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
      // The decks are recorded with the paper so a drill of one section can use
      // the same pool the sitting drew on (ARE-316).
      paper: { ...paper, sourceDeckIds: [...input.deckIds] },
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
        installScopeMatches(examAttempts.workspaceId, opts.workspaceId),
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
        installScopeMatches(examAttempts.workspaceId, opts.workspaceId),
        eq(examAttempts.status, 'running'),
      ),
    )
    .returning({ id: examAttempts.id })
    .all()
  return changed.length > 0
}

/** What a drill needs: the sitting it practises, the section, and the pool. */
export interface StartDrillInput {
  /** The closed sitting whose section is drilled. */
  fromAttemptId: number
  sectionId: string
  /** The decks to draw the drill from. Empty is refused, never filled in. */
  deckIds: readonly number[]
  seed: number
  /** A clock the learner picked; the plan's own clock is used when absent. */
  minutes?: number
}

export type DrillStartFailure =
  | 'source_not_found'
  | 'source_running'
  | 'decks_required'
  | 'pool_empty'
  | 'section_unknown'
  | 'section_empty'
  | 'assembly_failed'

export type StartDrillResult =
  | { ok: true; attempt: typeof examAttempts.$inferSelect; paper: ExamPaper; plan: DrillPlan }
  | { ok: false; code: DrillStartFailure; message: string }

/**
 * Open a timed drill on one section of a closed sitting (ARE-316, ARE-230).
 *
 * The drill is stored as an ordinary attempt whose config snapshot is the
 * single-section plan, marked with `drill`, so the sitting screen, the clock,
 * grading, the review and the resume offer all work on it unchanged. Nothing
 * is created when the pool cannot fill the section: the refusal names why.
 */
export function startDrillAttempt(
  input: StartDrillInput,
  opts: ExamWorkspaceOptions,
): StartDrillResult {
  const db = opts.db ?? getDb()
  const source = db
    .select()
    .from(examAttempts)
    .where(
      and(eq(examAttempts.id, input.fromAttemptId), installScopeMatches(examAttempts.workspaceId, opts.workspaceId)),
    )
    .get()
  if (!source) {
    return { ok: false, code: 'source_not_found', message: 'That sitting is not here any more.' }
  }
  if (source.status === 'running') {
    return {
      ok: false,
      code: 'source_running',
      message: 'That sitting is still open. Finish it before drilling a section.',
    }
  }
  const planned = deriveDrillPlan({
    config: source.configSnapshot,
    paper: source.paper,
    sectionId: input.sectionId,
    ...(typeof input.minutes === 'number' ? { minutes: input.minutes } : {}),
  })
  if (!planned.ok) {
    return { ok: false, code: planned.refusal.code, message: planned.refusal.message }
  }
  if (input.deckIds.length === 0) {
    return {
      ok: false,
      code: 'decks_required',
      message: 'Choose the decks to drill from: the sitting did not record its own.',
    }
  }
  const pool = examPoolForDecks(input.deckIds, { db, workspaceId: opts.workspaceId })
  if (pool.length === 0) {
    return {
      ok: false,
      code: 'pool_empty',
      message: 'Those decks have no questions this paper can grade.',
    }
  }
  const plan = planned.plan
  const config: ExamProfileConfig = {
    ...plan.config,
    drill: { sectionId: plan.sectionId, fromAttemptId: source.id },
  }
  let paper: ExamPaper
  try {
    paper = buildPaper(config, pool, {
      seed: input.seed,
      sourceCount: input.deckIds.length,
      // A short pool shrinks the drill instead of refusing it: a drill of twelve
      // questions is still a drill, and the assembly report says it shrank.
      smallPool: 'scale',
    })
  } catch (err) {
    return {
      ok: false,
      code: 'assembly_failed',
      message: err instanceof Error ? err.message : 'The drill could not be assembled.',
    }
  }
  const at = nowIso(opts)
  const endsAtMs = (opts.now ?? new Date()).getTime() + plan.minutes * 60_000
  const attempt = db
    .insert(examAttempts)
    .values({
      workspaceId: opts.workspaceId,
      profileId: source.profileId,
      profileVersion: source.profileVersion,
      configSnapshot: config,
      paper: { ...paper, sourceDeckIds: [...input.deckIds] },
      answers: [],
      status: 'running',
      startedAt: at,
      endsAt: new Date(endsAtMs).toISOString(),
      createdAt: at,
      updatedAt: at,
    })
    .returning()
    .get()
  return { ok: true, attempt, paper, plan }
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
      .where(and(eq(examAttempts.id, id), installScopeMatches(examAttempts.workspaceId, opts.workspaceId)))
      .get() ?? null
  )
}

/** Attempts newest first, in the caller's workspace and optionally for one profile. */
export function listExamAttempts(
  opts: ExamWorkspaceOptions,
  profileId: number | null = null,
): Array<typeof examAttempts.$inferSelect> {
  const db = opts.db ?? getDb()
  const inWorkspace = installScopeMatches(examAttempts.workspaceId, opts.workspaceId)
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
    .where(and(installScopeMatches(examAttempts.workspaceId, opts.workspaceId), eq(examAttempts.status, 'running')))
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
          installScopeMatches(examAttempts.workspaceId, opts.workspaceId),
          eq(examAttempts.status, 'running'),
        ),
      )
      .returning({ id: examAttempts.id })
      .all().length > 0
  )
}
