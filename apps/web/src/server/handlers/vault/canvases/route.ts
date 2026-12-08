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
} from '@learning-hub/db/repos/vault'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { appendAuditEvent } from '@learning-hub/db/repos/workspace-audit-trail'
import { withTransaction } from '@learning-hub/db/transaction'
import type { LearningHubDB } from '@learning-hub/db/client'
import { pageAction, pageScope } from '../../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['content.create', 'content.read'],
} as const

const schema = z
  .object({
    title: z.string().max(200).default(''),
    doc: z.unknown().optional(),
    layout: z.enum(['tree', 'grid']).optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request) =>
  pageAction(() =>
    Response.json({ canvases: listWorkspaceCanvases(pageScope(req, 'content.read')) }),
  ),
)

export const POST = withRoute(async (req: Request) => {
  const body = await readJson(req, schema)
  return pageAction(() => {
    // A new canvas is content: the capability is the one a write asks for, not the read default.
    const workspaceId = pageScope(req, 'content.create')
    const actor = requirePrincipal(req, { allowMember: true }).actorId
    const canvas = withTransaction((tx) => {
      const db = tx as unknown as LearningHubDB
      const created = body.layout
        ? createPageTreeCanvas(workspaceId, body.layout, body.title || 'Page map', db)
        : createWorkspaceCanvas(workspaceId, { title: body.title, doc: body.doc }, db)
      appendAuditEvent(db, {
        workspaceId,
        actor,
        action: 'canvas.created',
        target: String(created.id),
        targetTitle: created.title ?? null,
        oldValue: null,
        newValue: { title: created.title ?? null, layout: body.layout ?? null },
      })
      return created
    })
    return Response.json({ canvas }, { status: 201 })
  })
})
