/**
 * /api/curriculum — GET the full tree (tracks → courses → units → lessons);
 * POST generate an AI course ({ topic|pdfId, depth }) OR create one manually
 * ({ manual: GeneratedCourse } — the non-AI path, same persistence); PATCH
 * mark a lesson complete (awards lesson XP).
 */
import { safeMessage } from '../errors'
import { desc, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@learning-hub/db/client'
import { completeLesson, reopenLesson } from '@learning-hub/db/repos/learning'
import { getSource } from '@learning-hub/db/repos/reading'
import { awardXp } from '@learning-hub/db/repos/xp'
import { courses, lessons, tracks, units } from '@learning-hub/db/schema/04-curriculum'
import {
  generateCoursePrompt,
  generatedCourseSchema,
  parseGeneratedCourse,
} from '@learning-hub/core/curriculum/pedagogy'
import { XP_REWARDS } from '@learning-hub/core/xp'
import { requireAI, AIUnavailableError, type AIClient } from '@/lib/ai'
import { aiErrorResponse, readJson, withRoute } from '@/lib/api'
import { insertGeneratedCourse } from '@/lib/curriculum-server'
import { requirePrincipal } from '@/lib/auth'
import { sourcesWorkspace } from '../reading/_workspace'

const generateSchema = z.object({
  topic: z.string().trim().max(500).optional(),
  pdfId: z.number().int().positive().optional(),
  depth: z.string().max(100).optional(),
  /** Manual (non-AI) course structure — validated with the same schema the AI output must satisfy. */
  manual: z.unknown().optional(),
})

const patchLessonSchema = z.object({
  lessonId: z.number().int().positive('lessonId required'),
  complete: z.boolean().optional(),
})

/** Rows bucketed by one key, built once per read. */
function groupBy<T, K>(rows: readonly T[], key: (row: T) => K | null | undefined): Map<K, T[]> {
  const out = new Map<K, T[]>()
  for (const row of rows) {
    const k = key(row)
    if (k === null || k === undefined) continue
    const bucket = out.get(k)
    if (bucket) bucket.push(row)
    else out.set(k, [row])
  }
  return out
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  // Four independent reads, started together, then bucketed by parent once each. The tree used to
  // re-filter the whole lesson list inside the unit loop and the whole unit list inside the course
  // loop, so one page cost T x C x U x L comparisons over every row in the database.
  const [trackRows, courseRows, unitRows, lessonRows] = await Promise.all([
    db.select().from(tracks).orderBy(desc(tracks.createdAt)),
    db.select().from(courses),
    db.select().from(units).orderBy(units.order),
    db.select().from(lessons).orderBy(lessons.order),
  ])
  const coursesByTrack = groupBy(courseRows, (c) => c.trackId)
  const unitsByCourse = groupBy(unitRows, (u) => u.courseId)
  const lessonsByUnit = groupBy(lessonRows, (l) => l.unitId)
  const tree = trackRows.map((t) => ({
    ...t,
    courses: (coursesByTrack.get(t.id) ?? []).map((c) => ({
      ...c,
      units: (unitsByCourse.get(c.id) ?? []).map((u) => ({
        ...u,
        lessons: lessonsByUnit.get(u.id) ?? [],
      })),
    })),
  }))
  return Response.json({ tracks: tree })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.create' })
  const body = await readJson(req, generateSchema)

  // Manual path: { manual: GeneratedCourse } — no AI involved, same validation
  // and persistence as generated output (Bloom-verb rule included).
  if (body.manual !== undefined) {
    const parsed = parseGeneratedCourse(body.manual)
    const ids = await insertGeneratedCourse(parsed, principal.actorId)
    return Response.json({ ok: true, mode: 'manual', ...ids, course: parsed })
  }

  let ai: AIClient
  try {
    ai = await requireAI()
  } catch (e) {
    if (e instanceof AIUnavailableError) {
      return Response.json(
        {
          ok: false,
          error: safeMessage(e),
          needsSetup: true,
          manualHint:
            'No provider needed: build the course with the manual curriculum builder (same form the generator fills), or use the prompt-transport flow with feature=course-generator.',
        },
        { status: 400 },
      )
    }
    return aiErrorResponse(e)
  }
  let pdfText: string | undefined
  if (body.pdfId) {
    // The source is read in the caller's own workspace, the way the reading routes resolve it. This
    // used to pass a `workspaceId` that no line in the file defined, so the course-from-a-PDF path
    // threw a ReferenceError instead of answering (#5056) - and a typecheck that cannot run here
    // (#4467) is why nothing caught it before main did.
    const workspaceId = sourcesWorkspace(principal)
    const src = getSource(body.pdfId, { workspaceId })
    if (!src) return Response.json({ error: 'source not found' }, { status: 404 })
    pdfText = src.content
  }
  if (!body.topic && !pdfText)
    return Response.json({ error: 'topic or pdfId required' }, { status: 400 })

  const prompt = generateCoursePrompt({ topic: body.topic, pdfText, depth: body.depth })
  let raw: unknown
  try {
    raw = await ai.generateJSON({
      schema: generatedCourseSchema,
      system: prompt.system,
      prompt: prompt.prompt,
    })
  } catch (e) {
    // provider errors leak base URLs / model ids / upstream statuses — keep them server-side
    return aiErrorResponse(e)
  }
  const parsed = parseGeneratedCourse(raw)
  const ids = await insertGeneratedCourse(parsed, principal.actorId)
  return Response.json({ ok: true, ...ids, course: parsed })
})

export const PATCH = withRoute(async (req: Request) => {
  const { actorId } = requirePrincipal(req, { capability: 'content.edit' })
  const body = await readJson(req, patchLessonSchema)
  const [lesson] = await db.select().from(lessons).where(eq(lessons.id, body.lessonId)).limit(1)
  if (!lesson) return Response.json({ error: 'lesson not found' }, { status: 404 })
  // The checkbox on this page used to write only `lessons.completedAt`, the mirror the aggregate
  // counters read, and never the learner's own `lesson_progress` row. The page that ticked it then
  // disagreed with the page that studies the lesson, and a second tick earned nothing because
  // `firstTime` read the mirror the first tick had set. Completion goes through the same two
  // writers the lesson route uses, so the learner row is written and the mirror follows it.
  if (body.complete === false) {
    reopenLesson(lesson.id, actorId)
    return Response.json({ ok: true, completed: false })
  }
  const firstTime = completeLesson(lesson.id, actorId)
  if (firstTime) {
    // Rule 7: XP via the canonical awardXp path (repos/xp.ts), keyed per lesson so a reopen and a
    // second completion are still one award.
    awardXp(db, {
      source: 'lesson',
      meta: { lessonId: lesson.id, title: lesson.title },
      dedupeKey: `lesson:${lesson.id}`,
    })
  }
  return Response.json({ ok: true, completed: true, xpEarned: firstTime ? XP_REWARDS.lesson : 0 })
})
