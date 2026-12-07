/**
 * Teaching-system persistence (the per-course choice and the learner's per-course adaptation).
 *
 * The rules live in `@learning-hub/core/teaching-systems/index`: what a system may be, and how a course
 * choice, a learner profile and the learner's own override resolve into one config with the layer
 * that set each field. This file only reads and writes the two places that data lives.
 *
 * Nothing here decides a value. A patch is validated by the caller (`mergeTeachingConfig`) before
 * it arrives, and a stored patch is validated again on read, because a JSON column is a place
 * where a bad write can sit quietly for months.
 */
import { and, eq } from 'drizzle-orm'
import {
  mergeTeachingConfig,
  DEFAULT_TEACHING_CONFIG,
  type TeachingConfigPatch,
} from '@learning-hub/core/teaching-systems/index'
import { getDb } from '../client'
import { courseTeachingAdaptations, courses } from '../schema'

/** What a course stores about how it teaches. */
export interface CourseTeachingRecord {
  systemId: string | null
  /** The course's own overrides; empty when it only names a system. */
  patch: TeachingConfigPatch
}

/** What one learner's adaptation row holds: the pipeline half and the presentation half. */
export interface TeachingAdaptationRecord {
  /** Fields that change what the session does. */
  teaching: TeachingConfigPatch
  /** Fields that change what the session shows: compact mode, the warm-up phase. */
  /** Deprecated (docs/adr/0006): nothing reads it. Optional so a write can leave the stored value
   * alone; an absent value is carried forward, never blanked. */
  presentation?: Record<string, unknown>
  /** The profile that produced it, for the learner's own line. Never a diagnosis. */
  label: string | null
}

/**
 * The course whose exercise cards live in this deck, when one does (`courses.deckId`). A studio that
 * knows only the deck it is working on asks this before writing anything, so a deck that belongs to
 * no course can be left alone instead of guessing a course for it.
 */
export function courseForDeck(deckId: number): number | null {
  const db = getDb()
  const [row] = db
    .select({ id: courses.id })
    .from(courses)
    .where(eq(courses.deckId, deckId))
    .limit(1)
    .all()
  return row?.id ?? null
}

/** Read the teaching config a course chose. Null when the course does not exist. */
export function courseTeaching(courseId: number): CourseTeachingRecord | null {
  const db = getDb()
  const [row] = db
    .select({
      teachingSystem: courses.teachingSystem,
      teachingConfig: courses.teachingConfig,
    })
    .from(courses)
    .where(eq(courses.id, courseId))
    .limit(1)
    .all()
  if (!row) return null
  return {
    systemId: row.teachingSystem ?? null,
    patch: validPatch(row.teachingConfig),
  }
}

/**
 * Store the teaching config a course chose. The patch is validated here rather than trusted from
 * the screen: an unknown key or an out-of-range limit is refused, and the caller shows the field.
 */
export function setCourseTeaching(
  courseId: number,
  next: { systemId: string | null; patch: TeachingConfigPatch | null },
): { ok: true } | { ok: false; error: string; field: string } {
  const patch = next.patch ?? {}
  const merged = mergeTeachingConfig(DEFAULT_TEACHING_CONFIG, patch)
  if (!merged.ok) return { ok: false, error: merged.error, field: String(merged.field) }
  const db = getDb()
  db.update(courses)
    .set({
      teachingSystem: next.systemId,
      teachingConfig: Object.keys(patch).length > 0 ? (patch as Record<string, unknown>) : null,
      updatedAt: new Date().toISOString(),
    })
    .where(eq(courses.id, courseId))
    .run()
  return { ok: true }
}

/** The learner's own adaptation for one course, or null when they have none. */
export function teachingAdaptation(
  courseId: number,
  userId: string,
): TeachingAdaptationRecord | null {
  const db = getDb()
  const [row] = db
    .select()
    .from(courseTeachingAdaptations)
    .where(
      and(
        eq(courseTeachingAdaptations.courseId, courseId),
        eq(courseTeachingAdaptations.userId, userId),
      ),
    )
    .limit(1)
    .all()
  if (!row) return null
  const stored = (row.adaptations ?? {}) as Record<string, unknown>
  return {
    teaching: validPatch(stored.teaching),
    presentation:
      stored.presentation && typeof stored.presentation === 'object'
        ? (stored.presentation as Record<string, unknown>)
        : {},
    label: row.label ?? null,
  }
}

/**
 * Write the learner's own adaptation. This is the learner's row and only the learner's: the route
 * keys it on the verified account, so a course owner can never write it for someone else.
 */
export function setTeachingAdaptation(
  courseId: number,
  userId: string,
  next: TeachingAdaptationRecord,
): { ok: true } | { ok: false; error: string; field: string } {
  const merged = mergeTeachingConfig(DEFAULT_TEACHING_CONFIG, next.teaching)
  if (!merged.ok) return { ok: false, error: merged.error, field: String(merged.field) }
  const db = getDb()
  const now = new Date().toISOString()
  const existing = teachingAdaptation(courseId, userId)
  const adaptations = {
    teaching: next.teaching as Record<string, unknown>,
    // Deprecated half: a write that does not name it keeps what is stored.
    presentation: next.presentation ?? existing?.presentation ?? {},
  }
  if (existing) {
    db.update(courseTeachingAdaptations)
      .set({ adaptations, label: next.label, updatedAt: now })
      .where(
        and(
          eq(courseTeachingAdaptations.courseId, courseId),
          eq(courseTeachingAdaptations.userId, userId),
        ),
      )
      .run()
  } else {
    db.insert(courseTeachingAdaptations)
      .values({ courseId, userId, adaptations, label: next.label, createdAt: now, updatedAt: now })
      .run()
  }
  return { ok: true }
}

/** Delete the learner's adaptation: they are back on the course's own choice. */
export function clearTeachingAdaptation(courseId: number, userId: string): void {
  const db = getDb()
  db.delete(courseTeachingAdaptations)
    .where(
      and(
        eq(courseTeachingAdaptations.courseId, courseId),
        eq(courseTeachingAdaptations.userId, userId),
      ),
    )
    .run()
}

/**
 * A stored patch that no longer validates is treated as empty rather than passed on: a config the
 * schema cannot read is a bug, and a session must not be shaped by it. The write path refuses bad
 * patches, so this is the second line of defence, not the first.
 */
function validPatch(value: unknown): TeachingConfigPatch {
  const merged = mergeTeachingConfig(DEFAULT_TEACHING_CONFIG, value ?? {})
  return merged.ok ? merged.config : {}
}
