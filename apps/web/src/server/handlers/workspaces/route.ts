/**
 * /api/workspaces — two workspace concepts share this route:
 *
 * - Page workspaces (bundle 2b): the pages tree, action-dispatched. These
 *   actions and their response shapes are unchanged from main.
 * - The tenant registry (bundle 9 slice 9g, WCR-001, spec 15.12): the new
 *   `create-tenant` action. One transaction: one owner, free plan,
 *   first-run defaults, no content (rules 1 to 3). The response is the id,
 *   the slug and the owner's role — nothing the client has to guess
 *   (rule 8).
 */
import { z } from 'zod'
import { projectLegacyNotes } from '@learning-hub/db/repos/page-note-bridge'
import { createWorkspace } from '@learning-hub/db/repos/workspace-admin'
import { createPageWorkspace, listPageWorkspaces } from '@learning-hub/db/repos/workspaces'
import { pinRegion } from '@learning-hub/core/regions/index'
import { readJson, withRoute } from '@/lib/api'
import { assertClaim, requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { pageAction } from '../pages/route'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['members.read', 'settings.workspace'],
} as const

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'members.read' })
  // The pages screen has to say whether a remembered workspace was deleted or is simply not
  // there, and those two answers differ by one row the live list leaves out.
  const includeDeleted = new URL(req.url).searchParams.get('includeDeleted') === '1'
  return Response.json({ workspaces: listPageWorkspaces(undefined, { includeDeleted }) })
})

const createTenantSchema = z.object({
  action: z.literal('create-tenant'),
  name: z.string().trim().min(1).max(200),
  slug: z.string().trim().min(3).max(40).optional(),
  creatorId: z.string().trim().min(1).max(200),
  creatorEmail: z.string().trim().email().max(320),
  creatorLanguage: z.string().trim().min(2).max(20).default('en'),
})

/** Projection is an explicit user action, never a mutating GET or automatic overwrite. */
export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  requireKeyHolds(principal, 'settings.workspace')
  const body = await readJson(
    req,
    z.discriminatedUnion('action', [
      z
        .object({
          action: z.literal('create'),
          name: z.string().min(1).max(200),
          /** The region picked at creation (PRM-221). Absent means the default. */
          region: z.string().trim().min(2).max(8).optional(),
        })
        .strict(),
      z.object({ action: z.literal('project-notes') }).strict(),
      createTenantSchema,
    ]),
  )
  if (body.action === 'create-tenant') {
    // The creator is the verified owner; a client-supplied creatorId is only a claim that must match.
    assertClaim(principal, body.creatorId, { required: true })
    const { action: _action, ...input } = { ...body, creatorId: principal.actorId }
    return Response.json(createWorkspace(input), { status: 201 })
  }
  if (body.action === 'create') {
    // The region is chosen once, here (PRM-221 rule 1). A region outside the three, or one that is
    // unavailable, is refused with its own code rather than silently swapped for the default.
    const pin = pinRegion({ requested: body.region ?? null })
    if (!pin.ok) return Response.json({ error: pin.error }, { status: 400 })
    return pageAction(() =>
      Response.json({ workspace: createPageWorkspace(body.name, undefined, pin.region) }),
    )
  }
  return pageAction(() => Response.json(projectLegacyNotes()))
})
