/**
 * /api/templates/installs/[id]/rollback: go back to the copy as it was before an update
 * (spec 49.05, VTB-530).
 *
 * POST  restores the newest snapshot inside the thirty-day window, writes it back over the install
 *       and marks the update it undid as rolled_back. The copy stays pinned to the older version
 *       afterwards (rule 4), so the next check does not silently re-apply what was just undone.
 *       Study data outside the template is not touched (rule 2): the snapshot holds this copy only.
 */
import { z } from 'zod'
import { saveTemplateInstall, listTemplateInstalls } from '@learning-hub/db/repos/template-builder'
import {
  listAppliedUpdates,
  listSnapshots,
  markUpdateRolledBack,
  saveSnapshot,
  setInstallPreferences,
} from '@learning-hub/db/repos/template-updates'
import { planRollback, restoreSnapshot, snapshotInstall } from '@learning-hub/core/template-package'
import { readJson, withRoute } from '@/lib/api'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'

const bodySchema = z.object({ now: z.number().int().positive().optional() }).strict().default({})

export const POST = withRoute(async (req: Request, ctx: { params: Promise<{ id: string }> }) => {
  // A template install is content, so the word stays `content.edit`: the route asks for what it
  // edits. What a key cannot have is this route at all. Restoring a copy over the install rewrites
  // it, pins the version and marks an update undone, with nobody present to answer for it, so the
  // owner's session is the only caller - `requireSessionOnly` answers a key 403 `session_required`.
  requireSessionOnly(req, { capability: 'content.edit' })
  const { id } = await ctx.params
  const body = await readJson(req, bodySchema).catch(() => ({
    now: undefined as number | undefined,
  }))
  const now = body.now ?? Date.now()
  const record = listTemplateInstalls().find((install) => install.id === id)
  if (!record) return Response.json({ error: 'Install not found' }, { status: 404 })

  const plan = planRollback(listSnapshots(id), id, now)
  if (!plan.allowed) {
    return Response.json({ error: plan.message, code: plan.code }, { status: 409 })
  }
  const restored = restoreSnapshot(plan.snapshot, id)
  if (!restored.ok) {
    return Response.json({ error: restored.message, code: restored.code }, { status: 409 })
  }

  // The copy as it is now is kept before it is replaced, so a rollback can itself be undone.
  saveSnapshot(snapshotInstall(record, `rollback-${now}`, now, 'pre-rollback'))
  saveTemplateInstall(id, restored.stored.install, now)
  setInstallPreferences(id, { pinnedVersion: plan.pinnedVersion })

  const latest = listAppliedUpdates(id).find((update) => update.status === 'applied')
  if (latest) markUpdateRolledBack(latest.id, now)

  return Response.json({
    ok: true,
    version: plan.pinnedVersion,
    snapshotId: plan.snapshot.id,
    history: listAppliedUpdates(id),
  })
})
