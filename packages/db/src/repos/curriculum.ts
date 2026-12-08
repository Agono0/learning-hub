/**
 * Curriculum repository — import/export LHCF courses.
 *
 * Shared by every host (web handlers, MCP tools, CLI) so a course imported
 * anywhere behaves identically.
 *
 * Import is an idempotent UPSERT keyed by slugs:
 * - same course slug → the course is updated in place, never duplicated;
 * - lessons/modules/project stages are matched by slug (progress survives);
 * - every lesson exercise is a real `exercise` card keyed by
 *   `lhcf:<course>/<lesson>/<exercise id|position>` — re-importing updates the
 *   card content but KEEPS its FSRS memory state and review history;
 * - exercises removed from the course are SUSPENDED, never deleted, so the
 *   review log stays intact. Removed modules/lessons are deleted (their cards
 *   are suspended first).
 * Everything happens in one transaction: an import fully lands or not at all.
 */
import { and, desc, eq, inArray, isNull, like } from 'drizzle-orm'
import {
  isBloomVerb,
  slugify,
  type LhcfCourse,
  type LhcfLesson,
} from '@learning-hub/core/curriculum'
import { canDeleteCourse, deleteGuard } from '@learning-hub/core/courses'
import { diffCourseItems } from '@learning-hub/core/authoring/item-diff'
import { courseRecords } from './lifecycle'
import { getDb, type LearningHubDB } from '../client'
import {
  authoringLog,
  cards,
  courseProjectStages,
  coursePrerequisites,
  courses,
  decks,
  lessons,
  skillEdges,
  skills,
  tracks,
  units,
  type LessonContent,
} from '../schema'
import { withTransaction, type Transaction } from '../transaction'
import { requireContentScope, type ContentScope } from './content-scope'
import { inCurriculumWorkspace } from './curriculum-scope'

/**
 * The four levels of the tree, each filtered to one workspace (#7074).
 *
 * The tree used to be read install-wide: four selects with no filter on any of them, so every
 * workspace's tracks, courses, units and lessons came back to every caller. The filter belongs here,
 * beside the rows, so the handler cannot read the tree without naming a workspace.
 */
export function listCurriculumTree(
  scope: ContentScope,
  database?: LearningHubDB,
): {
  trackRows: (typeof tracks.$inferSelect)[]
  courseRows: (typeof courses.$inferSelect)[]
  unitRows: (typeof units.$inferSelect)[]
  lessonRows: (typeof lessons.$inferSelect)[]
} {
  const db = database ?? getDb()
  const workspaceId = requireContentScope(scope, 'listCurriculumTree')
  return {
    trackRows: db
      .select()
      .from(tracks)
      .where(inCurriculumWorkspace(tracks.workspaceId, workspaceId))
      .orderBy(desc(tracks.createdAt))
      .all(),
    courseRows: db
      .select()
      .from(courses)
      .where(inCurriculumWorkspace(courses.workspaceId, workspaceId))
      .all(),
    unitRows: db
      .select()
      .from(units)
      .where(inCurriculumWorkspace(units.workspaceId, workspaceId))
      .orderBy(units.order)
      .all(),
    lessonRows: db
      .select()
      .from(lessons)
      .where(inCurriculumWorkspace(lessons.workspaceId, workspaceId))
      .orderBy(lessons.order)
      .all(),
  }
}

/**
 * The workspace a course row names (#7074).
 *
 * For a route that was authorized on the course itself - a teacher exporting it, a share link that
 * names it - the course is what decides the scope, not the caller: the read is scoped to the
 * workspace the course lives in. Everywhere else the caller's own workspace is the scope, and a
 * course from another workspace is then not found at all.
 */
export function courseWorkspaceId(courseId: number, database?: LearningHubDB): string | null {
  const db = database ?? getDb()
  const row = db
    .select({ workspaceId: courses.workspaceId })
    .from(courses)
    .where(eq(courses.id, courseId))
    .get()
  return row?.workspaceId ?? null
}

/** What an import changed — shown to the learner after importing. */
export interface CurriculumImportReport {
  courseId: number
  trackId: number
  deckId: number
  /** false when an existing course (same slug) was updated. */
  created: boolean
  modules: { added: number; updated: number; removed: number }
  lessons: { added: number; updated: number; removed: number }
  exercises: { added: number; updated: number; suspended: number }
  skills: { added: number; reused: number; edges: number }
  stages: { added: number; updated: number; removed: number }
}

