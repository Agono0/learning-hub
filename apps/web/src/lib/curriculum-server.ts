/**
 * Server-side curriculum persistence — shared by
 * /api/ai/generate (kind: 'course') and /api/curriculum (POST generate).
 */
import { and, eq, inArray } from 'drizzle-orm'
import {
  courses,
  lessons,
  mastery,
  skillEdges,
  skills,
  tracks,
  units,
} from '@learning-hub/db/schema/04-curriculum'
import { withTransaction } from '@learning-hub/db/transaction'
import type { LearningHubDB } from '@learning-hub/db/client'
import { appendAuthoringLog } from '@learning-hub/db/repos/authoring-log'
import { requireContentScope, type ContentScope } from '@learning-hub/db/repos/content-scope'
import { inCurriculumWorkspace } from '@learning-hub/db/repos/curriculum-scope'
import { type GeneratedCourse } from '@learning-hub/core/curriculum/pedagogy'

/** Ids created by insertGeneratedCourse (track/course/units/lessons/skills). */
export interface InsertedCourseIds {
  trackId: number
  courseId: number
  unitIds: number[]
  lessonIds: number[]
  skillIds: number[]
  edgeCount: number
}

/**
 * Persist a validated GeneratedCourse: track → course → units → lessons +
 * skill DAG + mastery seeds. One atomic transaction — a partially-inserted
 * course (track without lessons, skills without edges) can never be committed.
 */
export function insertGeneratedCourse(
  /**
   * The workspace the course is generated into (#7074). Required: a generated course that lands with
   * no workspace is a course its own author cannot see once the tree read names one, which is what
   * happened before this argument existed.
   */
  scope: ContentScope,
  parsed: GeneratedCourse,
  /** Who generated it, for the change log (LMS-167). Omitted by callers with no verified actor. */
  actorId?: string,
  /**
   * The language the author stated for this course, already normalised by the route that read it.
   *
   * Left out rather than guessed when nobody stated one: `contentDirection` falls back to the course
   * language only for text with no letters of its own, so a wrong value misdirects exactly the
   * content that cannot correct itself, while a missing one reads as "not stated" (#3306).
   */
  language?: string | null,
): InsertedCourseIds {
  return withTransaction((tx) => {
    const workspaceId = requireContentScope(scope, 'insertGeneratedCourse')
    const [track] = tx
      .insert(tracks)
      .values({
        workspaceId,
        title: parsed.title,
        description: parsed.description ?? null,
        emoji: parsed.emoji ?? '🎯',
      })
      .returning()
      .all()
    const [course] = tx
      .insert(courses)
      .values({
        workspaceId,
        trackId: track!.id,
        title: parsed.title,
        description: parsed.description ?? null,
        order: 0,
        ownerActorId: actorId ?? null,
        language: language ?? null,
      })
      .returning()
      .all()
    // LMS-167: a course built from a screen is an authoring change, so it leaves one `created`
    // row in the same transaction. No item rows: the whole course is new, and the one row says so.
    if (actorId) {
      appendAuthoringLog(
        {
          courseId: course!.id,
          actorId,
          action: 'created',
          targetKind: 'course',
          targetId: String(course!.id),
        },
        tx as unknown as LearningHubDB,
      )
    }

    const unitIds: number[] = []
    const lessonIds: number[] = []
    for (const [ui, unit] of parsed.units.entries()) {
      const [u] = tx
        .insert(units)
        .values({ workspaceId, courseId: course!.id, title: unit.title, order: ui })
        .returning()
        .all()
      unitIds.push(u!.id)
      for (const [li, lesson] of unit.lessons.entries()) {
        const [l] = tx
          .insert(lessons)
          .values({
            workspaceId,
            unitId: u!.id,
            title: lesson.title,
            type: lesson.type ?? 'concept',
            objective: lesson.objective,
            bloomVerb: lesson.bloomVerb,
            content: { body: lesson.objective, quiz: lesson.cards },
            order: li,
          })
          .returning()
          .all()
        lessonIds.push(l!.id)
      }
    }

    // skill DAG (names → ids, requires → edges)
    const skillIds: number[] = []
    const idByName = new Map<string, number>()
    for (const s of parsed.skills) {
      const existing = tx
        .select()
        .from(skills)
        .where(and(eq(skills.name, s.name), inCurriculumWorkspace(skills.workspaceId, workspaceId)))
        .limit(1)
        .get()
      let id: number
      if (existing) {
        id = existing.id
      } else {
        const [created] = tx
          .insert(skills)
          .values({ workspaceId, name: s.name, trackId: track!.id })
          .returning()
          .all()
        id = created!.id
      }
      skillIds.push(id)
      idByName.set(s.name, id)
    }
    let edgeCount = 0
    for (const s of parsed.skills) {
      const toId = idByName.get(s.name)
      if (!toId) continue
      for (const reqName of s.requires ?? []) {
        const fromId = idByName.get(reqName)
        if (!fromId || fromId === toId) continue
        try {
          tx.insert(skillEdges).values({ workspaceId, fromSkillId: fromId, toSkillId: toId }).run()
          edgeCount++
        } catch {
          // duplicate edge — ignore
        }
      }
    }
    // seed mastery rows (BKT pKnown default 0.1) for fresh skills
    const existingMastery = tx
      .select({ skillId: mastery.skillId })
      .from(mastery)
      .where(skillIds.length ? inArray(mastery.skillId, skillIds) : eq(mastery.skillId, -1))
      .all()
    const have = new Set(existingMastery.map((m) => m.skillId))
    for (const id of skillIds) {
      if (!have.has(id)) {
        tx.insert(mastery).values({ workspaceId, skillId: id }).onConflictDoNothing().run()
      }
    }

    return { trackId: track!.id, courseId: course!.id, unitIds, lessonIds, skillIds, edgeCount }
  })
}
