/**
 * /api/devices/pairing (spec 26, device discovery and pairing).
 *
 * GET                       the devices this install has paired with (revoked ones only with ?revoked=1).
 * POST { action: 'pair', device, fingerprint }   store a pairing the user confirmed on both screens. The
 *      descriptor is validated with the core schema and its name is cleaned. The same device id with a
 *      different fingerprint is refused (409) so a changed key is never overwritten quietly.
 * POST { action: 'revoke', deviceId }            revoke a pairing (404 when unknown or already revoked).
 *
 * Both methods need an owner principal (requirePrincipal): no credential is 401, a session of anyone but the
 * owner is 403. A paired device is a sync peer. Nothing here grants owner or session authority and nothing in auth reads
 * this table. The table is device-local and on the sync skip list.
 */
import { z } from 'zod'
import * as pairedDevicesRepo from '@learning-hub/db/repos/paired-devices'
import {
  deviceDescriptorSchema,
  deviceIdSchema,
  normalizeDeviceName,
} from '@learning-hub/core/device-discovery'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'

export const access = { public: false, scope: 'actor', capability: 'devices.pair' } as const

/** Held by the owner's session (`*`); a scoped API key holds it only if its scopes name it. */
const PAIR_CAPABILITY = 'devices.pair'

const noStore = { 'cache-control': 'no-store' }

const postSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('pair'),
    device: deviceDescriptorSchema,
    fingerprint: z.string().min(8).max(128),
  }),
  z.object({ action: z.literal('revoke'), deviceId: deviceIdSchema }),
])

function publicView(row: ReturnType<typeof pairedDevicesRepo.listPairedDevices>[number]) {
  return {
    deviceId: row.deviceId,
    name: row.name,
    platform: row.platform,
    appVersion: row.appVersion,
    fingerprint: row.fingerprint,
    pairedAt: row.pairedAt,
    lastSeenAt: row.lastSeenAt,
    revokedAt: row.revokedAt,
  }
}

export const GET = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: PAIR_CAPABILITY })
  const includeRevoked = new URL(req.url).searchParams.get('revoked') === '1'
  const devices = pairedDevicesRepo.listPairedDevices({ includeRevoked }).map(publicView)
  return Response.json({ ok: true, devices }, { headers: noStore })
})

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: PAIR_CAPABILITY })
  const body = await readJson(req, postSchema)
  if (body.action === 'revoke') {
    if (!pairedDevicesRepo.revokePairedDevice(body.deviceId)) {
      return Response.json({ ok: false, error: 'no such paired device' }, { status: 404 })
    }
    return Response.json({ ok: true }, { headers: noStore })
  }
  const result = pairedDevicesRepo.savePairedDevice({
    deviceId: body.device.deviceId,
    name: normalizeDeviceName(body.device.name, body.device.platform),
    platform: body.device.platform,
    appVersion: body.device.appVersion,
    fingerprint: body.fingerprint.trim(),
  })
  if (!result.ok) {
    return Response.json(
      { ok: false, error: 'this device id is already paired with a different key' },
      { status: 409 },
    )
  }
  return Response.json(
    { ok: true, created: result.created, device: publicView(result.device) },
    { status: result.created ? 201 : 200, headers: noStore },
  )
})
