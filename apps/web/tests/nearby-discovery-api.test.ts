/**
 * /api/nearby/discovery (spec 26 DISC-001, DISC-004, DISC-010).
 *
 * The chain that matters: the sheet asks for a scan, a query goes out on the transport, a peer's
 * mDNS response comes back through it, and the peer is on the list the sheet reads. The socket is
 * a recording fake, so nothing here touches a network.
 */
import { describe, expect, it, vi } from 'vitest'
import { buildResponse } from '@learning-hub/core/discovery/wire'
import { serviceRecords } from '@learning-hub/core/discovery/announce'

const h = vi.hoisted(() => ({
  sent: [] as Uint8Array[],
  inbound: null as null | ((bytes: Uint8Array) => void),
  failNext: false,
  closed: 0,
}))

vi.mock('@/server/nearby/discovery-singleton', async () => {
  const { createDiscoveryService } = await import('@/server/nearby/discovery-service')
  return {
    discoveryService: createDiscoveryService({
      transportFactory: (onMessage, onError) => {
        if (h.failNext) {
          h.failNext = false
          onError('no multicast route')
        }
        h.inbound = onMessage
        return {
          send: (bytes: Uint8Array) => {
            h.sent.push(bytes)
          },
          close: () => {
            h.closed += 1
          },
        }
      },
    }),
  }
})

/**
 * A principal, mocked at the seam the nearby routes share: `server/handlers/nearby/access.ts` calls
 * lib/auth's requirePrincipal, and since #1663 that resolves a real session or key rather than
 * treating "no credentials" as the local owner. The success cases below therefore carry a session
 * cookie; a request without one is refused with the same 401 the real resolver throws, so the
 * refusal case still exercises the guard instead of a mock's default.
 */
const SESSION_COOKIE = 'lh_session=test'
vi.mock('@/lib/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/auth')>()
  const { ApiError } = await import('@/lib/api')
  return {
    ...actual,
    requirePrincipal: (req: Request) => {
      if (!(req.headers.get('cookie') ?? '').includes(SESSION_COOKIE)) {
        throw new ApiError(401, 'Sign in to continue', undefined, 'auth_required')
      }
      return {
        actorId: 'member-1',
        isOwner: true,
        via: 'session',
        workspaceId: null,
        role: 'owner',
      }
    },
  }
})

type Route = typeof import('@/server/handlers/nearby/discovery/route')
const URL_BASE = 'http://localhost/api/nearby/discovery'
let route: Route

async function load() {
  route ??= await import('@/server/handlers/nearby/discovery/route')
  return route
}

function post(body: unknown, headers: Record<string, string> = {}) {
  return load().then((H) =>
    H.POST(
      new Request(URL_BASE, {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie: SESSION_COOKIE, ...headers },
        body: JSON.stringify(body),
      }),
    ),
  )
}

/** A peer's answer: a PTR, an SRV and a TXT for one advertised instance. */
function peerAnswer(instanceName: string): Uint8Array {
  return buildResponse({
    answers: serviceRecords({
      instanceName,
      port: 51234,
      hostName: 'kitchen.local.',
      addresses: ['192.168.1.9'],
      txt: { version: 1, capabilities: [], deviceId: 'dev-kitchen' },
    }),
  })
}

describe('POST /api/nearby/discovery', () => {
  it('starts a scan and sends a query on the transport', async () => {
    const H = await load()
    const res = await H.POST(
      new Request(URL_BASE, {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie: SESSION_COOKIE },
        body: JSON.stringify({ action: 'start', instanceName: 'Study desktop' }),
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      discovery: { state: string; advertising: boolean; advertisingUnavailable: string | null }
    }
    expect(body.discovery.state).toBe('scanning')
    // Advertising is refused honestly until a listener exists to point the SRV record at.
    expect(body.discovery.advertising).toBe(false)
    expect(body.discovery.advertisingUnavailable).toBeTruthy()
    expect(h.sent.length).toBeGreaterThan(0)
  })

  it('lists a peer that answered, resolved, and drops it when scanning stops', async () => {
    const H = await load()
    await post({ action: 'start', instanceName: 'Study desktop' })
    expect(h.inbound).toBeTruthy()
    h.inbound?.(peerAnswer('Kitchen laptop'))

    const list = (await (
      await H.GET(new Request(URL_BASE, { headers: { cookie: SESSION_COOKIE } }))
    ).json()) as {
      discovery: { peers: { instanceName: string; state: string; port?: number }[] }
    }
    const peer = list.discovery.peers.find((entry) => entry.instanceName === 'Kitchen laptop')
    expect(peer?.state).toBe('resolved')
    expect(peer?.port).toBe(51234)

    const stopped = await post({ action: 'stop' })
    expect(stopped.status).toBe(200)
    expect(((await stopped.json()) as { discovery: { state: string } }).discovery.state).toBe(
      'idle',
    )
  })

  it('answers 503 when the socket cannot open, and says why', async () => {
    const H = await load()
    // A scan left running by an earlier case would be restarted rather than opened, and a restart
    // cannot fail on the socket, so stop first and make this case start from idle.
    await post({ action: 'stop' })
    h.failNext = true
    const res = await H.POST(
      new Request(URL_BASE, {
        method: 'POST',
        headers: { 'content-type': 'application/json', cookie: SESSION_COOKIE },
        body: JSON.stringify({ action: 'start', instanceName: 'Study desktop' }),
      }),
    )
    expect(res.status).toBe(503)
    expect(((await res.json()) as { error: string }).error).toContain('multicast')
  })

  it('requires a principal before it touches the socket', async () => {
    const H = await load()
    const res = await H.GET(
      new Request(URL_BASE, { headers: { authorization: 'Bearer something' } }),
    )
    expect(res.status).toBe(401)
  })
})
