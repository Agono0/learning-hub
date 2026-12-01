/**
 * /api/devices/pairing/relay (spec 26): this install's side of the mediated code exchange.
 *
 * POST { mediatorUrl, action: 'create' | 'claim' | 'status' | 'confirm' | 'cancel', device, ... }
 *
 * The page cannot call another origin directly (CORS in the browser, the webview on native), so the call goes
 * through the handler's outbound fetch. The handler adds what only this install knows: the key fingerprint,
 * taken from the device key this install already holds. It never sends the key or any secret, only the short
 * fingerprint the user compares on screen. Pairing here produces a device record and nothing else: no session,
 * no token, no owner right. Saving the confirmed result is a separate call to /api/devices/pairing.
 *
 * mediatorUrl is the base of a mediator both devices can reach, for example the apps/server address; the
 * action is appended as a path segment. Only http and https are accepted.
 */
import { z } from 'zod'
import { getOnlineIdentity } from '@learning-hub/db'
import {
  LOCAL_PROTOCOL_SUPPORT,
  devicePlatformSchema,
  deviceIdSchema,
  fingerprintPublicKey,
} from '@learning-hub/core/device-discovery'
import { readJson, withRoute } from '@/lib/api'
import { remoteFetch } from '@/server/net'

const noStore = { 'cache-control': 'no-store' }

const localDevice = z.object({
  deviceId: deviceIdSchema,
  name: z.string().min(1).max(64),
  platform: devicePlatformSchema,
  appVersion: z.string().min(1).max(32).default('0.1.0'),
})
const sessionId = z.string().min(16).max(64)
const mediatorUrl = z
  .string()
  .url()
  .refine((value) => /^https?:\/\//i.test(value), 'http or https only')

const bodySchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('create'), mediatorUrl, device: localDevice }),
  z.object({
    action: z.literal('claim'),
    mediatorUrl,
    device: localDevice,
    code: z.string().min(1).max(32),
  }),
  z.object({ action: z.literal('status'), mediatorUrl, sessionId, deviceId: deviceIdSchema }),
  z.object({
    action: z.literal('confirm'),
    mediatorUrl,
    sessionId,
    deviceId: deviceIdSchema,
    fingerprint: z.string().min(8).max(128),
  }),
  z.object({ action: z.literal('cancel'), mediatorUrl, sessionId, deviceId: deviceIdSchema }),
])

function endpoint(base: string, action: string): string {
  return `${base.replace(/\/+$/, '')}/${action}`
}

export const POST = withRoute(async (req: Request) => {
  const body = await readJson(req, bodySchema)
  let payload: Record<string, unknown>
  let selfFingerprint: string | undefined

  if (body.action === 'create' || body.action === 'claim') {
    const publicKey = getOnlineIdentity().pubKey
    if (!publicKey) {
      return Response.json(
        { ok: false, error: 'device key required', code: 'no_device_key' },
        { status: 409, headers: noStore },
      )
    }
    const fingerprint = await fingerprintPublicKey(publicKey)
    selfFingerprint = fingerprint
    const device = { ...body.device, ...LOCAL_PROTOCOL_SUPPORT, capabilities: [] }
    payload =
      body.action === 'create' ? { device, fingerprint } : { device, fingerprint, code: body.code }
  } else if (body.action === 'confirm') {
    payload = {
      sessionId: body.sessionId,
      deviceId: body.deviceId,
      fingerprint: body.fingerprint,
    }
  } else {
    payload = { sessionId: body.sessionId, deviceId: body.deviceId }
  }

  let res: Response
  try {
    res = await remoteFetch(endpoint(body.mediatorUrl, body.action), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(8000),
    })
  } catch {
    return Response.json(
      { ok: false, error: 'mediator unreachable', code: 'unreachable' },
      { status: 502, headers: noStore },
    )
  }
  let remote: unknown = null
  try {
    remote = await res.json()
  } catch {
    // non-JSON reply from the mediator
  }
  if (!res.ok) {
    const retry =
      remote && typeof remote === 'object' && 'retryAfterSeconds' in remote
        ? (remote as { retryAfterSeconds?: unknown }).retryAfterSeconds
        : undefined
    return Response.json(
      {
        ok: false,
        status: res.status,
        error: 'mediator refused',
        retryAfterSeconds: typeof retry === 'number' ? retry : undefined,
      },
      { status: [404, 409, 410, 429].includes(res.status) ? res.status : 502, headers: noStore },
    )
  }
  return Response.json({ ok: true, ...(remote as object), selfFingerprint }, { headers: noStore })
})
