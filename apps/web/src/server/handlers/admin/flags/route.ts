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
  // Which features this workspace is running, and by their absence which are being withheld, is
  // workspace configuration: the same capability this file's PATCH asks for, and the one every
  // tenant setting uses. The seat above only says the caller belongs here, so a key minted by the
  // owner was served the flag list whatever scopes it was issued with (#4977).
  requirePrincipal(req, { capability: 'settings.workspace', workspaceId })
  const store = readFlagStore()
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
  requirePrincipal(req)
  const body = await readJson(req, patchSchema)
  // The flip writes the store every workspace reads, so the capability is the install's settings
  // write rather than a workspace one: a caller proved on one workspace would otherwise change the
  // rollout share that every other workspace evaluates. The workspace in the body still names whose
  // hosted work the flip changes, which is why the rule below keeps reading it.
  requirePrincipal(req, { capability: 'settings.write' })
  // Flipping a workspace flag changes what the workspace does: new hosted work (SUS-001 rule 2).
  assertHostedWorkAllowed(body.workspaceId)
  const flipped = flipFlag(body.name, body.rolloutPercent)
  if (!flipped) return Response.json({ error: 'No flag by that name exists.' }, { status: 404 })
  const store = readFlagStore()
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
