/**
 * /api/curriculum/prompt — the copy-paste prompts that make any AI write a
 * course in LHCF.
 *
 * GET  ?topic=…&currentLevel=…&goal=…&hoursPerWeek=…&weeks=…&language=…&style=…&projects=0|1&format=json|yaml|markdown
 *      → { prompt } for a NEW course.
 * POST { courseId, request } → { prompt } to IMPROVE an existing course
 *      (embeds its export; the AI is told to keep every slug stable).
 */
import { z } from 'zod'
import { buildCurriculumPrompt, buildImproveCurriculumPrompt } from '@learning-hub/core/curriculum'
import { courseWorkspaceId, exportCurriculum } from '@learning-hub/db/repos/curriculum'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { classroomStaff } from '@/server/classroom'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

const requestSchema = z.object({
  topic: z.string().trim().min(2, 'Tell us what you want to learn.').max(300),
  currentLevel: z.string().trim().max(300).optional(),
  goal: z.string().trim().max(500).optional(),
  hoursPerWeek: z.coerce.number().min(0.5).max(80).optional(),
  weeks: z.coerce.number().int().min(1).max(104).optional(),
  language: z.string().trim().max(60).optional(),
  style: z.string().trim().max(300).optional(),
  projects: z.enum(['0', '1']).optional(),
  format: z.enum(['json', 'yaml', 'markdown']).optional(),
})

export const GET = withRoute(async (req: Request) => {
  // This one reads no rows at all: the prompt is built from the query parameters through a template
  // builder in core that touches no database and writes nothing, so there is nothing to scope. The
  // door is opened for a member because a member authoring a course needs the tool, and the comment
  // says so rather than leaving the next reader to wonder which rows it reads.
  requirePrincipal(req, { capability: 'content.read', allowMember: true })
  const query = Object.fromEntries(
    [...new URL(req.url).searchParams.entries()].filter(([, v]) => v.trim() !== ''),
  )
  const parsed = requestSchema.safeParse(query)
  if (!parsed.success) {
    return Response.json(
      { error: 'Invalid request', detail: parsed.error.issues.map((i) => i.message) },
      { status: 400 },
    )
  }
  const { projects, ...rest } = parsed.data
  return Response.json({ prompt: buildCurriculumPrompt({ ...rest, projects: projects !== '0' }) })
})

const improveSchema = z.object({
  courseId: z.number().int().positive(),
  request: z.string().trim().min(3, 'Describe what to change.').max(2000),
})

export const POST = withRoute(async (req: Request) => {
  // Identity first, so an anonymous caller gets a refusal rather than a 400 about the shape of
  // the body; the member door is open here and the course decides on the next line.
  requirePrincipal(req, { capability: 'content.read', allowMember: true })
  const body = await readJson(req, improveSchema)
  // Who may improve a course is that course's teaching roster, through `classroomStaff`:
  // the same predicate every course-scoped staff route already uses, so there is one answer to
  // "who teaches this course" rather than a second one written here. The route asked
  // `content.read` with no member door before this, so a member session was refused as an
  // owner-only route before the capability was read (#5163). `post` is the authoring power: a
  // co-teacher holds it and an assistant does not.
  await classroomStaff(req, body.courseId, 'post')
  const course = exportCurriculum(
    { workspaceId: courseWorkspaceId(body.courseId) },
    body.courseId,
  )
  if (!course) return Response.json({ error: 'course not found' }, { status: 404 })
  return Response.json({
    prompt: buildImproveCurriculumPrompt(JSON.stringify(course, null, 2), body.request),
  })
})
