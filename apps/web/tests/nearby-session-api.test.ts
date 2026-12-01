/**
 * /api/nearby/session (spec 26-local-sync LSYN-002, LSYN-036/037).
 *
 * The server owns the session lifecycle: one active session per peer, refusal of duplicates
 * with `already_active`, a cancel that records the session, and records the UI can read back.
 * Pairing state comes from the trusted peers repo against a throwaway database.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-nearby-session-')), 't.db')

// Advertising is exercised through a recording transport: no multicast socket in a test.
vi.mock('@/server/nearby/discovery-singleton', async () => {
  const { createDiscoveryService } = await import('@/server/nearby/discovery-service')
  return {
    discoveryService: createDiscoveryService({
      transportFactory: () => ({ send: () => undefined, close: () => undefined }),
    }),
  }
})

type SessionRoute = typeof import('@/server/handlers/nearby/session/route')
type TrustedPeers = typeof import('@learning-hub/db').trustedPeersRepo
let H: SessionRoute
let peers: TrustedPeers

const URL_BASE = 'http://localhost/api/nearby/session'

beforeAll(async () => {
  H = await import('@/server/handlers/nearby/session/route')
  peers = (await import('@learning-hub/db')).trustedPeersRepo
})

function pairDevice(deviceId: string, displayName: string) {
  return peers.recordPairing({
    pairId: `pair-${deviceId}`,
    deviceId,
    displayName,
    keyRef: `key-${deviceId}`,
    pairedAt: Date.now(),
  })
}

function post(body: unknown) {
  return H.POST(
    new Request(URL_BASE, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )
}

async function startSession(pairId: string) {
  const res = await post({ action: 'start', pairId })
  expect(res.status).toBe(200)
  const body = (await res.json()) as {
    session: {
      id: string
      pairId: string
      peerLabel: string
      state: string
      startedAt: number
      endedAt: number | null
    }
  }
  return body.session
}

describe('POST /api/nearby/session start', () => {
  it('starts a connecting session for a paired device, labelled for the UI', async () => {
    const peer = pairDevice('dev-start', 'Kitchen laptop')
    const session = await startSession(peer.pairId)
    expect(session.pairId).toBe(peer.pairId)
    expect(session.peerLabel).toBe('Kitchen laptop')
    expect(session.state).toBe('connecting')
    expect(session.endedAt).toBeNull()
  })

  it('refuses a second session with the same peer as already_active', async () => {
    const peer = pairDevice('dev-dupe', 'Hallway tablet')
    await startSession(peer.pairId)
    const res = await post({ action: 'start', pairId: peer.pairId })
    expect(res.status).toBe(409)
    const body = (await res.json()) as { code?: string }
    expect(body.code).toBe('already_active')
  })

  it('answers 404 for a device that was never paired', async () => {
    const res = await post({ action: 'start', pairId: 'pair-unknown' })
    expect(res.status).toBe(404)
  })

  it('refuses a revoked pair without starting a session', async () => {
    const peer = pairDevice('dev-revoked', 'Old phone')
    peers.revokeTrustedPeer(peer.pairId)
    const res = await post({ action: 'start', pairId: peer.pairId })
    expect(res.status).toBe(422)
    const body = (await res.json()) as { code?: string }
    expect(body.code).toBe('peer_revoked')
  })

  it('requires a principal before anything else', async () => {
    const res = await H.POST(
      new Request(URL_BASE, {
        method: 'POST',
        headers: { 'content-type': 'application/json', authorization: 'Bearer something' },
        body: JSON.stringify({ action: 'start', pairId: 'pair-x' }),
      }),
    )
    expect(res.status).toBe(401)
  })
})

describe('POST /api/nearby/session cancel', () => {
  it('stops the session, records it once, and frees the peer for a new session', async () => {
    const peer = pairDevice('dev-cancel', 'Desk Mac')
    const session = await startSession(peer.pairId)

    const res = await post({ action: 'cancel', sessionId: session.id })
    expect(res.status).toBe(200)
    const cancelled = (await res.json()) as {
      session: { state: string; lastError: { code: string } | null; endedAt: number | null }
    }
    expect(cancelled.session.state).toBe('failed')
    expect(cancelled.session.lastError?.code).toBe('cancelled')
    expect(cancelled.session.endedAt).not.toBeNull()

    // Idempotent while the session is still on screen: a repeated cancel is the same answer.
    const again = await post({ action: 'cancel', sessionId: session.id })
    expect(again.status).toBe(200)

    // The peer can sync again right away (LSYN-002 rule 6 only guards active sessions).
    const restarted = await startSession(peer.pairId)
    expect(restarted.state).toBe('connecting')
  })

  it('answers 404 for a session that does not exist', async () => {
    const res = await post({ action: 'cancel', sessionId: 'session-unknown' })
    expect(res.status).toBe(404)
  })
})

describe('GET /api/nearby/session', () => {
  it('lists active sessions and the records of finished ones', async () => {
    const peer = pairDevice('dev-list', 'Bedroom tablet')
    const finished = await startSession(peer.pairId)
    await post({ action: 'cancel', sessionId: finished.id })
    const active = await startSession(peer.pairId)

    const res = await H.GET(new Request(URL_BASE))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      sessions: { id: string; pairId: string; peerLabel: string }[]
      records: { id: string; state: string; lastError: { code: string } | null }[]
    }
    expect(body.sessions.map((session) => session.id)).toContain(active.id)
    expect(body.sessions.find((session) => session.id === active.id)?.peerLabel).toBe(
      'Bedroom tablet',
    )
    // Exactly one record per finished session (LSYN-002 rule 2), and only finished ones.
    const records = body.records.filter((record) => record.id === finished.id)
    expect(records).toHaveLength(1)
    expect(records[0]?.state).toBe('failed')
    expect(records[0]?.lastError?.code).toBe('cancelled')
  })

  it('runs a guest session against a live listener with a proof derived from the pair key', async () => {
    const core = await import('@learning-hub/core')
    const db = await import('@learning-hub/db')
    const { createLanBridge } = await import('@/server/nearby/lan-bridge')
    const { createHostSession } = await import('@/server/nearby/session-runner')
    const { storePairKey, localDeviceId } = await import('@/server/nearby/pair-keys')
    pairDevice('dev-run', 'Runner phone')
    const pairKey = 'pair-passphrase-for-the-runner'
    storePairKey('key-dev-run', pairKey)

    // The peer computes the same proof from the same key: nothing about the session travels.
    const proof = core.deriveSessionProof({
      pairKey,
      localDeviceId: 'dev-run',
      peerDeviceId: localDeviceId(),
    })
    const hostSession = new core.SyncSession({
      id: proof.sessionId,
      peerId: 'pair-dev-run',
      transport: 'lan',
      role: 'host',
      recorder: { record: () => {} },
    })
    const host = createHostSession({
      session: hostSession,
      changeSet: db.backupAll(),
      executor: db.createMergeBackupExecutor(),
    })
    const held: { server?: InstanceType<typeof core.LanSessionServer> } = {}
    const bridge = createLanBridge((c) => held.server!.handleConnection(c))
    const port = await bridge.listen()
    held.server = new core.LanSessionServer({
      sessionId: proof.sessionId,
      sessionToken: proof.token,
      handlers: host.handlers,
      binder: bridge.binder,
    })
    held.server.start()
    try {
      const res = await post({ action: 'run', pairId: 'pair-dev-run', host: '127.0.0.1', port })
      const body = (await res.json()) as { ok: boolean; session: { state: string } }
      expect(res.status).toBe(200)
      expect(body.ok).toBe(true)
      expect(body.session.state).toBe('done')

      // The record outlives the process: it is a row now, not a ring entry (LSYN-002 rule 2).
      const listed = await H.GET(new Request(URL_BASE))
      const records = (await listed.json()) as {
        records: { id: string; state: string; summary?: { inserted: number } }[]
      }
      const record = records.records.find((entry) => entry.id === proof.sessionId)
      expect(record?.state).toBe('done')
      expect(record?.summary).toBeDefined()

      // The device list can say what the last exchange did, from the same records.
      const peersRoute = await import('@/server/handlers/nearby/peers/route')
      const peerList = await peersRoute.GET(new Request('http://localhost/api/nearby/peers'))
      const peersBody = (await peerList.json()) as {
        peers: { pairId: string; lastSession: { state: string } | null }[]
      }
      const peer = peersBody.peers.find((entry) => entry.pairId === 'pair-dev-run')
      expect(peer?.lastSession?.state).toBe('done')
    } finally {
      held.server.stop()
      await bridge.close()
    }
  })

  it('hosts a session and advertises the port the OS granted (serve action)', async () => {
    const { storePairKey } = await import('@/server/nearby/pair-keys')
    pairDevice('dev-serve', 'Host phone')
    storePairKey('key-dev-serve', 'pair-passphrase-for-the-host')
    const res = await post({ action: 'serve', pairId: 'pair-dev-serve', instanceName: 'host' })
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      port: number
      session: { id: string; role: string; state: string }
      discovery: { advertising: boolean }
    }
    expect(body.port).toBeGreaterThan(1024)
    expect(body.session.role).toBe('host')
    expect(body.discovery.advertising).toBe(true)

    // The sheet can see what this device is serving and on what port.
    const listed = await H.GET(new Request(URL_BASE))
    const state = (await listed.json()) as {
      hosting: { sessionId: string; peerLabel: string; port: number }[]
    }
    const entry = state.hosting.find((item) => item.sessionId === body.session.id)
    expect(entry?.port).toBe(body.port)
    expect(entry?.peerLabel).toBe('Host phone')
    const stop = await post({ action: 'stop', sessionId: body.session.id })
    expect(stop.status).toBe(200)
  })

  it('answers pair_key_unavailable when this process does not hold the pair key', async () => {
    pairDevice('dev-nokey', 'No key phone')
    const res = await post({
      action: 'run',
      pairId: 'pair-dev-nokey',
      host: '127.0.0.1',
      port: 4500,
    })
    expect(res.status).toBe(409)
  })

  it('refuses to dial a host outside the local network', async () => {
    const { storePairKey } = await import('@/server/nearby/pair-keys')
    pairDevice('dev-far', 'Far phone')
    storePairKey('key-dev-far', 'pair-passphrase-for-the-far-one')
    const res = await post({ action: 'run', pairId: 'pair-dev-far', host: '8.8.8.8', port: 4000 })
    expect(res.status).toBe(422)
  })

  it('answers peer_address_unknown when nothing was ever seen at that device', async () => {
    const { storePairKey } = await import('@/server/nearby/pair-keys')
    pairDevice('dev-noaddr', 'Nowhere phone')
    storePairKey('key-dev-noaddr', 'pair-passphrase-for-nowhere')
    const res = await post({ action: 'run', pairId: 'pair-dev-noaddr' })
    expect(res.status).toBe(409)
  })

  it('dials the address a past scan stored, and says plainly when nothing answers', async () => {
    const { storePairKey } = await import('@/server/nearby/pair-keys')
    const { discoveredPeersRepo } = await import('@learning-hub/db')
    const { SERVICE_TYPE } = await import('@learning-hub/core')
    pairDevice('dev-cached', 'Cached phone')
    storePairKey('key-dev-cached', 'pair-passphrase-for-the-cached-one')
    // A scan saw this device once; the address is a candidate, not a promise (DISC-005).
    discoveredPeersRepo.upsertDiscoveredPeer({
      instanceName: 'cached-phone',
      serviceType: SERVICE_TYPE,
      transport: 'lan',
      host: '127.0.0.1',
      port: 4599,
      txt: JSON.stringify({ did: 'dev-cached' }),
      firstSeen: Date.now() - 60_000,
      lastSeen: Date.now() - 30_000,
      state: 'resolved',
    })
    const res = await post({ action: 'run', pairId: 'pair-dev-cached' })
    const body = (await res.json()) as {
      ok: boolean
      error: { code: string } | null
      address: { source: string; port: number }
    }
    expect(res.status).toBe(200)
    expect(body.ok).toBe(false)
    expect(body.address).toEqual({ host: '127.0.0.1', port: 4599, source: 'cache' })
    expect(body.error?.code).toBe('network')
  })

  it('refuses a session with a peer whose advertised version cannot be met (DISC-054)', async () => {
    const { storePairKey } = await import('@/server/nearby/pair-keys')
    const { discoveredPeersRepo } = await import('@learning-hub/db')
    const { SERVICE_TYPE } = await import('@learning-hub/core')
    pairDevice('dev-old', 'Old phone')
    storePairKey('key-dev-old', 'pair-passphrase-for-the-old-one')
    discoveredPeersRepo.upsertDiscoveredPeer({
      instanceName: 'old-phone',
      serviceType: SERVICE_TYPE,
      transport: 'lan',
      host: '127.0.0.1',
      port: 4598,
      txt: JSON.stringify({ did: 'dev-old', version: 0 }),
      firstSeen: Date.now() - 60_000,
      lastSeen: Date.now() - 30_000,
      state: 'resolved',
    })
    const res = await post({ action: 'run', pairId: 'pair-dev-old' })
    expect(res.status).toBe(409)
    const body = (await res.json()) as { code?: string; detail?: { behind?: string } }
    expect(body.code).toBe('version_mismatch')
    expect(body.detail?.behind).toBe('remote')
  })

  it('closes the listener when the hosted session ends, without anyone pressing stop', async () => {
    const core = await import('@learning-hub/core')
    const db = await import('@learning-hub/db')
    const { storePairKey, localDeviceId } = await import('@/server/nearby/pair-keys')
    pairDevice('dev-host-close', 'Host that closes')
    const pairKey = 'pair-passphrase-for-closing'
    storePairKey('key-dev-host-close', pairKey)
    const served = await post({
      action: 'serve',
      pairId: 'pair-dev-host-close',
      instanceName: 'closer',
    })
    const hosted = (await served.json()) as {
      port: number
      session: { id: string }
      discovery?: { advertising: boolean; state: string }
    }
    const proof = core.deriveSessionProof({
      pairKey,
      localDeviceId: 'dev-host-close',
      peerDeviceId: localDeviceId(),
    })

    // A guest that is not this route: it pushes one change set and acknowledges it, which is what
    // drives the host session to done (LSYN-017 rule 5: that end closes the listener).
    const built = await core.buildSessionManifest(proof.sessionId, [
      new TextEncoder().encode(JSON.stringify(db.backupAll())),
    ])
    const headers = {
      [core.LAN_SESSION_ID_HEADER]: proof.sessionId,
      [core.LAN_SESSION_TOKEN_HEADER]: proof.token,
    }
    const base = `http://127.0.0.1:${hosted.port}`
    for (let index = 0; index < built.manifest.chunks.length; index++) {
      const res = await fetch(`${base}/sync/chunks/${index}`, {
        method: 'PUT',
        headers,
        body: built.payloads[index] as Uint8Array,
      })
      expect(res.ok).toBe(true)
    }
    const ack = await fetch(`${base}/sync/ack`, {
      method: 'POST',
      headers,
      body: JSON.stringify({ sessionId: proof.sessionId, manifest: built.manifest }),
    })
    expect(ack.ok).toBe(true)

    const listed = await H.GET(new Request(URL_BASE))
    const state = (await listed.json()) as { hosting: { sessionId: string }[] }
    expect(state.hosting.some((entry) => entry.sessionId === hosted.session.id)).toBe(false)

    // The port is closed, not just unlisted.
    await expect(fetch(`${base}/sync/session/manifest`, { headers })).rejects.toBeTruthy()
  })
})