/** Card key for one lesson exercise (stable across re-imports). */
export function exerciseSourceKey(
  courseSlug: string,
  lessonSlug: string,
  exerciseId: string | undefined,
  position: number,
): string {
  return `lhcf:${courseSlug}/${lessonSlug}/${exerciseId ?? position + 1}`
}

const DEFAULT_TRACK = { slug: 'my-courses', title: 'My courses' }
const now = () => new Date().toISOString()

function bloomVerbOf(objective: string): string | null {
  const first =
    objective
      .split(/\s+/)[0]
      ?.replace(/[^\p{L}]/gu, '')
      .toLowerCase() ?? ''
  return isBloomVerb(first) ? first : null
}

function lessonContent(lesson: LhcfLesson, cardIds: number[]): LessonContent {
  return {
    body: lesson.summary ?? lesson.objective,
    cardIds,
    summary: lesson.summary,
    theory: lesson.theory,
    workedExamples: lesson.workedExamples,
    keyTerms: lesson.keyTerms,
    resources: lesson.resources,
    reflection: lesson.reflection,
    skills: lesson.skills,
  }
}

/** Find or create the course's deck (deck names are unique; avoid stealing a user's deck). */
function ensureDeck(
  tx: Transaction,
  course: LhcfCourse,
  existingDeckId: number | null,
  workspaceId: string | null,
): number {
  if (existingDeckId !== null) {
    const deck = tx.select({ id: decks.id }).from(decks).where(eq(decks.id, existingDeckId)).get()
    if (deck) return deck.id
  }
  const base = course.title
  for (let n = 1; n < 100; n++) {
    const name = n === 1 ? base : `${base} (${n})`
    const taken = tx.select({ id: decks.id }).from(decks).where(eq(decks.name, name)).get()
    if (!taken) {
      const [deck] = tx
        .insert(decks)
        .values({
          workspaceId,
          name,
          description: `Exercises of the course “${course.title}”`,
          emoji: course.emoji ?? '📘',
        })
        .returning()
        .all()
      return deck!.id
    }
  }
  throw new Error('could not find a free deck name for this course')
}

/**
 * Import (or re-import) a validated LHCF course. Returns what changed.
 * Pass `database` to target a specific connection (tests); defaults to the active DB.
 */
