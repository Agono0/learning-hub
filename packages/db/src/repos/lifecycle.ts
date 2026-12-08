/**
 * Retiring, copying and skipping (spec LMS-176 to LMS-179). The rules live in
 * `@learning-hub/core/courses`; this file reads and writes the retired columns on `courses`,
 * `copied_from_id`, and `track_course_skips`. Retiring never deletes a row.
 */
import { and, asc, eq, isNull } from 'drizzle-orm'
import { withTransaction } from '../transaction'
import {
  actionsForState,
  languageChangeNotice,
  normalizeCourseLanguage,
  cancelPendingNotice,
  checkSlugChange,
  importTarget,
  learnerRetirementView,
  planCopy,
  retire,
  trackCompletion,
  trackIsRetired,
  trackOrder,
  unretire,
  validateRetire,
  type CourseLifecycle,
  type CourseRecords,
  type CopyPlan,
  type CourseState,
  type LearnerRetirementView,
  type SlugHolder,
  type TeacherCourseRow,
  type RetireReason,
  type TrackCourse,
} from '@learning-hub/core/courses'
import { getDb, type LearningHubDB } from '../client'
import { requireContentScope, type ContentScope } from './content-scope'
import { appendAuthoringLog } from './authoring-log'
import { inCurriculumWorkspace } from './curriculum-scope'
import type { Transaction } from '../transaction'
import {
  assignments,
  cards,
  certificates,
  courseAccessNotices,
  courseExamAttempts,
  courses,
  decks,
  enrollments,
  extensions as extensionsTable,
  lessons,
  submissions,
  trackCourseSkips,
  tracks,
  units,
} from '../schema'

export interface LifecycleFailure {
  code: 'not_found' | 'reason_required' | 'already_retired' | 'not_retired' | 'note_too_long'
  detail?: string
}

function lifecycleOfRow(row: typeof courses.$inferSelect): CourseLifecycle {
  return {
    courseId: String(row.id),
    retiredAt: row.retiredAt ?? null,
    retiredReason: row.retiredReason ?? null,
    retiredBy: row.retiredBy ?? null,
  }
}

export function lifecycleOf(courseId: number, db: LearningHubDB = getDb()): CourseLifecycle | null {
  const row = db.select().from(courses).where(eq(courses.id, courseId)).all()[0]
  return row ? lifecycleOfRow(row) : null
}

export function retireCourse(
  courseId: number,
  input: { reason: string; note?: string; by: string; now?: number },
  db: LearningHubDB = getDb(),
): { ok: true; lifecycle: CourseLifecycle } | ({ ok: false } & LifecycleFailure) {
  const row = db.select().from(courses).where(eq(courses.id, courseId)).all()[0]
  if (!row) return { ok: false, code: 'not_found' }
  const current = lifecycleOfRow(row)
  const error = validateRetire({ lifecycle: current, reason: input.reason, note: input.note })
  if (error) return { ok: false, ...error }
  const next = retire(current, {
    reason: input.reason as RetireReason,
    by: input.by,
    now: input.now ?? Date.now(),
  })
  db.update(courses)
    .set({
      retiredAt: next.retiredAt,
      retiredReason: next.retiredReason,
      retiredBy: next.retiredBy,
    })
    .where(eq(courses.id, courseId))
    .run()
  appendAuthoringLog(
    {
      courseId,
      version: row.spec?.version ?? null,
      actorId: input.by,
      action: 'retired',
      targetKind: 'course',
      targetId: String(courseId),
      at: new Date(input.now ?? Date.now()).toISOString(),
    },
    db,
  )
  return { ok: true, lifecycle: next }
}

