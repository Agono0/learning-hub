/**
 * /api/preferences — the settings a person carries between their own devices: theme, haptics and
 * the collapsed sidebar groups.
 *
 * GET  -> { preferences: { theme, hapticsEnabled, sidebarCollapsedGroups } }, defaults filled in
 * PUT  { theme?, hapticsEnabled?, sidebarCollapsedGroups? } -> the same shape, as stored
 *
 * A member session is admitted and an API key is refused: these are the caller's own settings, not
 * the workspace's. The row is named by the verified actor (`principal.actorId`), never by the
 * request, so no capability is asked for - and because no capability is asked for, a key would be
 * bounded by nothing at all, so the route refuses one outright (403 `session_required`) instead of
 * letting any scope reach the row. `/api/settings` stays owner-only because its row holds the AI
 * key; nothing here reads that row.
 *
 * Every actor reads and writes the same table (migration 749), owner included. There is no owner
 * branch: the migration copied the owner's current values in, and `/api/settings` reads these three
 * back through this storage until its own write path moves to it.
 */
import { z } from 'zod'
import {
  actorPreferenceValues,
  writeActorPreferences,
  type ActorPreferenceKey,
} from '@learning-hub/db/repos/actor-preferences'
import { ApiError, readJson, withRoute } from '@/lib/api'
import { requireSessionOnly } from '@/server/handlers/api-keys/_session'

export const access = { public: false, scope: 'actor' } as const

const noStore = { 'cache-control': 'no-store' }

const putSchema = z
  .object({
    theme: z.enum(['dark', 'light', 'system', 'e-ink']).optional(),
    hapticsEnabled: z.boolean().optional(),
    sidebarCollapsedGroups: z.array(z.string().max(80)).max(20).nullable().optional(),
  })
  .strict()

export const GET = withRoute(async (req: Request) => {
  const principal = requireSessionOnly(req, { allowMember: true })
  return Response.json(
    { preferences: actorPreferenceValues(principal.actorId) },
    { headers: noStore },
  )
})

export const PUT = withRoute(async (req: Request) => {
  const principal = requireSessionOnly(req, { allowMember: true })
  const body = await readJson(req, putSchema)
  const writes: Partial<Record<ActorPreferenceKey, string>> = {}
  if (body.theme !== undefined) writes.theme = body.theme
  if (body.hapticsEnabled !== undefined) writes.hapticsEnabled = String(body.hapticsEnabled)
  // The schema takes `null` as the way to clear the list, and the read type is `string[] | null`,
  // so the stored value is what the caller wrote. A `null` here used to become `[]`, which made
  // "cleared" and "empty" the same answer and silently changed the value the client sent.
  if (body.sidebarCollapsedGroups !== undefined)
    writes.sidebarCollapsedGroups = JSON.stringify(body.sidebarCollapsedGroups)
  if (Object.keys(writes).length === 0)
    throw new ApiError(400, 'No preference named', undefined, 'empty_patch')
  writeActorPreferences(principal.actorId, writes)
  return Response.json(
    { preferences: actorPreferenceValues(principal.actorId) },
    { headers: noStore },
  )
})