export function importCurriculum(
  scope: ContentScope | undefined,
  course: LhcfCourse,
  database?: LearningHubDB,
  /** Who imported it, for the change log (LMS-167). Omitted by callers that have no actor. */
  actorId?: string,
): CurriculumImportReport {
  const workspaceId = requireContentScope(scope, 'importCurriculum')
  return withTransaction((tx) => {
    const stamp = now()

    // ── track ──
    const trackKey = course.track
      ? { slug: slugify(course.track), title: course.track }
      : DEFAULT_TRACK
    let track = tx
      .select()
      .from(tracks)
      .where(
        and(eq(tracks.slug, trackKey.slug), inCurriculumWorkspace(tracks.workspaceId, workspaceId)),
      )
      .get()
    if (!track) {
      ;[track] = tx
        .insert(tracks)
        .values({
          workspaceId,
          slug: trackKey.slug,
          title: trackKey.title,
          emoji: course.track ? (course.emoji ?? '🎯') : '📚',
        })
        .returning()
        .all()
    }
    const trackId = track!.id

    // ── course ──
    const existing = tx
      .select()
      .from(courses)
      .where(
        and(eq(courses.slug, course.slug), inCurriculumWorkspace(courses.workspaceId, workspaceId)),
      )
      .get()
    const courseValues = {
      workspaceId,
      trackId,
      title: course.title,
      description: course.description ?? null,
      slug: course.slug,
      subtitle: course.subtitle ?? null,
      emoji: course.emoji ?? null,
      level: course.level ?? null,
      language: course.language ?? null,
      estHours: course.estHours ?? null,
      spec: course,
      updatedAt: stamp,
    }
    let courseId: number
    if (existing) {
      tx.update(courses)
        .set(courseValues)
        .where(
          and(eq(courses.id, existing.id), inCurriculumWorkspace(courses.workspaceId, workspaceId)),
        )
        .run()
      courseId = existing.id
    } else {
      const [row] = tx
        .insert(courses)
        .values({ ...courseValues, workspaceId, order: 0, ownerActorId: actorId ?? null })
        .returning()
        .all()
      courseId = row!.id
    }
    const deckId = ensureDeck(tx, course, existing?.deckId ?? null, workspaceId)
    if (existing?.deckId !== deckId)
      tx.update(courses)
        .set({ deckId })
        .where(
          and(eq(courses.id, courseId), inCurriculumWorkspace(courses.workspaceId, workspaceId)),
        )
        .run()

    // LMS-167: an import is an authoring change, so it leaves one row: created or updated,
    // whichever the upsert did. Written inside the same transaction as the import itself, so a
    // rolled-back import leaves no row behind.
    if (actorId) {
      const version = course.version ?? null
      // Rule 8: one row per changed item next to the row for the change itself. The items come
      // from the stored document against the incoming one, so the log names the lesson that
      // changed rather than only the course. A legacy course with no stored document has nothing
      // to compare, and then only the course row is written.
      const items = existing ? diffCourseItems(existing.spec ?? null, course) : []
      tx.insert(authoringLog)
        .values([
          {
            courseId,
            version,
            actorId,
            action: existing ? 'updated' : 'created',
            targetKind: 'course',
            targetId: String(courseId),
            at: stamp,
          },
          ...items.map((item) => ({
            courseId,
            version,
            actorId,
            action: item.action,
            targetKind: item.kind,
            targetId: item.id,
            at: stamp,
          })),
        ])
        .run()
    }

    // ── skills (global by name — knowledge is shared across courses) ──
    const skillIdBySlug = new Map<string, number>()
    const report: CurriculumImportReport = {
      courseId,
      trackId,
      deckId,
      created: !existing,
      modules: { added: 0, updated: 0, removed: 0 },
      lessons: { added: 0, updated: 0, removed: 0 },
      exercises: { added: 0, updated: 0, suspended: 0 },
      skills: { added: 0, reused: 0, edges: 0 },
      stages: { added: 0, updated: 0, removed: 0 },
    }
    for (const s of course.skills) {
      const found = tx
        .select()
        .from(skills)
        .where(and(eq(skills.name, s.name), inCurriculumWorkspace(skills.workspaceId, workspaceId)))
        .get()
      if (found) {
        skillIdBySlug.set(s.slug, found.id)
        report.skills.reused++
      } else {
        const [row] = tx
          .insert(skills)
          .values({ name: s.name, description: s.description ?? null, trackId, workspaceId })
          .returning()
          .all()
        skillIdBySlug.set(s.slug, row!.id)
        report.skills.added++
      }
    }
    for (const s of course.skills) {
      const to = skillIdBySlug.get(s.slug)!
      for (const req of s.requires) {
        const from = skillIdBySlug.get(req)
        if (from === undefined || from === to) continue
        const result = tx
          .insert(skillEdges)
          .values({ workspaceId, fromSkillId: from, toSkillId: to })
          .onConflictDoNothing()
          .run()
        report.skills.edges += result.changes
      }
    }

    // ── modules (units) ──
    const oldUnits = tx.select().from(units).where(eq(units.courseId, courseId)).all()
    const unitBySlug = new Map(oldUnits.filter((u) => u.slug).map((u) => [u.slug!, u]))
    const unitIdBySlug = new Map<string, number>()
    course.modules.forEach((m, order) => {
      const prev = unitBySlug.get(m.slug)
      if (prev) {
        tx.update(units)
          .set({ title: m.title, description: m.description ?? null, order })
          .where(eq(units.id, prev.id))
          .run()
        unitIdBySlug.set(m.slug, prev.id)
        report.modules.updated++
      } else {
        const [row] = tx
          .insert(units)
          .values({
            workspaceId,
            courseId,
            slug: m.slug,
            title: m.title,
            description: m.description ?? null,
            order,
          })
          .returning()
          .all()
        unitIdBySlug.set(m.slug, row!.id)
        report.modules.added++
      }
    })

    // ── lessons + exercise cards ──
    const oldLessons = oldUnits.length
      ? tx
          .select()
          .from(lessons)
          .where(
            inArray(
              lessons.unitId,
              oldUnits.map((u) => u.id),
            ),
          )
          .all()
      : []
    const lessonBySlug = new Map(oldLessons.filter((l) => l.slug).map((l) => [l.slug!, l]))
    const keyPrefix = `lhcf:${course.slug}/`
    const oldCards = tx
      .select({ id: cards.id, sourceKey: cards.sourceKey })
      .from(cards)
      .where(like(cards.sourceKey, `${keyPrefix}%`))
      .all()
    const cardByKey = new Map(oldCards.map((c) => [c.sourceKey!, c.id]))
    const liveKeys = new Set<string>()
    const keptLessonIds = new Set<number>()

    for (const m of course.modules) {
      const unitId = unitIdBySlug.get(m.slug)!
      m.lessons.forEach((lesson, order) => {
        const lessonSkillId = lesson.skills.length
          ? (skillIdBySlug.get(lesson.skills[0]!) ?? null)
          : null
        const cardIds: number[] = []
        lesson.exercises.forEach((exercise, position) => {
          const key = exerciseSourceKey(course.slug, lesson.slug, exercise.id, position)
          liveKeys.add(key)
          const exerciseSkillId = exercise.skill
            ? skillIdBySlug.get(slugify(exercise.skill))
            : undefined
          const skillId = exerciseSkillId ?? lessonSkillId
          const tags = ['lhcf', course.slug, m.slug]
          const prevId = cardByKey.get(key)
          if (prevId !== undefined) {
            // content changes; FSRS state (due/stability/reps…) is untouched
            tx.update(cards)
              .set({
                deckId,
                type: 'exercise',
                content: { exercise },
                tags,
                skillId,
                suspended: false,
              })
              .where(eq(cards.id, prevId))
              .run()
            cardIds.push(prevId)
            report.exercises.updated++
          } else {
            const [row] = tx
              .insert(cards)
              .values({
                deckId,
                type: 'exercise',
                content: { exercise },
                tags,
                source: 'curriculum',
                skillId,
                sourceKey: key,
                due: stamp,
                workspaceId,
              })
              .returning({ id: cards.id })
              .all()
            cardIds.push(row!.id)
            report.exercises.added++
          }
        })

        const values = {
          workspaceId,
          unitId,
          slug: lesson.slug,
          title: lesson.title,
          type: lesson.type,
          objective: lesson.objective,
          bloomVerb: bloomVerbOf(lesson.objective),
          estMinutes: lesson.estMinutes ?? null,
          skillId: lessonSkillId,
          order,
          content: lessonContent(lesson, cardIds),
        }
        const prev = lessonBySlug.get(lesson.slug)
        if (prev) {
          tx.update(lessons).set(values).where(eq(lessons.id, prev.id)).run()
          keptLessonIds.add(prev.id)
          report.lessons.updated++
        } else {
          const [row] = tx.insert(lessons).values(values).returning({ id: lessons.id }).all()
          keptLessonIds.add(row!.id)
          report.lessons.added++
        }
      })
    }

    // exercises no longer in the course: suspend (keep history)
    const stale = oldCards.filter((c) => !liveKeys.has(c.sourceKey!)).map((c) => c.id)
    if (stale.length) {
      report.exercises.suspended = tx
        .update(cards)
        .set({ suspended: true })
        .where(inArray(cards.id, stale))
        .run().changes
    }
    // lessons / modules no longer in the course
    const goneLessons = oldLessons.filter((l) => !keptLessonIds.has(l.id)).map((l) => l.id)
    if (goneLessons.length)
      report.lessons.removed = tx
        .delete(lessons)
        .where(inArray(lessons.id, goneLessons))
        .run().changes
    const liveUnitIds = new Set(unitIdBySlug.values())
    const goneUnits = oldUnits.filter((u) => !liveUnitIds.has(u.id)).map((u) => u.id)
    if (goneUnits.length)
      report.modules.removed = tx.delete(units).where(inArray(units.id, goneUnits)).run().changes

    // ── project stages ──
    const oldStages = tx
      .select()
      .from(courseProjectStages)
      .where(eq(courseProjectStages.courseId, courseId))
      .all()
    const stageKey = (p: string, s: string) => `${p}/${s}`
    const stageByKey = new Map(oldStages.map((s) => [stageKey(s.projectSlug, s.stageSlug), s]))
    const liveStages = new Set<string>()
    let stageOrder = 0
    for (const project of course.projects) {
      for (const stage of project.stages) {
        const key = stageKey(project.slug, stage.slug)
        liveStages.add(key)
        const prev = stageByKey.get(key)
        // `checked` is not written here any more: the ticks belong to a learner in
        // `course_project_stage_progress`, and the stage row's column was one learner's ticks for
        // everyone in the workspace. Importing a course changes the definition, never a person's work.
        const values = {
          projectTitle: project.title,
          title: stage.title,
          description: stage.description,
          checklist: stage.checklist,
          order: stageOrder++,
        }
        if (prev) {
          tx.update(courseProjectStages)
            .set(values)
            .where(eq(courseProjectStages.id, prev.id))
            .run()
          report.stages.updated++
        } else {
          tx.insert(courseProjectStages)
            .values({
              ...values,
              workspaceId,
              courseId,
              projectSlug: project.slug,
              stageSlug: stage.slug,
            })
            .run()
          report.stages.added++
        }
      }
    }
    const goneStages = oldStages
      .filter((s) => !liveStages.has(stageKey(s.projectSlug, s.stageSlug)))
      .map((s) => s.id)
    if (goneStages.length) {
      report.stages.removed = tx
        .delete(courseProjectStages)
        .where(
          and(
            eq(courseProjectStages.courseId, courseId),
            inArray(courseProjectStages.id, goneStages),
          ),
        )
        .run().changes
    }

    return report
  }, database)
}