export function unretireCourse(
  courseId: number,
  db: LearningHubDB = getDb(),
  /** Who brought it back, for the change log (LMS-167). */
  actorId?: string,
): { ok: true; lifecycle: CourseLifecycle } | ({ ok: false } & LifecycleFailure) {
  const row = db.select().from(courses).where(eq(courses.id, courseId)).all()[0]
  if (!row) return { ok: false, code: 'not_found' }
  const current = lifecycleOfRow(row)
  if (current.retiredAt === null) return { ok: false, code: 'not_retired' }
  const next = unretire(current)
  db.update(courses)
    .set({ retiredAt: null, retiredReason: null, retiredBy: null })
    .where(eq(courses.id, courseId))
    .run()
  if (actorId) {
    appendAuthoringLog(
      {
        courseId,
        version: row.spec?.version ?? null,
        actorId,
        action: 'unretired',
        targetKind: 'course',
        targetId: String(courseId),
        at: new Date().toISOString(),
      },
      db,
    )
  }
  return { ok: true, lifecycle: next }
}

/** Discovery lists only live courses; a direct link reads the course whatever its state. */
export function discoverableCourses(
  scope: ContentScope,
  trackId: number | null = null,
  db: LearningHubDB = getDb(),
): { id: number; title: string; slug: string | null }[] {
  const workspaceId = requireContentScope(scope, 'discoverableCourses')
  const rows = db
    .select()
    .from(courses)
    .where(and(isNull(courses.retiredAt), inCurriculumWorkspace(courses.workspaceId, workspaceId)))
    .orderBy(asc(courses.order))
    .all()
  return rows
    .filter((row) => (trackId === null ? true : row.trackId === trackId))
    .map((row) => ({ id: row.id, title: row.title, slug: row.slug }))
}

export interface CopyResult {
  ok: true
  courseId: number
  deckId: number
  plan: CopyPlan
  units: number
  lessons: number
  cards: number
}

/**
 * A copy brings the structure as it stood and never a learner record: units and lessons are cloned,
 * the deck is new, the state is draft, and `copied_from_id` records the source.
 */
export function copyCourse(
  scope: ContentScope | undefined,
  sourceId: number,
  _input: { by: string; now?: number; actorId?: string } = { by: 'teacher' },
  db: LearningHubDB = getDb(),
): CopyResult | ({ ok: false } & LifecycleFailure) {
  const workspaceId = requireContentScope(scope, 'copyCourse')
  const source = db.select().from(courses).where(eq(courses.id, sourceId)).all()[0]
  // A copy is the caller's own: a source in another workspace answers not_found rather than being
  // cloned into this one, which would move its text across a boundary the caller cannot see over.
  if (!source || (source.workspaceId ?? null) !== workspaceId) {
    return { ok: false, code: 'not_found' }
  }
  // #8266: the copy's slug is picked against the slugs of the workspace it lands in. Against every
  // slug in the install, a copy in one workspace was pushed to `drawing-2` because another workspace
  // held `drawing`, which the ruling says is not a collision at all.
  const existingSlugs = db
    .select({ slug: courses.slug })
    .from(courses)
    .where(inCurriculumWorkspace(courses.workspaceId, workspaceId))
    .all()
    .map((row) => row.slug ?? '')
  const sourceUnits = db.select().from(units).where(eq(units.courseId, sourceId)).all()
  const sourceLessons = sourceUnits.flatMap((unit) =>
    db.select().from(lessons).where(eq(lessons.unitId, unit.id)).all(),
  )
  const plan = planCopy(
    {
      courseId: String(sourceId),
      title: source.title,
      slug: source.slug,
      deckId: source.deckId ?? null,
      retired: source.retiredAt !== null,
      lessonCount: sourceLessons.length,
      cardCount: 0,
      learnerCount: 0,
      submissionCount: 0,
      copyCount: 0,
    },
    existingSlugs,
  )
  // LMS-176: the copy is one unit. A throw between the deck insert and the last lesson used to
  // leave an orphan deck and a half-filled draft course, and the client retry then made a second
  // copy under a new slug.
  return withTransaction((tx) => {
    const deck = tx
      .insert(decks)
      .values({ workspaceId, name: `${source.title} (copy)` })
      .returning({ id: decks.id })
      .all()[0]!
    const created = tx
      .insert(courses)
      .values({
        workspaceId,
        trackId: source.trackId,
        title: plan.title,
        slug: plan.slug,
        description: source.description,
        order: source.order,
        deckId: deck.id,
        copiedFromId: sourceId,
        // The copier owns the copy. `by` is a label from the request; only `actorId`, which a route
        // takes from the verified principal, may name an owner.
        ownerActorId: _input.actorId ?? null,
        // A copy is the same text, so it starts in the source's language; a translation changes
        // that one field afterwards (LMS-187).
        language: source.language,
      })
      .returning({ id: courses.id })
      .all()[0]!
    let cardCount = 0
    if (source.deckId !== null) {
      const sourceCards = tx.select().from(cards).where(eq(cards.deckId, source.deckId)).all()
      for (const card of sourceCards) {
        tx.insert(cards)
          .values({
            deckId: deck.id,
            type: card.type,
            content: card.content,
            tags: card.tags,
            source: card.source,
            skillId: card.skillId,
            sourceKey: card.sourceKey,
            due: new Date().toISOString(),
            workspaceId,
          })
          .run()
        cardCount += 1
      }
    }
    let lessonCount = 0
    for (const unit of sourceUnits) {
      const newUnit = tx
        .insert(units)
        .values({
          workspaceId,
          courseId: created.id,
          title: unit.title,
          order: unit.order,
          slug: unit.slug,
          description: unit.description,
        })
        .returning({ id: units.id })
        .all()[0]!
      const rows = tx.select().from(lessons).where(eq(lessons.unitId, unit.id)).all()
      for (const lesson of rows) {
        tx.insert(lessons)
          .values({
            workspaceId,
            unitId: newUnit.id,
            title: lesson.title,
            type: lesson.type,
            objective: lesson.objective,
            bloomVerb: lesson.bloomVerb,
            content: lesson.content,
            skillId: lesson.skillId,
            order: lesson.order,
            slug: lesson.slug,
            estMinutes: lesson.estMinutes,
          })
          .run()
        lessonCount += 1
      }
    }
    return {
      ok: true,
      courseId: created.id,
      deckId: deck.id,
      plan,
      units: sourceUnits.length,
      lessons: lessonCount,
      cards: cardCount,
    }
  }, db)
}

