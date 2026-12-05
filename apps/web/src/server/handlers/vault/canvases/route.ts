/**
 * /api/vault/canvases?workspaceId=... : canvases of a workspace.
 *
 * GET lists them (no documents). POST creates one: empty, from a given document, or laid out
 * from the page tree (`layout: "tree"` or `"grid"`, one page card per live page).
 */
import { z } from 'zod'
import {
  createPageTreeCanvas,
  createWorkspaceCanvas,
  listWorkspaceCanvases,
} from '@learning-hub/db'
import { readJson, withRoute } from '@/lib/api'
import { pageAction, pageScope } from '../../pages/route'

const schema = z
  .object({
    title: z.string().max(200).default(''),
    doc: z.unknown().optional(),
    layout: z.enum(['tree', 'grid']).optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request) =>
  pageAction(() => Response.json({ canvases: listWorkspaceCanvases(pageScope(req)) })),
)

export const POST = withRoute(async (req: Request) => {
  const body = await readJson(req, schema)
  return pageAction(() => {
    // A canvas is workspace content, and the tree layout writes a card per live page, so creating
    // one is a create rather than the read the default need allowed.
    const workspaceId = pageScope(req, 'content.create')
    const canvas = body.layout
      ? createPageTreeCanvas(workspaceId, body.layout, body.title || 'Page map')
      : createWorkspaceCanvas(workspaceId, { title: body.title, doc: body.doc })
    return Response.json({ canvas }, { status: 201 })
  })
})
