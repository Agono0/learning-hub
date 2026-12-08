/**
 * Task-template handlers (spec 19.6, PLN-151) — the list and the create.
 *
 * GET  /api/task-templates — every template in picker order: last used first, never used last, each
 *      group by title (rule 8). The order is the repo's, so the screen does not re-sort and drift.
 * POST /api/task-templates — save a template. The body is the template shape, strict: a fourth
 *      placeholder, a 21st checklist line or a field this build does not know is refused with the
 *      field named (rules 1 and 7), never saved with a field quietly dropped.
 */
import { z } from 'zod'
import { createTaskTemplate, listTaskTemplates } from '@learning-hub/db/repos/task-templates'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { templateErrorResponse } from './_shared'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

/** GET /api/task-templates. */
export const GET = withRoute(async (req: Request) => {
  // Templates are one person's own skeletons; the caller is established before a row is read.
  requirePrincipal(req, { capability: 'content.read' })
  return Response.json({ templates: listTaskTemplates() })
})

/** POST /api/task-templates — 201 with the stored template. */
export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  try {
    // `unknown` on purpose: the core reader is the one place that can name an unknown field, and a
    // strict schema here would answer the generic `invalid_body` instead of the field (rule 7).
    const input = await readJson(req, z.unknown())
    return Response.json({ template: createTaskTemplate(input) }, { status: 201 })
  } catch (err) {
    return templateErrorResponse(err)
  }
})
