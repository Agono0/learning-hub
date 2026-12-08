/**
 * /api/curriculum — GET the full tree (tracks → courses → units → lessons);
 * POST generate an AI course ({ topic|pdfId, depth }) OR create one manually
 * ({ manual: GeneratedCourse } — the non-AI path, same persistence); PATCH
 * mark a lesson complete (awards lesson XP).
 */
import { safeMessage } from '../errors'
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { db } from '@learning-hub/db/client'
import { completeLesson, reopenLesson } from '@learning-hub/db/repos/learning'
import { listCurriculumTree } from '@learning-hub/db/repos/curriculum'
import { inCurriculumWorkspace } from '@learning-hub/db/repos/curriculum-scope'
import { getSource } from '@learning-hub/db/repos/reading'
import { awardXp } from '@learning-hub/db/repos/xp'
import { lessons } from '@learning-hub/db/schema/04-curriculum'
import {
  generateCoursePrompt,
  generatedCourseSchema,
  parseGeneratedCourse,
} from '@learning-hub/core/curriculum/pedagogy'
import { XP_REWARDS } from '@learning-hub/core/xp'
import { normalizeCourseLanguage } from '@learning-hub/core/courses/language'
import { requireAI, AIUnavailableError, type AIClient } from '@/lib/ai'
import { ApiError, aiErrorResponse, readJson, withRoute } from '@/lib/api'
import { insertGeneratedCourse } from '@/lib/curriculum-server'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'
import { sourcesWorkspace } from '../reading/_workspace'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.create', 'content.edit', 'content.read'],
} as const

const generateSchema = z.object({
  topic: z.string().trim().max(500).optional(),
  pdfId: z.number().int().positive().optional(),
  depth: z.string().max(100).optional(),
  /** Manual (non-AI) course structure — validated with the same schema the AI output must satisfy. */
  manual: z.unknown().optional(),
  /**
   * The language the author states for the course, filled by the client from its own interface
   * language. Optional: a course with no stated language reads as "not stated" and the `language`
   * action corrects it later, which is better than writing a guess onto content (#3306).
   */
  language: z.string().trim().max(35).optional(),
})

/**
 * The language tag the request states, or null. A tag that is not a well formed one is refused
 * rather than stored: the column is read back by `contentDirection` and shown as the course's
 * language, so a junk value is worse than none.
 */
function statedLanguage(value: string | undefined): string | null {
  if (value === undefined) return null
  const tag = normalizeCourseLanguage(value)
  if (tag === null)
    throw new ApiError(400, 'That is not a language tag', undefined, 'invalid_language')
  return tag
}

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
  const principal = requirePrincipal(req, { capability: 'content.read' })
  // The caller's workspace, not the install's tree (#7074). The four reads still run together and are
  // still bucketed by parent once each; what changed is that every one of them names a workspace, so a
  // caller from another workspace gets nothing back at any level.
  const { trackRows, courseRows, unitRows, lessonRows } = listCurriculumTree(writeScope(principal))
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
  const language = statedLanguage(body.language)
  if (body.manual !== undefined) {
    const parsed = parseGeneratedCourse(body.manual)
    const ids = await insertGeneratedCourse(
      writeScope(principal),
      parsed,
      principal.actorId,
      language,
    )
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
    // The workspace is the caller's own, resolved the way the rest of the reading family resolves
    // it. `workspaceId` used to be referenced here without ever being declared, so this path threw
    // a ReferenceError and answered 500 instead of the source or a 404 (#5220, #5056).
    const src = getSource(body.pdfId, { workspaceId: sourcesWorkspace(principal) })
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
  const ids = await insertGeneratedCourse(
    writeScope(principal),
    parsed,
    principal.actorId,
    language,
  )
  return Response.json({ ok: true, ...ids, course: parsed })
})

export const PATCH = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.edit' })
  const { actorId } = principal
  const body = await readJson(req, patchLessonSchema)
  // A lesson is reached by id only inside the caller's workspace (#7074): another workspace's lesson
  // is a 404 here rather than a tick on somebody else's progress.
  const [lesson] = await db
    .select()
    .from(lessons)
    .where(
      and(
        eq(lessons.id, body.lessonId),
        inCurriculumWorkspace(lessons.workspaceId, writeScope(principal).workspaceId),
      ),
    )
    .limit(1)
  if (!lesson) return Response.json({ error: 'lesson not found' }, { status: 404 })
  // The checkbox on this page used to write only `lessons.completedAt`, the mirror the aggregate
  // counters read, and never the learner's own `lesson_progress` row. The page that ticked it then
  // disagreed with the page that studies the lesson, and a second tick earned nothing because
  // `firstTime` read the mirror the first tick had set. Completion goes through the same two
  // writers the lesson route uses, so the learner row is written and the mirror follows it.
  if (body.complete === false) {
    reopenLesson(writeScope(principal), lesson.id, actorId)
    return Response.json({ ok: true, completed: false })
  }
  const firstTime = completeLesson(writeScope(principal), lesson.id, actorId)
  if (firstTime) {
    // Rule 7: XP via the canonical awardXp path (repos/xp.ts), keyed per lesson *and* per seat so a
    // reopen and a second completion are still one award for that learner. Without the seat in the
    // key, the first learner's award made every later one a no-op: the partial unique index on
    // `dedupeKey` swallowed it, and the second person finished the lesson for nothing.
    awardXp(db, {
      source: 'lesson',
      meta: { lessonId: lesson.id, title: lesson.title },
    // Rows written before this key carried a seat are keyed `lesson:<id>`, and that key does not
    // name a learner, so they cannot be attributed by reading them. They will not collide with the
    // key below, which means a learner who finished this lesson before this change can be awarded
    // once more. That one-time double award is accepted rather than backfilled: a backfill would have
    // to invent an owner, and a wrong owner here pays the wrong person.
      dedupeKey: `lesson:${lesson.id}:${actorId}`,
    })
  }
  return Response.json({ ok: true, completed: true, xpEarned: firstTime ? XP_REWARDS.lesson : 0 })
})
