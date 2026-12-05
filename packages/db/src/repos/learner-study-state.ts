/**
 * A learner's Chunks and Resurface state, one record per learner and surface (migration 607).
 *
 * The record is opaque JSON here: core owns its shape and validates it before it reaches this file.
 * What this file owns is the write rule. A write names the revision the writer last saw. It lands
 * only when that is still the stored revision (a first write names 0); otherwise nothing is
 * written and the current row comes back, so the caller can reconcile instead of overwriting
 * another device. The check and the write are one statement, so two writers racing cannot both win.
 *
 * Every function takes the learner's actor id, which the route got from `requirePrincipal`. There
 * is no read or write that is not scoped to one.
 */
import { getDb, type LearningHubDB } from '../client'

export type StudySurface = 'chunks' | 'resurface' | 'resurface-notes'

export interface StudyStateRow {
  state: unknown
  /** 0 when the learner has never saved this surface to the server. */
  revision: number
  updatedAt: string | null
}

interface Raw {
  state_json: string
  revision: number
  updated_at: string
}

const NONE: StudyStateRow = { state: null, revision: 0, updatedAt: null }

/** The stored record, or `{ state: null, revision: 0 }` when there is none (or it no longer parses). */
export function getStudyState(
  actorId: string,
  surface: StudySurface,
  options: { database?: LearningHubDB } = {},
): StudyStateRow {
  const db = options.database ?? getDb()
  const raw = db.$client
    .prepare(
      'SELECT state_json, revision, updated_at FROM learner_study_state WHERE actor_id = ? AND surface = ?',
    )
    .get(actorId, surface) as Raw | undefined
  if (!raw) return NONE
  try {
    return { state: JSON.parse(raw.state_json), revision: raw.revision, updatedAt: raw.updated_at }
  } catch {
    // A row that is not JSON is served as empty at its revision, so the next write can replace it.
    return { state: null, revision: raw.revision, updatedAt: raw.updated_at }
  }
}

export type PutStudyStateResult =
  { ok: true; row: StudyStateRow } | { ok: false; current: StudyStateRow }

/** Store `stateJson` when `baseRevision` is the stored revision; otherwise return the stored row. */
export function putStudyState(
  actorId: string,
  surface: StudySurface,
  stateJson: string,
  baseRevision: number,
  now: string = new Date().toISOString(),
  options: { database?: LearningHubDB } = {},
): PutStudyStateResult {
  const db = options.database ?? getDb()
  const client = db.$client
  const next = baseRevision + 1
  const changes =
    baseRevision === 0
      ? client
          .prepare(
            `INSERT INTO learner_study_state (actor_id, surface, state_json, revision, updated_at)
             VALUES (?, ?, ?, ?, ?) ON CONFLICT (actor_id, surface) DO NOTHING`,
          )
          .run(actorId, surface, stateJson, next, now).changes
      : client
          .prepare(
            `UPDATE learner_study_state SET state_json = ?, revision = ?, updated_at = ?
             WHERE actor_id = ? AND surface = ? AND revision = ?`,
          )
          .run(stateJson, next, now, actorId, surface, baseRevision).changes
  if (changes === 1) {
    return { ok: true, row: { state: JSON.parse(stateJson), revision: next, updatedAt: now } }
  }
  return { ok: false, current: getStudyState(actorId, surface, options) }
}
