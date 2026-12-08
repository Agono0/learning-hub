/**
 * PATCH /api/curriculum/courses/:id/slug — a course's stable address (spec 20 LMS-164).
 *
 * The rule lives in `@learning-hub/core/authoring/slug`: a published course's slug is read-only, a
 * course with learners is refused even when it is not published, a duplicate is refused with the course
 * that holds it, and the reserved paths are named. This handler reads the row, asks the rule, and
 * writes only what the rule allowed.
 *
 * The old slug returns not-found afterwards: there is no redirect in this release, which is the rule
 * rather than an omission.
 */
import { and, eq, ne } from 'drizzle-orm'
import { getDb } from '@learning-hub/db/client'
import { courses } from '@learning-hub/db/schema/04-curriculum'
import { enrollments } from '@learning-hub/db/schema/48-community-library-items-lane-l9-migration-15'
import { inCurriculumWorkspace } from '@learning-hub/db/repos/curriculum-scope'
import { canChangeSlug } from '@learning-hub/core/authoring/slug'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { COURSE_STAFF_CAPABILITY, courseActor } from '@/server/curriculum-identity'
import { isCourseStaff } from '@/server/classroom'
import { requireCourseStanding } from '@/server/course-scope'
import { sourcesWorkspace } from '@/server/handlers/reading/_workspace'
import { z } from 'zod'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const bodySchema = z.object({ slug: z.string().min(1) })

export const PATCH = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  // #7798: identity first, then the course. The capability used to be the gate, which let any
  // holder rename the slug of a course they do not teach and locked out a rostered teacher who
  // does not hold it.
  const principal = requirePrincipal(req, { allowMember: true })
  const { id } = await ctx.params
  const courseId = Number(id)
  if (!Number.isInteger(courseId) || courseId <= 0)
    throw new ApiError(400, 'Course id must be a number')

  const { slug } = await readJson(req, bodySchema)
  const db = getDb()
  const row = db.select().from(courses).where(eq(courses.id, courseId)).get()
  if (!row) return Response.json({ error: 'not_found' }, { status: 404 })
  // The course id comes from the path, and `courses.staff` says what the caller may do rather than
  // whose course this is (#6433): the slug is the address learners hold links to, so the row's
  // workspace has to be the caller's before it is written. Install content carries a null workspace
  // and belongs to every workspace on the install.
  const workspaceId = sourcesWorkspace(principal)
  if (row.workspaceId !== null && row.workspaceId !== workspaceId)
    throw new ApiError(
      403,
      'That course is not in this workspace',
      undefined,
      'course_not_in_workspace',
    )

  // #7798: the check above says the course is in the caller's workspace, which is not the same
  // question as whether the caller teaches it. The slug is the address learners hold links to, so
  // the course decides before anything is written.
  const actor = await courseActor(req, 'content.read')
  // A key is not a person on the roster: #7580 asks this route the course question, and a key
  // minted by a rostered teacher would inherit that role from its owner. `classroomStaff` has held a
  // key to this capability since it was written (server/classroom.ts); these routes ask it here too.
  requireKeyHolds(actor.principal, COURSE_STAFF_CAPABILITY)
  requireCourseStanding(actor, courseId)
  if (!isCourseStaff(actor, courseId)) {
    throw new ApiError(403, 'Only course staff can do that', undefined, 'staff_only')
  }

  // A learner holds a link to the slug, so any enrolment at all is enough to refuse the change.
  const learners = db
    .select({ id: enrollments.id })
    .from(enrollments)
    .where(eq(enrollments.courseId, courseId))
    .all().length
  const taken = db
    .select({ slug: courses.slug, courseId: courses.id })
    .from(courses)
    // #8266: a slug is unique inside the course's own workspace, so the duplicate check is taken over
    // the rows that could actually collide with it. Install-wide, a course was refused a slug another
    // workspace held, and the refusal named that other workspace's course back to the caller.
    .where(
      and(
        ne(courses.id, courseId),
        inCurriculumWorkspace(courses.workspaceId, row.workspaceId ?? null),
      ),
    )
    .all()
    .filter((entry): entry is { slug: string; courseId: number } => entry.slug !== null)

  const result = canChangeSlug({
    nextSlug: slug,
    course: {
      id: courseId,
      slug: row.slug ?? '',
      // A course is published once it has a slug: that is what the import writes when it publishes.
      published: row.slug !== null,
      learners,
    },
    taken,
  })
  if (!result.ok) {
    return Response.json({ error: result.error.code, detail: result.error }, { status: 409 })
  }
  if (!result.changed) return Response.json({ slug: result.slug, changed: false })

  db.update(courses)
    .set({ slug: result.slug, updatedAt: new Date().toISOString() })
    .where(eq(courses.id, courseId))
    .run()
  return Response.json({ slug: result.slug, changed: true })
})
