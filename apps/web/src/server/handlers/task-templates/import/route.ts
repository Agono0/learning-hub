/**
 * POST /api/task-templates/import — read an exported template back (spec 19.6, PLN-151).
 *
 * The body is `{ file }`: the object `GET /api/task-templates/[id]/export` returned, or the same
 * object read from a file a person saved. The file's own `version` decides whether this build reads
 * it; a newer file is refused with `version` named instead of guessed at. A field this version does
 * not know is refused with the field named (rule 7) — a silently dropped `estimateMs` is a template
 * that quietly stopped carrying its estimate, and nobody can tell why afterwards.
 *
 * `file` is `unknown` on purpose: the core reader owns the file's shape, and it is the one place
 * that can name an unknown field or a version this build does not read.
 */
import { z } from 'zod'
import { createTaskTemplate } from '@learning-hub/db/repos/task-templates'
import { parseTaskTemplateFile } from '@learning-hub/core/planner/templates'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { errorJson } from '../../errors'
import { templateErrorResponse } from '../_shared'

export const access = { public: false, scope: 'actor', capability: 'content.edit' } as const

/** The import body: one `file` key holding the object the export route produced, and nothing else. */
const importBodySchema = z.strictObject({ file: z.unknown().optional() })

/** POST /api/task-templates/import — 201 with the stored template, or 400 naming the field. */
export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  // Strict, and wired: a field this route does not know is refused here rather than dropped, which
  // is what the export route's comment promises (#7585). `file` is optional only so that a body
  // without it reaches the named 400 below instead of a generic schema refusal.
  const body = await readJson(req, importBodySchema)
  const file = body.file
  if (file === undefined) {
    return errorJson(
      {
        error: 'The body is { file }: the template object the export route returned.',
        code: 'template-invalid',
        detail: {
          issues: [{ field: 'file', code: 'invalid-shape', message: 'The file is missing.' }],
        },
      },
      400,
    )
  }
  const parsed = parseTaskTemplateFile(file)
  if (!parsed.ok) {
    return errorJson(
      {
        error: parsed.issues[0]?.message ?? 'The template file is not valid.',
        code: 'template-invalid',
        detail: { issues: parsed.issues },
      },
      400,
    )
  }
  try {
    return Response.json({ template: createTaskTemplate(parsed.template) }, { status: 201 })
  } catch (err) {
    return templateErrorResponse(err)
  }
})
