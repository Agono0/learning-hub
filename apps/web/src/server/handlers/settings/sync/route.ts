/**
 * /api/settings/sync (SET-2): the settings sync endpoint the settings shell was waiting for.
 *
 * GET  ?device=&since=    the writes other devices made after `since` (server milliseconds)
 * POST { device, since?, writes: [{ key, value, at }] }   store a device's writes, answer the same
 *
 * The rules are the core's (`planSyncWrites`, `writesSince`): only account and workspace scope
 * settings are taken, a value the registry would not load is refused by name, the newest write per
 * setting wins with a tie going to the device name, and a device's clock cannot run more than five
 * minutes ahead of this server. The answer carries the server time as `now`, which a device keeps
 * as its next `since`. A request that stores something and refuses something answers 200 with both
 * lists, so one stale write does not hide the rest.
 */
import { z } from 'zod'
import {
  listSettingsSyncWrites,
  storeSettingsSyncWrites,
} from '@learning-hub/db/repos/settings-sync'
import { planSyncWrites, writesSince, SYNC_WRITE_LIMIT } from '@learning-hub/core/settings/sync-api'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = {
  public: false,
  scope: 'actor',
  capabilities: ['settings.read', 'settings.write'],
} as const

const device = z.string().min(1).max(100)
const since = z.number().int().nonnegative()

const postSchema = z
  .object({
    device,
    since: since.optional(),
    writes: z
      .array(
        z
          .object({
            key: z.string().min(1).max(200),
            value: z.string().max(10_000),
            at: z.number().int().nonnegative(),
          })
          .strict(),
      )
      .max(SYNC_WRITE_LIMIT),
  })
  .strict()

export const GET = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'settings.read' })
  const url = new URL(req.url)
  const asking = device.safeParse(url.searchParams.get('device') ?? '')
  const from = since.safeParse(Number(url.searchParams.get('since') ?? 0))
  if (!asking.success || !from.success)
    return Response.json({ error: 'A device and a numeric since are required' }, { status: 400 })
  const now = Date.now()
  return Response.json({
    now,
    writes: writesSince(listSettingsSyncWrites(principal.actorId), from.data, asking.data),
  })
})

export const POST = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { capability: 'settings.write' })
  const body = await readJson(req, postSchema)
  const now = Date.now()
  const stored = new Map(listSettingsSyncWrites(principal.actorId).map((w) => [w.key, w]))
  const plan = planSyncWrites({ device: body.device, incoming: body.writes, stored, now })
  storeSettingsSyncWrites(principal.actorId, plan.accepted)
  return Response.json({
    now,
    accepted: plan.accepted.map((w) => w.key),
    refused: plan.refused,
    conflicts: plan.conflicts,
    writes: writesSince(listSettingsSyncWrites(principal.actorId), body.since ?? 0, body.device),
  })
})