/** The track keeps every course in position with a retired marker, plus the learner's own skips. */
export function trackCourses(
  trackId: number,
  userId: string,
  db: LearningHubDB = getDb(),
): (TrackCourse & { marker: 'retired' | null; title: string })[] {
  const rows = db.select().from(courses).where(eq(courses.trackId, trackId)).all()
  const skips = db
    .select()
    .from(trackCourseSkips)
    .where(and(eq(trackCourseSkips.trackId, trackId), eq(trackCourseSkips.userId, userId)))
    .all()
  const ordered = trackOrder(
    rows.map((row) => ({
      courseId: String(row.id),
      position: row.order,
      lifecycle: lifecycleOfRow(row),
      skipped: skips.some((skipRow) => skipRow.courseId === row.id),
    })),
  )
  return ordered.map((course) => ({
    ...course,
    title: rows.find((row) => String(row.id) === course.courseId)?.title ?? '',
  }))
}

export function skipCourse(
  input: { trackId: number; courseId: number; userId: string; now?: number },
  db: LearningHubDB = getDb(),
): { ok: true } | ({ ok: false } & LifecycleFailure) {
  const row = db.select().from(courses).where(eq(courses.id, input.courseId)).all()[0]
  if (!row) return { ok: false, code: 'not_found' }
  if (row.retiredAt === null) return { ok: false, code: 'not_retired' }
  const existing = db
    .select()
    .from(trackCourseSkips)
    .where(
      and(
        eq(trackCourseSkips.trackId, input.trackId),
        eq(trackCourseSkips.courseId, input.courseId),
        eq(trackCourseSkips.userId, input.userId),
      ),
    )
    .all()[0]
  if (!existing) {
    db.insert(trackCourseSkips)
      .values({
        trackId: input.trackId,
        courseId: input.courseId,
        userId: input.userId,
        skippedAt: input.now ?? Date.now(),
      })
      .run()
  }
  return { ok: true }
}

