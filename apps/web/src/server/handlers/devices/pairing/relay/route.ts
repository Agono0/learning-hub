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
 * mediatorUrl is the base of a mediator both devices can reach; only the five documented actions are appended
 * as a path segment. The address goes through checkMediatorUrl (http/https only, no credentials, no
 * link-local or metadata hosts; LAN and loopback stay allowed). Redirects are refused, the call times out after
 * 5 s, the reply is capped at 16 KB and filtered to the documented fields, and upstream headers are never
 * returned. The short code goes only to the mediator the owner named, and nothing here logs it.
 *
 * Known limit: the address check reads the literal host and does not resolve DNS, so a host name that
 * resolves to a blocked address (DNS rebinding) is not caught. Refusing redirects closes the other route to
 * the same place. The owner chose the address, and the route is the owner's own server, so this is recorded
 * rather than engineered around.
 *
 * Access: requirePrincipal is the first call. No credential is 401 and a session of anyone but the owner is
 * 403, before the body is read or anything is sent out.
 */
import { z } from 'zod'
import { getOnlineIdentity } from '@learning-hub/db/repos/online'
import {
  LOCAL_PROTOCOL_SUPPORT,
  devicePlatformSchema,
  deviceIdSchema,
  fingerprintPublicKey,
  checkMediatorUrl,
} from '@learning-hub/core/device-discovery'
import { readJson, withRoute } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { remoteFetch } from '@/server/net'

export const access = { public: false, scope: 'actor', capability: 'devices.pair' } as const

// Same capability name as /api/devices/pairing: the owner's session holds `*`, a scoped key must name it.
const PAIR_CAPABILITY = 'devices.pair'

const noStore = { 'cache-control': 'no-store' }

const localDevice = z.object({
  deviceId: deviceIdSchema,
  name: z.string().min(1).max(64),
  platform: devicePlatformSchema,
  appVersion: z.string().min(1).max(32).default('0.1.0'),
})
const sessionId = z.string().min(16).max(64)
const mediatorUrl = z.string().min(1).max(300)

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

const MAX_REPLY_BYTES = 16 * 1024
const TIMEOUT_MS = 5000
// Only these fields of the mediator's reply ever reach the page. Upstream headers are never returned.
const REPLY_FIELDS = [
  'sessionId',
  'code',
  'expiresAtMs',
  'peer',
  'peerFingerprint',
  'state',
  'live',
  'result',
] as const

/** Reads at most MAX_REPLY_BYTES of a reply; null when it is larger or not JSON. */
async function readCappedJson(res: Response): Promise<Record<string, unknown> | null> {
  const declared = Number(res.headers.get('content-length') ?? 0)
  if (declared > MAX_REPLY_BYTES) return null
  const reader = res.body?.getReader()
  if (!reader) return null
  const chunks: Uint8Array[] = []
  let total = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    total += value.byteLength
    if (total > MAX_REPLY_BYTES) {
      await reader.cancel().catch(() => undefined)
      return null
    }
    chunks.push(value)
  }
  try {
    const bytes = new Uint8Array(total)
    let offset = 0
    for (const chunk of chunks) {
      bytes.set(chunk, offset)
      offset += chunk.byteLength
    }
    const text = new TextDecoder().decode(bytes)
    const parsed: unknown = JSON.parse(text)
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed)
      ? (parsed as Record<string, unknown>)
      : null
  } catch {
    return null
  }
}

export const POST = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: PAIR_CAPABILITY })
  const body = await readJson(req, bodySchema)
  const checked = checkMediatorUrl(body.mediatorUrl)
  if (!checked.ok) {
    return Response.json(
      { ok: false, error: 'mediator address not allowed', code: checked.reason },
      { status: 400, headers: noStore },
    )
  }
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
    res = await remoteFetch(`${checked.base}/${body.action}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
      redirect: 'manual',
      signal: AbortSignal.timeout(TIMEOUT_MS),
    })
  } catch {
    return Response.json(
      { ok: false, error: 'mediator unreachable', code: 'unreachable' },
      { status: 502, headers: noStore },
    )
  }
  // A redirect could point at an address the check above never saw, so it is never followed.
  if (res.status >= 300 && res.status < 400) {
    return Response.json(
      { ok: false, error: 'mediator redirected', code: 'redirect' },
      { status: 502, headers: noStore },
    )
  }
  const remote = await readCappedJson(res)
  if (!res.ok) {
    const retry = remote?.retryAfterSeconds
    return Response.json(
      {
        ok: false,
        error: 'mediator refused',
        retryAfterSeconds: typeof retry === 'number' ? retry : undefined,
      },
      { status: [404, 409, 410, 429].includes(res.status) ? res.status : 502, headers: noStore },
    )
  }
  if (!remote) {
    return Response.json(
      { ok: false, error: 'mediator reply not usable', code: 'bad_reply' },
      { status: 502, headers: noStore },
    )
  }
  const reply: Record<string, unknown> = {}
  for (const field of REPLY_FIELDS) if (field in remote) reply[field] = remote[field]
  return Response.json({ ok: true, ...reply, selfFingerprint }, { headers: noStore })
})
