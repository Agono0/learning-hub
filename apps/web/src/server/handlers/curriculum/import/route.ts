/**
 * POST /api/curriculum/import — import a course from text (pasted AI reply or
 * file contents) in JSON, YAML or Markdown (LHCF).
 *
 * Body: { text, filename?, format?, dryRun? }
 * - dryRun: true  → validate only; returns a preview (stats, outline, whether
 *                   it updates an existing course) — the wizard's review step.
 * - otherwise     → validate + import (idempotent upsert by slug).
 *
 * Validation problems are a normal 200 response with `ok: false` and
 * path-addressed `errors` (they are the learner's to fix, not a server error).
 */
import { and, eq } from 'drizzle-orm'
import { z } from 'zod'
import { LHCF_MAX_SOURCE_CHARS, lhcfStats, parseCurriculum } from '@learning-hub/core/curriculum'
import { importDependencyReport } from '@learning-hub/core/courses'
import { importCurriculum } from '@learning-hub/db/repos/curriculum'
import { inCurriculumWorkspace } from '@learning-hub/db/repos/curriculum-scope'
import { courses } from '@learning-hub/db/schema/04-curriculum'
import { db } from '@/lib/db'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'

export const access = { public: false, scope: 'actor', capability: 'content.create' } as const

/** At most 4 UTF-8 bytes per source character, plus the other fields. */
const MAX_IMPORT_BODY_BYTES = LHCF_MAX_SOURCE_CHARS * 4 + 4096

const importSchema = z.object({
  text: z
    .string()
    .max(LHCF_MAX_SOURCE_CHARS, 'The curriculum is too large — split it into several courses.'),
  filename: z.string().max(260).optional(),
  format: z.enum(['json', 'yaml', 'markdown']).optional(),
  dryRun: z.boolean().optional(),
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.create' })
  const body = await readJson(req, importSchema, { maxBytes: MAX_IMPORT_BODY_BYTES })
  const parsed = parseCurriculum(body.text, { format: body.format, filename: body.filename })
  if (!parsed.ok) {
    return Response.json({
      ok: false,
      format: parsed.format,
      errors: parsed.errors,
      warnings: parsed.warnings,
      fixes: parsed.fixes,
    })
  }

  const { course } = parsed
  const scope = writeScope(principal)
  // #7595: the preview says whether *this caller's* workspace already holds the slug, because that
  // is the workspace the import upserts into. An install-wide lookup told the caller whether any
  // workspace held it, which is an existence oracle over other workspaces' course addresses - a slug
  // is the public address a learner holds a link to. A slug that exists elsewhere imports here as a
  // new course, which is what the scoped upsert does and what the preview now says.
  const existing = db
    .select({ id: courses.id })
    .from(courses)
    .where(
      and(eq(courses.slug, course.slug), inCurriculumWorkspace(courses.workspaceId, scope.workspaceId)),
    )
    .get()
  // LMS-213: a document may name prerequisite courses it needs. Whatever the app does not have
  // is reported by kind and name, and the course imports as a draft whose publish is refused
  // until the author links it. No placeholder course is ever created. Bank references resolve
  // once the question bank tables land (LMS-210); until then every bank name counts as unknown
  // and its exercises are copied from the document, which never blocks publishing.
  // Only the caller's own courses can satisfy a prerequisite: an install-wide set would let a
  // document link to a course the caller cannot see.
  const knownSlugs = db
    .select({ slug: courses.slug })
    .from(courses)
    .where(inCurriculumWorkspace(courses.workspaceId, scope.workspaceId))
    .all()
    .map((r) => r.slug)
    .filter((slug): slug is string => Boolean(slug))
  const dependencies = importDependencyReport(course, { courses: knownSlugs, banks: [] })
  const preview = {
    slug: course.slug,
    title: course.title,
    subtitle: course.subtitle ?? null,
    emoji: course.emoji ?? null,
    level: course.level ?? null,
    track: course.track ?? null,
    stats: lhcfStats(course),
    outline: course.modules.map((m) => ({
      title: m.title,
      lessons: m.lessons.map((l) => l.title),
    })),
    updatesExisting: Boolean(existing),
    dependencies,
  }
  const common = {
    ok: true as const,
    format: parsed.format,
    warnings: parsed.warnings,
    fixes: parsed.fixes,
    preview,
  }

  if (body.dryRun) return Response.json(common)
  const report = importCurriculum(scope, course, undefined, principal.actorId)
  return Response.json({ ...common, report, dependencies })
})