export function trackSummary(
  trackId: number,
  userId: string,
  completed: string[],
  db: LearningHubDB = getDb(),
): { complete: boolean; line: string; retired: boolean; courses: number } {
  const list = trackCourses(trackId, userId, db)
  return {
    ...trackCompletion(list, completed),
    retired: trackIsRetired(list),
    courses: list.length,
  }
}

/** A track is retired when every course in it is, so discovery does not offer a dead track. */
export function trackRetired(trackId: number, db: LearningHubDB = getDb()): boolean {
  const rows = db.select().from(courses).where(eq(courses.trackId, trackId)).all()
  return trackIsRetired(
    rows.map((row) => ({
      courseId: String(row.id),
      position: row.order,
      lifecycle: lifecycleOfRow(row),
    })),
  )
}

export function trackExists(trackId: number, db: LearningHubDB = getDb()): boolean {
  return db.select().from(tracks).where(eq(tracks.id, trackId)).all().length > 0
}

/** The workspace a track belongs to, or null for the install's own (#7089). */
export function trackWorkspaceId(trackId: number, db: LearningHubDB = getDb()): string | null {
  const row = db
    .select({ workspaceId: tracks.workspaceId })
    .from(tracks)
    .where(eq(tracks.id, trackId))
    .all()[0]
  return row?.workspaceId ?? null
}

/**
 * Every course in one scope that holds a slug, live or retired, so a collision can name the holder.
 *
 * #8266: a slug is a name inside a tenant, not a global address. A workspace's slugs are unique among
 * that workspace's courses and the install's own among the install-level courses, so the scope is
 * what makes the question a unique one - and the scope is the COURSE's own workspace, because the
 * rule belongs to the row being renamed, not to the caller asking. It used to filter on nothing,
 * which refused a course a slug another workspace held and named that other workspace's course title
 * back to the caller.
 */
export function slugHolders(scope: ContentScope, db: LearningHubDB = getDb()): SlugHolder[] {
  const workspaceId = requireContentScope(scope, 'slugHolders')
  return db
    .select()
    .from(courses)
    .where(inCurriculumWorkspace(courses.workspaceId, workspaceId))
    .all()
    .map((row) => ({
      courseId: String(row.id),
      slug: row.slug ?? '',
      title: row.title,
      retired: row.retiredAt !== null,
    }))
}

/**
 * A slug change is refused when the value is held by another course in the same scope, and the
 * refusal names it. A retired course keeps its slug, so a link that worked yesterday keeps pointing
 * at the same course.
 *
 * #8266: the scope is the course's own workspace, taken from the row rather than from the caller.
 */
export function changeSlug(
  courseId: number,
  wanted: string,
  db: LearningHubDB = getDb(),
):
  | { ok: true; slug: string }
  | { ok: false; code: 'slug_taken' | 'not_found'; holderCourseId?: string; holderTitle?: string } {
  const row = db.select().from(courses).where(eq(courses.id, courseId)).all()[0]
  if (!row) return { ok: false, code: 'not_found' }
  const result = checkSlugChange(
    slugHolders({ workspaceId: row.workspaceId ?? null }, db),
    wanted,
    String(courseId),
  )
  if (!result.ok) return result
  db.update(courses).set({ slug: result.slug }).where(eq(courses.id, courseId)).run()
  return { ok: true, slug: result.slug }
}

/**
 * An import by slug updates the course that holds it, retired or not, rather than duplicating it.
 *
 * #8266: resolved inside the caller's scope. Before this it answered with a course in another
 * workspace, which was not a leak on top of a right answer - it was the wrong answer, and the id it
 * named was a course the caller cannot read.
 */
export function importTargetFor(
  slug: string,
  scope: ContentScope,
  db: LearningHubDB = getDb(),
): { action: 'update'; courseId: number } | { action: 'create' } {
  const target = importTarget(slugHolders(scope, db), slug)
  return target.action === 'update'
    ? { action: 'update', courseId: Number(target.courseId) }
    : { action: 'create' }
}

export function stateOf(row: typeof courses.$inferSelect): CourseState {
  if (row.retiredAt !== null) return 'retired'
  return row.publishedAt === null ? 'draft' : 'active'
}

function parseDate(value: string | null | undefined): number {
  const parsed = value ? Date.parse(value) : Number.NaN
  return Number.isFinite(parsed) ? parsed : 0
}

