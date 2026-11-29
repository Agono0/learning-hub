import { z } from 'zod'
import { createPageWorkspace, listPageWorkspaces, projectLegacyNotes } from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { pageAction } from '../pages/route'
export const GET = withRoute(async () => {
  return Response.json({ workspaces: listPageWorkspaces() })
})
/** Projection is an explicit user action, never a mutating GET or automatic overwrite. */
export const POST = withRoute(async (req: Request) => {
  const body = await readJson(
    req,
    z.discriminatedUnion('action', [
      z.object({ action: z.literal('create'), name: z.string().min(1).max(200) }).strict(),
      z.object({ action: z.literal('project-notes') }).strict(),
    ]),
  )
  return pageAction(() =>
    Response.json(
      body.action === 'create'
        ? { workspace: createPageWorkspace(body.name) }
        : projectLegacyNotes(),
    ),
  )
})