/**
 * Export a course as LHCF. Courses imported from LHCF return their stored
 * document (exact round-trip); legacy courses are rebuilt from their rows.
 * Returns null when the course does not exist.
 */
export function exportCurriculum(
  scope: ContentScope,
  courseId: number,
  database?: LearningHubDB,
): LhcfCourse | null {
  const workspaceId = requireContentScope(scope, 'exportCurriculum')
  return withTransaction((tx) => {
    const course = tx
      .select()
      .from(courses)
      .where(and(eq(courses.id, courseId), inCurriculumWorkspace(courses.workspaceId, workspaceId)))
      .get()
    if (!course) return null
    if (course.spec) return course.spec

    // legacy course → minimal LHCF (no exercises: legacy lessons had none as cards)
    const courseUnits = tx
      .select()
      .from(units)
      .where(
        and(eq(units.courseId, courseId), inCurriculumWorkspace(units.workspaceId, workspaceId)),
      )
      .orderBy(units.order)
      .all()
    const slugger = new Set<string>()
    const unique = (s: string) => {
      let c = s
      for (let n = 2; slugger.has(c); n++) c = `${s}-${n}`
      slugger.add(c)
      return c
    }
    const modules = courseUnits.map((u) => {
      const rows = tx
        .select()
        .from(lessons)
        .where(
          and(eq(lessons.unitId, u.id), inCurriculumWorkspace(lessons.workspaceId, workspaceId)),
        )
        .orderBy(lessons.order)
        .all()
      return {
        slug: u.slug ?? unique(slugify(u.title)),
        title: u.title,
        description: u.description ?? undefined,
        lessons: rows.map((l) => ({
          slug: l.slug ?? unique(slugify(l.title)),
          title: l.title,
          objective: l.objective ?? `Explain ${l.title}`,
          type: 'concept' as const,
          estMinutes: l.estMinutes ?? undefined,
          skills: [],
          summary: l.content?.body && l.content.body !== l.objective ? l.content.body : undefined,
          theory: l.content?.theory ?? [],
          workedExamples: l.content?.workedExamples ?? [],
          keyTerms: l.content?.keyTerms ?? [],
          resources: l.content?.resources ?? [],
          exercises: [],
          reflection: l.content?.reflection ?? [],
        })),
      }
    })
    return {
      lhcf: 1,
      slug: course.slug ?? slugify(course.title),
      title: course.title,
      description: course.description ?? undefined,
      tags: [],
      outcomes: [],
      prerequisites: [],
      // A course rebuilt from stored rows names no prerequisites by slug and no bank reference
      // (LMS-213); those live on the imported document, not on the rebuilt one.
      requiresCourses: [],
      skills: [],
      modules: modules.length ? modules : [{ slug: 'lessons', title: 'Lessons', lessons: [] }],
      projects: [],
      certificate: { minLessonCompletion: 1, requireFinalExam: true, requireProjects: true },
    } as LhcfCourse
  }, database)
}

