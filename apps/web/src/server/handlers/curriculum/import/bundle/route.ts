/**
 * POST /api/curriculum/import/bundle — import a course from a folder (spec 20.6, LMS-070).
 *
 * Body: { files: [{ name, text }], dryRun?: boolean }
 * - `dryRun: true`  → read and validate only; returns the preview: every unit and lesson with
 *                      counts, the files the manifest did not name, and the front-matter keys that
 *                      were ignored. Nothing is written.
 * - otherwise       → the same preview plus the import itself, in one transaction with the run
 *                      record. Imported lessons are drafts: nothing here publishes a course.
 *
 * The reader is `parseCourseBundle` in `@learning-hub/core/curriculum`; it never throws, so a
 * missing file or bad front matter is a 200 with `ok: false` and the file named, not a 500.
 */
import { z } from 'zod'
import { BUNDLE_MAX_BYTES, parseCourseBundle } from '@learning-hub/core/curriculum'
import { importCourseBundle, listCourseImports } from '@learning-hub/db/repos/course-imports'
import { requirePrincipal } from '@/lib/auth'
import { writeScope } from '@/server/write-scope'
import { readJson, withRoute } from '@/lib/api'

/** Four bytes per UTF-8 character is the worst case, plus room for names and the flag. */
const MAX_BUNDLE_BODY_BYTES = BUNDLE_MAX_BYTES + 2 * 1024 * 1024

const bodySchema = z.object({
  files: z
    .array(
      z.object({
        name: z.string().trim().min(1).max(260),
        text: z.string().max(BUNDLE_MAX_BYTES),
      }),
    )
    .min(1)
    .max(600),
  dryRun: z.boolean().optional(),
})

/** GET /api/curriculum/import/bundle — the recent import runs, newest first. */
export const GET = withRoute(async (req: Request) => {
  // The log is one workspace's imports. A member reads their own workspace; the runs written
  // before the column was populated carry null, which is the install's own content, so they
  // are the install owner's to read and nobody else's.
  const principal = requirePrincipal(req, { capability: 'content.read' })
  return Response.json({
    ok: true,
    imports: listCourseImports({ ...writeScope(principal), install: principal.isOwner }),
  })
})

/** POST /api/curriculum/import/bundle — preview, then commit on a second call. */
export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'content.create' })
  const body = await readJson(req, bodySchema, { maxBytes: MAX_BUNDLE_BODY_BYTES })

  const read = parseCourseBundle(body.files)
  if (!read.ok) {
    return Response.json({ ok: false, errors: read.errors, warnings: read.warnings })
  }

  const common = {
    ok: true as const,
    preview: read.preview,
    warnings: read.warnings,
    fixes: read.fixes,
  }
  if (body.dryRun) return Response.json(common)

  const { report, importId } = importCourseBundle(writeScope(principal), read.course, {
    manifestName: read.preview.manifestName,
    unitCount: read.preview.unitCount,
    lessonCount: read.preview.lessonCount,
    skippedCount: read.preview.skippedFiles.length,
    byteSize: read.preview.bytes,
    authorId: principal.actorId,
  })
  return Response.json({ ...common, importId, report })
})

/** Access declaration (PRM-080): a workspace route, denied by default. */
export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.create', 'content.read'],
} as const

