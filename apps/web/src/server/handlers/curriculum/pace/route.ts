/**
 * GET /api/curriculum/pace?courseId=&today=YYYY-MM-DD&capacity=&rest=
 *
 * Syllabus coverage pace for one course against its nearest exam (spec 19, PLN-120/121). It only reads:
 * the lessons of the course, the course's exam dates, and the pure `coveragePace` rules in core.
 * `today` is the caller's own calendar day, so the countdown and the study-day count use the learner's day
 * and not the server's UTC day. `capacity` is minutes the learner can study per study day (default 60);
 * `rest` is a bit set of weekdays off (bit 0 = Sunday, default none). Nothing is stored.
 */
import { eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@learning-hub/db/client'
import { examDates, lessons, units } from '@learning-hub/db/schema/04-curriculum'
import {
  coveragePace,
  countdownLabel,
  nearestExamForCourse,
  paceLine,
} from '@learning-hub/core/coverage-pace/index'
import { withRoute } from '@/lib/api'
import { courseActor } from '@/server/curriculum-identity'
import { courseRoleOf } from '@/server/classroom'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const querySchema = z.object({
  courseId: z.coerce.number().int().positive(),
  today: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'today must be YYYY-MM-DD'),
  capacity: z.coerce.number().int().min(0).max(1440).default(60),
  rest: z.coerce.number().int().min(0).max(127).default(0),
})

export const GET = withRoute(async (req: Request) => {
  // `courseActor` is the member door (#5163); the capability it asks for is not course-scoped, so
  // the course named in the query decides the rest below.
  const actor = await courseActor(req, 'content.read')
  const url = new URL(req.url)
  const parsed = querySchema.safeParse(Object.fromEntries(url.searchParams))
  if (!parsed.success) {
    return Response.json(
      { error: parsed.error.issues[0]?.message ?? 'invalid query' },
      { status: 400 },
    )
  }
  const { courseId, today, capacity, rest } = parsed.data
  // A pace is computed over one course's lessons, and `content.read` says nothing about which
  // course: the course decides whether the caller is on it.
  courseRoleOf(actor, courseId)

  const exams = await db.select().from(examDates).where(eq(examDates.courseId, courseId))
  const exam = nearestExamForCourse(
    exams.map((e) => ({ id: e.id, courseId: e.courseId, date: e.date.slice(0, 10) })),
    courseId,
    today,
  )
  // No live exam for this course: say so plainly, the card then offers nothing to compute.
  if (!exam) return Response.json({ courseId, exam: null })

  const rows = await db
    .select({ estMinutes: lessons.estMinutes, completedAt: lessons.completedAt })
    .from(lessons)
    .innerJoin(units, eq(lessons.unitId, units.id))
    .where(eq(units.courseId, courseId))

  const pace = coveragePace({
    lessons: rows,
    today,
    examDay: exam.date,
    restWeekdays: rest,
    capacityPerDay: capacity,
  })
  return Response.json({
    courseId,
    exam: { id: exam.id, date: exam.date, countdown: countdownLabel(exam.date, today) },
    lessonCount: rows.length,
    pace,
    line: paceLine(pace),
  })
})
