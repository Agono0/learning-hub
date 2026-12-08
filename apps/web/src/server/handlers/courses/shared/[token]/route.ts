/**
 * GET /api/courses/shared/:token — a shared course link (spec 20 LMS-147).
 *
 * Readable without an account when the link is open, which is the point of a shareable link. A withdrawn
 * token is 404: the learners who already enrolled keep their enrolment and progress, but the link itself
 * opens nothing. An invite-only link that the visitor has no accepted invite for answers 403 with
 * `invite_required` rather than pretending the course does not exist.
 *
 * The preview is the same builder the public preview page uses, so a shared link cannot show something
 * the catalogue preview would not.
 */
import { eq } from 'drizzle-orm'
import { getDb } from '@learning-hub/db/client'
import { readShareLink } from '@learning-hub/db/repos/course-share-links'
import { courses } from '@learning-hub/db/schema/04-curriculum'
import { buildCoursePreview } from '@learning-hub/core/course-path'
import { withRoute } from '@/lib/api'

export const access = { public: true, scope: 'possession' } as const

export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ token: string }> }) => {
  const { token } = await ctx.params
  const url = new URL(req.url)
  // A visitor with no account is the normal case for a shared link, so this is a query flag and not a
  // principal read: the route has no way to learn who is asking beyond what they send.
  const hasAccount = url.searchParams.get('account') === '1'
  const inviteAccepted = url.searchParams.get('invite') === '1'

  const read = readShareLink(token, { hasAccount, inviteAccepted })
  if (!read.ok) {
    const status = read.error.code === 'invite_required' ? 403 : 404
    return Response.json({ error: read.error.code }, { status })
  }

  const db = getDb()
  const row = db.select().from(courses).where(eq(courses.id, read.link.courseId)).get()
  if (!row) return Response.json({ error: 'not_found' }, { status: 404 })

  const spec = row.spec as { modules?: { title: string; lessons?: { title: string }[] }[] } | null
  const preview = buildCoursePreview({
    slug: row.slug ?? String(row.id),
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
    completionRule: null,
    certificateIssued: false,
    certificateRule: null,
  })
  if (!preview.ok) {
    return Response.json(
      { error: preview.error.code, detail: preview.error.detail },
      { status: 422 },
    )
  }
  return Response.json({
    access: read.access,
    visibility: read.link.visibility,
    preview: preview.preview,
  })
})
