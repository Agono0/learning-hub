/**
 * Mental rotation attempts (spec 45, SPR-301). Append only; the studio shows the newest 50.
 */
import { desc } from 'drizzle-orm'
import { getDb, type LearningHubDB } from '../client'
import { spatialAttempts, type SpatialAttemptRow } from '../schema'

/** The studio's history cap. Older rows stay in the table. */
export const SPATIAL_HISTORY_LIMIT = 50

export interface SpatialAttemptInput {
  trialId: string
  userResponseCongruent: boolean
  isCorrect: boolean
  reactionTimeMs: number
  angularDisparityDeg: number
}

/** Stores one answered trial. Times and angles are rounded to whole numbers. */
export function recordSpatialAttempt(
  input: SpatialAttemptInput,
  database?: LearningHubDB,
): SpatialAttemptRow {
  const db = database ?? getDb()
  const [row] = db
    .insert(spatialAttempts)
    .values({
      trialId: input.trialId,
      userResponseCongruent: input.userResponseCongruent,
      isCorrect: input.isCorrect,
      reactionTimeMs: Math.round(input.reactionTimeMs),
      angularDisparityDeg: Math.round(input.angularDisparityDeg),
    })
    .returning()
    .all()
  return row!
}

/** Newest first. `limit` is clamped to 1 to 200. */
export function listSpatialAttempts(
  limit: number = SPATIAL_HISTORY_LIMIT,
  database?: LearningHubDB,
): SpatialAttemptRow[] {
  const db = database ?? getDb()
  const n = Math.min(200, Math.max(1, Math.floor(limit)))
  return db
    .select()
    .from(spatialAttempts)
    .orderBy(desc(spatialAttempts.createdAt), desc(spatialAttempts.id))
    .limit(n)
    .all()
}