/**
 * Delete a course and its exercise deck. Lessons, progress, stages, exam
 * attempts and certificates block deletion; empty course content cascades; the deck's cards go
 * with the deck. The review log is append-only and has no FK to cards, so
 * review history (and true-retention stats) survive. Skills are shared across
 * courses and are kept. Returns false when the course does not exist.
 */
export function deleteCourse(
  scope: ContentScope,
  courseId: number,
  database?: LearningHubDB,
): boolean {
  const workspaceId = requireContentScope(scope, 'deleteCourse')
  return withTransaction((tx) => {
    const course = tx
      .select()
      .from(courses)
      .where(and(eq(courses.id, courseId), inCurriculumWorkspace(courses.workspaceId, workspaceId)))
      .get()
    if (!course) return false
    if (!deleteGuard(courseRecords(courseId, tx)).ok) return false
    const edges = tx
      .select()
      .from(coursePrerequisites)
      .all()
      .map((row) => ({
        courseId: String(row.courseId),
        requiresCourseId: String(row.requiresCourseId),
        condition: row.condition,
      }))
    if (!canDeleteCourse(String(courseId), edges).allowed) return false
    tx.delete(courses)
      .where(and(eq(courses.id, courseId), inCurriculumWorkspace(courses.workspaceId, workspaceId)))
      .run()
    if (course.deckId !== null) tx.delete(decks).where(eq(decks.id, course.deckId)).run()
    return true
  }, database)
}