/**
 * A teacher's list with honest counts (LMS-182): grouped by state, learners per course, copies of
 * each course, who retired it, and when it last changed.
 */
export function teacherCourseList(
  scope: ContentScope,
  db: LearningHubDB = getDb(),
): (TeacherCourseRow & { actions: string[] })[] {
  const workspaceId = requireContentScope(scope, 'teacherCourseList')
  const rows = db
    .select()
    .from(courses)
    .where(inCurriculumWorkspace(courses.workspaceId, workspaceId))
    .all()
  // Enrollments carry no workspace of their own: they are the course's, so the courses in scope say
  // which of them belong in this list.
  const inScope = new Set(rows.map((row) => row.id))
  const learners = db
    .select()
    .from(enrollments)
    .all()
    .filter((row) => inScope.has(row.courseId))
  return rows.map((row) => {
    const state = stateOf(row)
    return {
      courseId: String(row.id),
      title: row.title,
      state,
      learnerCount: learners.filter(
        (learner) => learner.courseId === row.id && learner.state === 'active',
      ).length,
      copies: rows.filter((other) => other.copiedFromId === row.id).length,
      retiredAt: row.retiredAt ?? null,
      retiredBy: row.retiredBy ?? null,
      lastChangeAt: Math.max(parseDate(row.updatedAt), parseDate(row.createdAt)),
      actions: actionsForState(state),
    }
  })
}

/** What one learner keeps when the course is retired, from the stored facts rather than a guess. */
export function learnerRetirement(
  courseId: number,
  userId: string,
  db: LearningHubDB = getDb(),
): LearnerRetirementView | null {
  const course = db.select().from(courses).where(eq(courses.id, courseId)).all()[0]
  if (!course) return null
  const extension = db
    .select()
    .from(extensionsTable)
    .where(eq(extensionsTable.userId, userId))
    .all()
    .filter((row) => row.withdrawnAt === null && row.assignmentId !== null)
    .sort((a, b) => b.newDueAt - a.newDueAt)[0]
  const certificate = db
    .select()
    .from(certificates)
    .where(
      and(
        eq(certificates.courseId, courseId),
        eq(certificates.userId, userId),
        inCurriculumWorkspace(certificates.workspaceId, course.workspaceId ?? null),
      ),
    )
    .all()[0]
  return learnerRetirementView({
    retiredAt: course.retiredAt ?? null,
    extensionDueAt: extension?.newDueAt ?? null,
    finished: certificate !== undefined,
    hasCertificate: certificate !== undefined,
  })
}

/** A pending notice for a retired course is cancelled and the cancellation is logged with its reason. */
export function cancelNoticesFor(
  courseId: number,
  now: number = Date.now(),
  db: LearningHubDB = getDb(),
): { cancelled: number; reason: string } {
  const course = db.select().from(courses).where(eq(courses.id, courseId)).all()[0]
  if (!course) return { cancelled: 0, reason: '' }
  const decision = cancelPendingNotice(course.retiredAt ?? null)
  if (!decision.cancel) return { cancelled: 0, reason: '' }
  const learners = db
    .select()
    .from(enrollments)
    .where(eq(enrollments.courseId, courseId))
    .all()
    .filter((row) => row.state === 'active')
  for (const learner of learners) {
    db.insert(courseAccessNotices)
      .values({
        courseId,
        userId: learner.userId,
        kind: 'cancelled',
        reason: decision.reason,
        createdAt: now,
      })
      .run()
  }
  return { cancelled: learners.length, reason: decision.reason }
}

export function noticesFor(
  courseId: number,
  userId: string,
  db: LearningHubDB = getDb(),
): { kind: string; reason: string; createdAt: number }[] {
  return db
    .select()
    .from(courseAccessNotices)
    .where(and(eq(courseAccessNotices.courseId, courseId), eq(courseAccessNotices.userId, userId)))
    .all()
    .map((row) => ({ kind: row.kind, reason: row.reason, createdAt: row.createdAt }))
}

