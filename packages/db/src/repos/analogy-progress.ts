import { desc, eq } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { analogyProgress } from '../schema'

/**
 * Analogy and apprenticeship studio progress (spec 39 file 08, APT-801).
 *
 * Both studios kept their progress in React state, so a reload lost the active
 * trace, the answers, the unlocked principles and the last score. One row per
 * suite is enough: a learner works one suite at a time, and the row is the
 * snapshot the studio restores on mount.
 *
 * Device-local. There is no owner column on purpose: the database belongs to one
 * learner, so a route must take the owner from the session, never from the body.
 */

export interface AnalogyProgressInput {
  suiteId: string
  surface: 'analogy' | 'apprenticeship'
  stage?: number
  traceId?: string | null
  principleIds?: string[]
  answers?: Record<string, string>
  analogyScore?: number | null
  apprenticeshipScore?: number | null
}

export interface AnalogyProgressRecord {
  suiteId: string
  surface: 'analogy' | 'apprenticeship'
  stage: number
  traceId: string | null
  principleIds: string[]
  answers: Record<string, string>
  analogyScore: number | null
  apprenticeshipScore: number | null
  updatedAt: string
}

const clampScore = (score: number | null | undefined): number | null => {
  if (score === null || score === undefined) return null
  if (!Number.isFinite(score)) return null
  return Math.max(0, Math.min(100, Math.round(score)))
}

const clampStage = (stage: number | undefined): number => {
  if (stage === undefined || !Number.isFinite(stage)) return 1
  return Math.max(1, Math.min(6, Math.round(stage)))
}

function toRecord(row: typeof analogyProgress.$inferSelect): AnalogyProgressRecord {
  return {
    suiteId: row.suiteId,
    surface: row.surface === 'apprenticeship' ? 'apprenticeship' : 'analogy',
    stage: row.stage,
    traceId: row.traceId ?? null,
    principleIds: Array.isArray(row.principleIds) ? row.principleIds : [],
    answers: row.answers && typeof row.answers === 'object' ? row.answers : {},
    analogyScore: row.analogyScore ?? null,
    apprenticeshipScore: row.apprenticeshipScore ?? null,
    updatedAt: row.updatedAt,
  }
}

/** The saved snapshot for one suite, or null when the learner never opened it. */
export function loadAnalogyProgress(
  suiteId: string,
  opts: { db?: LearningHubDB } = {},
): AnalogyProgressRecord | null {
  const db = opts.db ?? getDb()
  const row = db.select().from(analogyProgress).where(eq(analogyProgress.suiteId, suiteId)).get()
  return row ? toRecord(row) : null
}

/**
 * Save a snapshot for one suite. A second save for the same suite replaces the
 * row, so a reload restores the newest state and never a pile of partial ones.
 * Fields the caller omits keep the stored value.
 */
export function saveAnalogyProgress(
  input: AnalogyProgressInput,
  opts: { db?: LearningHubDB; now?: Date } = {},
): AnalogyProgressRecord {
  const db = opts.db ?? getDb()
  const now = (opts.now ?? new Date()).toISOString()
  const existing = loadAnalogyProgress(input.suiteId, { db })

  const values = {
    suiteId: input.suiteId,
    surface: input.surface,
    stage: clampStage(input.stage ?? existing?.stage),
    traceId: input.traceId !== undefined ? input.traceId : (existing?.traceId ?? null),
    principleIds: input.principleIds ?? existing?.principleIds ?? [],
    answers: input.answers ?? existing?.answers ?? {},
    analogyScore:
      input.analogyScore !== undefined
        ? clampScore(input.analogyScore)
        : (existing?.analogyScore ?? null),
    apprenticeshipScore:
      input.apprenticeshipScore !== undefined
        ? clampScore(input.apprenticeshipScore)
        : (existing?.apprenticeshipScore ?? null),
    updatedAt: now,
  }

  db.insert(analogyProgress)
    .values(values)
    .onConflictDoUpdate({ target: analogyProgress.suiteId, set: values })
    .run()

  return loadAnalogyProgress(input.suiteId, { db })!
}

/** Newest first, for a "continue where you left off" list. */
export function listAnalogyProgress(
  limit = 20,
  opts: { db?: LearningHubDB } = {},
): AnalogyProgressRecord[] {
  const db = opts.db ?? getDb()
  return db
    .select()
    .from(analogyProgress)
    .orderBy(desc(analogyProgress.updatedAt))
    .limit(Math.max(1, Math.min(200, limit)))
    .all()
    .map(toRecord)
}
