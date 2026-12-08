/**
 * GET /api/workspaces/identity?workspaceId= and PATCH /api/workspaces/identity (spec 15.56, WIC-001).
 *
 * GET returns the display name, the slug as its own field, and the generated mark. PATCH renames the
 * workspace: the actor is the verified session's member, never a body field; the slug is not touched and one
 * `workspace.identity.changed` audit entry is written.
 */
import { z } from 'zod'
import * as workspaceIdentityRepo from '@learning-hub/db/repos/workspace-identity'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { assertHostedWorkAllowed } from '@/server/workspace-rules'

export const access = { public: false, scope: 'actor', capability: 'settings.workspace' } as const

const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })
const patchSchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  name: z.string().max(400),
})

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'settings.workspace' })
  const q = readQuery(req, querySchema)
  requirePrincipal(req, { workspaceId: q.workspaceId })
  const identity = workspaceIdentityRepo.readIdentity({ workspaceId: q.workspaceId })
  return Response.json({ ok: true, identity }, { headers: { 'cache-control': 'no-store' } })
})

export const PATCH = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const body = await readJson(req, patchSchema)
  // The db repo's `renameWorkspace` takes no owner flag, so this gate IS the rule, and it asked for
  // nothing but a session: any signed-in caller could rename any workspace they named, and
  // `requireKeyHolds` below only bounds a key. It now asks for `settings.workspace` on the workspace
  // the body names, which the owner holds as `*` and an admin seat holds by capability (#8315).
  requirePrincipal(req, {
    capability: 'settings.workspace',
    workspaceId: body.workspaceId,
    allowMember: true,
  })
  // Renaming the workspace changes its identity (SUS-001 rule 2).
  assertHostedWorkAllowed(body.workspaceId)
  requireKeyHolds(principal, 'settings.workspace')
  const result = workspaceIdentityRepo.renameWorkspace({
    workspaceId: body.workspaceId,
    actorId: principal.actorId,
    name: body.name,
  })
  return Response.json({ ok: true, ...result })
})
