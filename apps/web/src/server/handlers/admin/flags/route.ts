/**
 * GET /api/admin/flags?workspaceId= — every flag with the gate's answer for this workspace
 * (spec FFL-001 / FFL-002, unit T6). PATCH /api/admin/flags flips one flag's rollout share.
 *
 * The evaluation is `evaluateFlag`'s, unchanged: this route reads the store and hands it over.
 * When the store cannot be read the answer says so instead of showing every flag as off, because
 * "off" and "could not tell" are different states and only one of them is safe to act on.
 */
import { z } from 'zod'
import { evaluateFlag } from '@learning-hub/core/flags/evaluate'
import { flipFlag, readFlagStore } from '@learning-hub/db/repos/feature-flags'
import { readJson, readQuery, withRoute } from '@/lib/api'
import { requirePrincipal, requireSeat } from '@/lib/auth'
import { assertHostedWorkAllowed } from '@/server/workspace-rules'

export const access = {
  public: false,
  scope: 'workspace-member',
  capabilities: ['settings.read', 'settings.write'],
} as const

const querySchema = z.object({ workspaceId: z.string().trim().min(1).max(200) })

const patchSchema = z.object({
  workspaceId: z.string().trim().min(1).max(200),
  name: z.string().trim().min(1).max(200),
  rolloutPercent: z.number().int().min(0).max(100),
})

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req)
  const { workspaceId } = readQuery(req, querySchema)
  requireSeat(principal, workspaceId)
  // A flag name and its rollout share describe what this install is running, so the read asks for
  // the install's settings read rather than a workspace capability. The seat above says the caller
  // belongs to the workspace the evaluation is for, and the query read holds a key to its pin. The
  // store is read for that same workspace (#6956), so the flags listed are the ones this workspace
  // holds and not another's.
  requirePrincipal(req, { capability: 'settings.read' })
  const store = readFlagStore(workspaceId)
  const flags = Object.values(store.snapshot).map((flag) => ({
    name: flag.name,
    surfaces: flag.surfaces,
    rolloutPercent: flag.rolloutPercent,
    ...evaluateFlag({ flagName: flag.name, workspaceId, store, lastGoodSnapshot: null }),
  }))
  return Response.json({ reachable: store.reachable, workspaceId, flags })
})

export const PATCH = withRoute(async (req: Request) => {
  // The caller is settled before the body is read. Parsing first would answer an anonymous request
  // with a 400 that describes the schema, which is a refusal every route here has to avoid.
  const principal = requirePrincipal(req)
  const body = await readJson(req, patchSchema)
  // The row this writes belongs to the workspace in the body, and the capability is the install's
  // settings write: what a flag says is part of what this install is running, so a workspace-scoped
  // permission cannot be the right gate for flipping it. The workspace in the body names the row
  // that changes, so the pin and the seat are both asked for here: the capability alone is the
  // install's, and a key minted in one workspace would otherwise flip another workspace's flag.
  requirePrincipal(req, { capability: 'settings.write', workspaceId: body.workspaceId })
  requireSeat(principal, body.workspaceId)
  // Flipping a workspace flag changes what the workspace does: new hosted work (SUS-001 rule 2).
  assertHostedWorkAllowed(body.workspaceId)
  const flipped = flipFlag(body.name, body.rolloutPercent, body.workspaceId)
  if (!flipped) return Response.json({ error: 'No flag by that name exists.' }, { status: 404 })
  const store = readFlagStore(body.workspaceId)
  return Response.json({
    flag: flipped,
    ...evaluateFlag({
      flagName: flipped.name,
      workspaceId: body.workspaceId,
      store,
      lastGoodSnapshot: null,
    }),
  })
})
