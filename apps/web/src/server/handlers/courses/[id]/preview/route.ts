/**
 * GET /api/courses/:id/preview — the course preview before enrolling (spec 20 LMS-141).
 *
 * Readable by a signed-in owner only (`requirePrincipal` below), and it stores nothing about the visit:
 * there is no write anywhere in this file. The rules live in `@learning-hub/core/course-path`; this handler maps
 * the course's own records into them.
 *
 * Lesson bodies are not shown, and that is deliberate rather than an omission: no course records which
 * lesson is a public preview, so every lesson is listed as a title. When courses can mark one, the rule
 * module already carries the flag and this mapping passes it through.
 *
 * A course whose spec fails validation is not previewed: the owner sees the validation error instead.
 */
import { and, eq } from 'drizzle-orm'
import { getDb } from '@learning-hub/db/client'
import { courses } from '@learning-hub/db/schema/04-curriculum'
import { inCurriculumWorkspace } from '@learning-hub/db/repos/curriculum-scope'
import { buildCoursePreview, type PreviewInput } from '@learning-hub/core/course-path'
import { withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'content.read' } as const

/** Restates the certificate rule the course carries, in a sentence rather than three booleans. */
function completionRuleOf(spec: {
  certificate?: {
    minLessonCompletion?: number
    requireFinalExam?: boolean
    requireProjects?: boolean
  }
  finalExam?: unknown
}): string | null {
  const rules = spec.certificate
  if (!rules) return null
  const parts: string[] = []
  const share = rules.minLessonCompletion ?? 1
  parts.push(
    share >= 1 ? 'Finish every lesson' : `Finish ${Math.round(share * 100)}% of the lessons`,
  )
  if (rules.requireFinalExam !== false && spec.finalExam) parts.push('pass the final exam')
  if (rules.requireProjects !== false) parts.push('complete every project stage')
  return `${parts.join(', ')}.`
}

export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  const principal = await requirePrincipal(req, { capability: 'content.read' })
  const { id } = await ctx.params
  const db = getDb()
  const row = db
    .select()
    .from(courses)
    // #8266: a slug is unique inside its workspace, so the address is resolved there. Resolved by
    // slug alone, this answered whichever row came first - so a caller could be told not_found for a
    // course in their own workspace because another workspace held the same slug.
    .where(
      and(
        eq(courses.slug, id),
        inCurriculumWorkspace(courses.workspaceId, writeScope(principal).workspaceId),
      ),
    )
    .get()
  if (!row) return Response.json({ error: 'not_found' }, { status: 404 })
  // The slug comes from the address, so the capability says nothing about this row (#6433): a
  // course in another workspace answers the same 404 as a missing one. `null` is the install's own
  // content, which is what a caller with no workspace of their own may preview.
  if (row.workspaceId !== writeScope(principal).workspaceId)
    return Response.json({ error: 'not_found' }, { status: 404 })

  const spec = row.spec as {
    modules?: { title: string; lessons?: { title: string }[] }[]
    certificate?: {
      minLessonCompletion?: number
      requireFinalExam?: boolean
      requireProjects?: boolean
    }
    finalExam?: unknown
  } | null

  const input: PreviewInput = {
    slug: id,
    title: row.title,
    subtitle: row.subtitle,
    description: row.description,
    level: row.level,
    language: row.language,
    estHours: row.estHours,
    updatedAt: row.updatedAt ?? row.createdAt,
    units: (spec?.modules ?? []).map((module) => ({
      title: module.title,
      lessons: (module.lessons ?? []).map((lesson) => ({ title: lesson.title, isPreview: false })),
    })),
    completionRule: spec ? completionRuleOf(spec) : null,
    certificateIssued: Boolean(spec?.finalExam),
    certificateRule: spec?.finalExam ? 'Issued when the completion rule is met.' : null,
  }

  const result = buildCoursePreview(input)
  if (!result.ok) {
    return Response.json({ error: result.error.code, detail: result.error.detail }, { status: 422 })
  }
  return Response.json({ preview: result.preview })
})
