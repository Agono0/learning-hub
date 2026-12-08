/**
 * /api/templates/installs/[id]: one installed copy's update state (spec 49.05, VTB-520, VTB-521).
 *
 * GET    the check state (last check, last success, failure count, stale notice), the learner's
 *        update preferences, and the applied-update history with its notes and conflicts.
 * PATCH  `{ autoApplySmall?, pinnedVersion? }`  the learner's choices. A pinned version is what a
 *        rollback leaves behind: the copy stays there until the learner taps update again
 *        (VTB-530 rule 4).
 */
import { z } from 'zod'
import {
  getInstallCheckState,
  listAppliedUpdates,
  setInstallPreferences,
} from '@learning-hub/db/repos/template-updates'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['content.edit', 'content.read'],
} as const

const patchSchema = z
  .object({
    autoApplySmall: z.boolean().optional(),
    pinnedVersion: z.string().trim().min(1).max(40).nullable().optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  requirePrincipal(req, { capability: 'content.read' })
  const { id } = await ctx.params
  const state = getInstallCheckState(id)
  if (!state) return Response.json({ error: 'Install not found' }, { status: 404 })
  return Response.json({ state, history: listAppliedUpdates(id) })
})

export const PATCH = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  requirePrincipal(req, { capability: 'content.edit' })
  const { id } = await ctx.params
  const body = await readJson(req, patchSchema)
  if (!getInstallCheckState(id))
    return Response.json({ error: 'Install not found' }, { status: 404 })
  setInstallPreferences(id, body)
  return Response.json({ ok: true, state: getInstallCheckState(id) })
})
