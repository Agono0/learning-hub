/**
 * Tasks handlers batch B (S3-17) — projects.
 *
 * GET  /api/tasks-projects — every project row (backlog + archived; core
 *      selectors sort the views).
 * POST /api/tasks-projects — create (`{ title, notes?, backlogFlag?, color? }`).
 */
import { z } from 'zod'
import { createTaskProjectRow, listTaskProjects } from '@learning-hub/db/repos/tasks'
import { readJson, withRoute } from '@/lib/api'
import { taskErrorResponse } from '../tasks/_shared'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

/** GET /api/tasks-projects. */
export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  return Response.json({ projects: listTaskProjects() })
})

const createSchema = z.object({
  title: z.string().trim().min(1, 'A project needs a title').max(200),
  notes: z.string().max(10_000).nullable().optional(),
  backlogFlag: z.boolean().optional(),
  color: z.string().max(40).nullable().optional(),
})

/** POST /api/tasks-projects — 201 with the row. */
export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.edit' })
  try {
    const body = await readJson(req, createSchema)
    const project = createTaskProjectRow(body)
    return Response.json({ project }, { status: 201 })
  } catch (err) {
    return taskErrorResponse(err)
  }
})