/** What is attached to a course, counted so a delete can refuse by name or say what goes (LMS-183). */
export function courseRecords(
  courseId: number,
  db: LearningHubDB | Transaction = getDb(),
): CourseRecords {
  const count = (rows: unknown[]) => rows.length
  const course = db.select().from(courses).where(eq(courses.id, courseId)).get()
  return {
    units: db.select({ id: units.id }).from(units).where(eq(units.courseId, courseId)).all().length,
    lessons: db
      .select({ id: lessons.id })
      .from(lessons)
      .innerJoin(units, eq(units.id, lessons.unitId))
      .where(eq(units.courseId, courseId))
      .all().length,
    cards:
      course?.deckId == null
        ? 0
        : db.select({ id: cards.id }).from(cards).where(eq(cards.deckId, course.deckId)).all()
            .length,
    // One row per learner per course: the certificates issued for this course, not the courses.
    certificates: count(
      db
        .select()
        .from(certificates)
        .where(
          and(
            eq(certificates.courseId, courseId),
            inCurriculumWorkspace(certificates.workspaceId, course?.workspaceId ?? null),
          ),
        )
        .all(),
    ),
    submissions: count(
      db
        .select({ id: submissions.id })
        .from(submissions)
        .innerJoin(assignments, eq(assignments.id, submissions.assignmentId))
        .where(eq(assignments.courseId, courseId))
        .all(),
    ),
    examAttempts: count(
      db
        .select()
        .from(courseExamAttempts)
        .where(
          and(
            eq(courseExamAttempts.courseId, courseId),
            isNull(courseExamAttempts.deletedAt),
            inCurriculumWorkspace(courseExamAttempts.workspaceId, course?.workspaceId ?? null),
          ),
        )
        .all(),
    ),
    learners: count(db.select().from(enrollments).where(eq(enrollments.courseId, courseId)).all()),
  }
}

/** Whether a course is a draft, active or retired, from the row itself (LMS-182). */
export function courseState(
  courseId: number,
  db: LearningHubDB = getDb(),
): CourseState | undefined {
  const row = db.select().from(courses).where(eq(courses.id, courseId)).get()
  return row === undefined ? undefined : stateOf(row)
}

/** The language a course declares, or null when it has never been stated (LMS-184). */
export function courseLanguage(
  courseId: number,
  db: LearningHubDB = getDb(),
): string | null | undefined {
  const row = db
    .select({ language: courses.language })
    .from(courses)
    .where(eq(courses.id, courseId))
    .get()
  return row === undefined ? undefined : (row.language ?? null)
}

export type SetLanguageResult =
  | { ok: true; language: string; notice: string | null; changed: boolean }
  | { ok: false; code: 'course_not_found' | 'invalid_language'; field?: 'language' }

/**
 * Sets the language tag on a course. A course people are already enrolled in is treated as
 * published, so changing its language carries the usual change notice (LMS-184 rule 5).
 */
export function setCourseLanguage(
  courseId: number,
  language: unknown,
  db: LearningHubDB = getDb(),
): SetLanguageResult {
  const tag = normalizeCourseLanguage(language)
  if (tag === null) return { ok: false, code: 'invalid_language', field: 'language' }
  const row = db
    .select({ language: courses.language })
    .from(courses)
    .where(eq(courses.id, courseId))
    .get()
  if (row === undefined) return { ok: false, code: 'course_not_found' }
  const learners = db
    .select({ id: enrollments.id })
    .from(enrollments)
    .where(eq(enrollments.courseId, courseId))
    .all().length
  const notice = languageChangeNotice(learners > 0, row.language, tag)
  db.update(courses).set({ language: tag }).where(eq(courses.id, courseId)).run()
  return { ok: true, language: tag, notice, changed: normalizeCourseLanguage(row.language) !== tag }
}

/** Every course in a track with its language, for the track's own line (LMS-184 rule 7). */
export function trackLanguages(trackId: number, db: LearningHubDB = getDb()): string[] {
  return db
    .select({ language: courses.language })
    .from(courses)
    .where(eq(courses.trackId, trackId))
    .all()
    .map((row) => row.language ?? '')
}