/**
 * Claim a course that records no owner (#3991).
 *
 * A course made before `owner_actor_id` existed has NULL there and nothing can say who made it. The
 * person who can edit it can claim it, and from then on it has an owner: it appears in their
 * holdings and pauses their deletion if it has learners and no co-author. The write is conditional
 * in SQL (`WHERE owner_actor_id IS NULL`) so two claims racing cannot both win, and a course that
 * already names an owner is refused rather than overwritten - ownership is what decides whose
 * deletion pauses, so moving it silently would move that pause onto someone who never agreed to it.
 */
export type ClaimCourseResult =
  | { ok: true; courseId: number }
  | { ok: false; error: 'not_found' }
  | { ok: false; error: 'already_owned'; ownerActorId: string | null }

export function claimCourseOwner(
  scope: ContentScope,
  courseId: number,
  actorId: string,
  database?: LearningHubDB,
): ClaimCourseResult {
  const workspaceId = requireContentScope(scope, 'claimCourseOwner')
  return withTransaction((tx) => {
    const row = tx
      .select({ id: courses.id, ownerActorId: courses.ownerActorId })
      .from(courses)
      .where(and(eq(courses.id, courseId), inCurriculumWorkspace(courses.workspaceId, workspaceId)))
      .get()
    if (!row) return { ok: false, error: 'not_found' } as const
    if (row.ownerActorId !== null) {
      return { ok: false, error: 'already_owned', ownerActorId: row.ownerActorId } as const
    }
    const changed = tx
      .update(courses)
      .set({ ownerActorId: actorId })
      .where(and(eq(courses.id, courseId), isNull(courses.ownerActorId)))
      .run().changes
    if (changed === 0) {
      const now = tx
        .select({ ownerActorId: courses.ownerActorId })
        .from(courses)
        .where(eq(courses.id, courseId))
        .get()
      return { ok: false, error: 'already_owned', ownerActorId: now?.ownerActorId ?? null } as const
    }
    return { ok: true, courseId } as const
  }, database)
}

/**
 * How many live courses in a workspace record an owner, and how many do not (#3991). Read by an
 * admin so the unowned ones are a number someone can act on rather than a fact nobody sees.
 *
 * The workspace match is `(? IS NULL OR workspace_id IS ?)`, the same rule as
 * `inCurriculumWorkspace`: a null scope matches the install's own rows, never "no filter".
 */
export function courseOwnershipCounts(
  workspaceId: string | null,
  database?: LearningHubDB,
): { owned: number; unowned: number; unownedWithLearners: number } {
  const db = database ?? getDb()
  const row = db.$client
    .prepare(
      `SELECT
         sum(CASE WHEN c.owner_actor_id IS NULL THEN 0 ELSE 1 END) AS owned,
         sum(CASE WHEN c.owner_actor_id IS NULL THEN 1 ELSE 0 END) AS unowned,
         sum(CASE WHEN c.owner_actor_id IS NULL
                   AND EXISTS (SELECT 1 FROM enrollments e WHERE e.course_id = c.id)
                  THEN 1 ELSE 0 END) AS unowned_with_learners
       FROM courses c
       WHERE c.retired_at IS NULL AND (? IS NULL OR c.workspace_id IS ?)`,
    )
    .get(workspaceId, workspaceId) as {
    owned: number | null
    unowned: number | null
    unowned_with_learners: number | null
  }
  return {
    owned: row.owned ?? 0,
    unowned: row.unowned ?? 0,
    unownedWithLearners: row.unowned_with_learners ?? 0,
  }
}
