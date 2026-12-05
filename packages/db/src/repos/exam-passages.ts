/**
 * Authored exam passages (spec 24/09 ARE-129).
 *
 * The rules live in `@learning-hub/core/exam-corpus`; this file stores them.
 * Invariants kept here:
 * - a passage's `stableId` never changes and is never reused, because questions
 *   point at the passage by that id and publishing freezes it under it;
 * - the word count and the reading-time estimate are computed on write from the
 *   body, so the editor and the paper never disagree about a passage's length;
 * - a passage a running exam reads from is locked for edits until that attempt
 *   closes (rule 4): the check reads the attempt's frozen version, not the
 *   passage's current state, so an edit cannot slip in behind a live sitting.
 */
import { and, asc, desc, eq, isNull } from 'drizzle-orm'
import {
  countPassageWords,
  passageReadingMinutes,
  validateExamPassage,
  type ExamPassage,
  type ExamPassageDraft,
} from '@learning-hub/core/exam-corpus'
import { getDb, type LearningHubDB } from '../client'
import { ValidationError } from '../review-service'
import { examAttempts, examPassages, examProfileVersions } from '../schema'

export interface ExamPassageOptions {
  db?: LearningHubDB
  now?: Date
}

const nowIso = (opts: ExamPassageOptions) => (opts.now ?? new Date()).toISOString()

function assertValid(draft: ExamPassageDraft): void {
  const violations = validateExamPassage(draft)
  if (violations.length > 0) {
    throw new ValidationError(`Invalid exam passage: ${violations.map((v) => v.code).join(', ')}`)
  }
}

function toPassage(row: typeof examPassages.$inferSelect): ExamPassage {
  return {
    id: row.id,
    profileId: row.profileId,
    stableId: row.stableId,
    title: row.title,
    body: row.body,
    language: row.language,
    direction: row.direction,
    footnotes: row.footnotes,
    wordCount: row.wordCount,
    wordsPerMinute: row.wordsPerMinute,
    readingMinutes: passageReadingMinutes(row.wordCount, row.wordsPerMinute),
    retiredAt: row.retiredAt,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  }
}

/** Every passage of a profile, newest first, retired ones only on request. */
export function listExamPassages(
  profileId: number,
  opts: ExamPassageOptions & { includeRetired?: boolean } = {},
): ExamPassage[] {
  const db = opts.db ?? getDb()
  const where = opts.includeRetired
    ? eq(examPassages.profileId, profileId)
    : and(eq(examPassages.profileId, profileId), isNull(examPassages.retiredAt))
  return db
    .select()
    .from(examPassages)
    .where(where)
    .orderBy(desc(examPassages.updatedAt), desc(examPassages.id))
    .all()
    .map(toPassage)
}

/** One passage by its stable id, retired or not. */
export function getExamPassage(
  profileId: number,
  stableId: string,
  opts: ExamPassageOptions = {},
): ExamPassage | null {
  const db = opts.db ?? getDb()
  const row = db
    .select()
    .from(examPassages)
    .where(and(eq(examPassages.profileId, profileId), eq(examPassages.stableId, stableId)))
    .get()
  return row ? toPassage(row) : null
}

/**
 * True when a running attempt on this profile was assembled from a version
 * whose snapshot contains this passage (ARE-129 rule 4). The snapshot is what
 * is read, so a passage edited out of the live corpus still locks while the
 * sitting that read it is open.
 */
export function isExamPassageLocked(
  profileId: number,
  stableId: string,
  opts: ExamPassageOptions = {},
): boolean {
  const db = opts.db ?? getDb()
  const running = db
    .select({ version: examAttempts.profileVersion })
    .from(examAttempts)
    .where(and(eq(examAttempts.profileId, profileId), eq(examAttempts.status, 'running')))
    .all()
  if (running.length === 0) return false
  const liveVersions = new Set(running.map((r) => r.version))
  const snapshots = db
    .select({ version: examProfileVersions.version, passages: examProfileVersions.passages })
    .from(examProfileVersions)
    .where(eq(examProfileVersions.profileId, profileId))
    .all()
  return snapshots.some(
    (row) =>
      liveVersions.has(row.version) && (row.passages ?? []).some((p) => p.stableId === stableId),
  )
}

/** Write a new passage with its counts. A duplicate stable id is refused. */
export function createExamPassage(
  profileId: number,
  draft: ExamPassageDraft,
  opts: ExamPassageOptions = {},
): ExamPassage {
  assertValid(draft)
  const db = opts.db ?? getDb()
  const at = nowIso(opts)
  const wordCount = countPassageWords(draft.body)
  const row = db
    .insert(examPassages)
    .values({
      profileId,
      stableId: draft.stableId.trim(),
      title: draft.title,
      body: draft.body,
      language: draft.language,
      direction: draft.direction,
      footnotes: draft.footnotes,
      wordCount,
      wordsPerMinute: draft.wordsPerMinute,
      createdAt: at,
      updatedAt: at,
    })
    .returning()
    .get()
  return toPassage(row)
}

/**
 * Edit a passage. Refused with `passage_locked` while a running attempt reads
 * it (rule 4); returns null for an unknown passage.
 */
export function updateExamPassage(
  profileId: number,
  stableId: string,
  draft: ExamPassageDraft,
  opts: ExamPassageOptions = {},
): ExamPassage | null {
  assertValid(draft)
  const db = opts.db ?? getDb()
  const current = getExamPassage(profileId, stableId, { db })
  if (!current) return null
  if (isExamPassageLocked(profileId, stableId, { db })) {
    throw new ValidationError(
      `passage_locked: ${stableId} is read by a running exam; it stays frozen until that attempt closes`,
    )
  }
  const at = nowIso(opts)
  const wordCount = countPassageWords(draft.body)
  const row = db
    .update(examPassages)
    .set({
      title: draft.title,
      body: draft.body,
      language: draft.language,
      direction: draft.direction,
      footnotes: draft.footnotes,
      wordCount,
      wordsPerMinute: draft.wordsPerMinute,
      updatedAt: at,
    })
    .where(eq(examPassages.id, current.id))
    .returning()
    .get()
  return toPassage(row)
}

/**
 * Retire a passage: it keeps its row and its history and stops appearing in new
 * publishes. Allowed while an attempt reads it, because the attempt holds the
 * frozen copy and retiring changes nothing it can see.
 */
export function retireExamPassage(
  profileId: number,
  stableId: string,
  opts: ExamPassageOptions & { retired?: boolean } = {},
): boolean {
  const db = opts.db ?? getDb()
  const current = getExamPassage(profileId, stableId, { db })
  if (!current) return false
  const at = nowIso(opts)
  db.update(examPassages)
    .set({ retiredAt: opts.retired === false ? null : at, updatedAt: at })
    .where(eq(examPassages.id, current.id))
    .run()
  return true
}

/** The live passages of a profile in author order, for a publish to freeze. */
export function liveExamPassages(profileId: number, opts: ExamPassageOptions = {}): ExamPassage[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(examPassages)
    .where(and(eq(examPassages.profileId, profileId), isNull(examPassages.retiredAt)))
    .orderBy(asc(examPassages.id))
    .all()
    .map(toPassage)
}
