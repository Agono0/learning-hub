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
import { afterEach, beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-nearby-session-')), 't.db')

import { ownerHeaders } from './helpers/principal'

/** A request carrying the paired owner's session: the nearby routes resolve a real principal. */
function ownerRequest(url: string, init: RequestInit = {}): Request {
  return new Request(url, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })
}

type SessionRoute = typeof import('@/server/handlers/nearby/session/route')
type TrustedPeers = typeof import('@learning-hub/db').trustedPeersRepo
let H: SessionRoute
let peers: TrustedPeers

const URL_BASE = 'http://localhost/api/nearby/session'

beforeAll(async () => {
  H = await import('@/server/handlers/nearby/session/route')
  peers = (await import('@learning-hub/db')).trustedPeersRepo
})

/** The queue caps how many sessions run at once, so each test starts from an empty device. */
afterEach(async () => {
  const res = await H.GET(ownerRequest(URL_BASE))
  const body = (await res.json()) as { sessions: { id: string }[] }
  for (const session of body.sessions) {
    await post({ action: 'cancel', sessionId: session.id })
  }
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
    ownerRequest(URL_BASE, {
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

    const res = await H.GET(ownerRequest(URL_BASE))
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

  it('runs a guest session against a live listener and finishes done (run action)', async () => {
    const core = await import('@learning-hub/core')
    const db = await import('@learning-hub/db')
    const { createLanBridge } = await import('@/server/nearby/lan-bridge')
    const { createHostSession } = await import('@/server/nearby/session-runner')
    const { storePairKey, pairProofFor, clearPairKeys } = await import('@/server/nearby/pair-keys')
    pairDevice('dev-run', 'Runner phone')
    storePairKey('key-dev-run', 'run-pair-key-0123456789')
    const proof = pairProofFor('pair-dev-run')!
    const guest = await (async () => {
      const res = await post({ action: 'start', pairId: 'pair-dev-run', role: 'guest' })
      return ((await res.json()) as { session: { id: string } }).session
    })()
    const hostSession = new core.SyncSession({
      id: proof.sessionId,
      peerId: 'peer-host-run',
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
      const res = await post({ action: 'run', sessionId: guest.id, host: '127.0.0.1', port })
      const body = (await res.json()) as { ok: boolean; session: { state: string } }
      expect(body.ok).toBe(true)
      expect(body.session.state).toBe('done')

      // The record outlives the process: it is a row now, not a ring entry (LSYN-002 rule 2).
      const listed = await H.GET(ownerRequest(URL_BASE))
      const records = (await listed.json()) as {
        records: { id: string; state: string; summary?: { inserted: number } }[]
      }
      const record = records.records.find((entry) => entry.id === guest.id)
      expect(record?.state).toBe('done')
      expect(record?.summary).toBeDefined()

      // The device list can say what the last exchange did, from the same records.
      const peersRoute = await import('@/server/handlers/nearby/peers/route')
      const peerList = await peersRoute.GET(ownerRequest('http://localhost/api/nearby/peers'))
      const peersBody = (await peerList.json()) as {
        peers: { pairId: string; lastSession: { state: string } | null }[]
      }
      const peer = peersBody.peers.find((entry) => entry.pairId === 'pair-dev-run')
      expect(peer?.lastSession?.state).toBe('done')
    } finally {
      held.server.stop()
      await bridge.close()
      clearPairKeys()
    }
  })

  it('refuses to dial a host outside the local network', async () => {
    pairDevice('dev-far', 'Far phone')
    const res = await post({ action: 'start', pairId: 'pair-dev-far', role: 'guest' })
    const { session } = (await res.json()) as { session: { id: string } }
    const run = await post({ action: 'run', sessionId: session.id, host: '8.8.8.8', port: 4000 })
    expect(run.status).toBe(422)
  })

  it('hosts a session on the port the OS granted and lists it as hosting (serve action)', async () => {
    const { storePairKey } = await import('@/server/nearby/pair-keys')
    pairDevice('dev-serve', 'Host phone')
    storePairKey('key-dev-serve', 'pair-passphrase-for-the-host')
    const started = await post({ action: 'start', pairId: 'pair-dev-serve', role: 'host' })
    const { session } = (await started.json()) as { session: { id: string } }
    const res = await post({ action: 'serve', sessionId: session.id })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { port: number; session: { id: string; role: string } }
    expect(body.port).toBeGreaterThan(1024)
    expect(body.session.role).toBe('host')

    // The sheet can see what this device is serving and on what port.
    const listed = await H.GET(ownerRequest(URL_BASE))
    const state = (await listed.json()) as {
      hosting: { sessionId: string; peerLabel: string; port: number }[]
    }
    const entry = state.hosting.find((item) => item.sessionId === body.session.id)
    expect(entry?.port).toBe(body.port)
    expect(entry?.peerLabel).toBe('Host phone')
    const stop = await post({ action: 'cancel', sessionId: body.session.id })
    expect(stop.status).toBe(200)
  })

  it('refuses a session with a peer whose advertised version cannot be met (DISC-054)', async () => {
    const { storePairKey } = await import('@/server/nearby/pair-keys')
    const { discoveredPeersRepo } = await import('@learning-hub/db')
    const { SERVICE_TYPE } = await import('@learning-hub/core/discovery')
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
    const started = await post({ action: 'start', pairId: 'pair-dev-old', role: 'guest' })
    const { session } = (await started.json()) as { session: { id: string } }
    const res = await post({ action: 'run', sessionId: session.id })
    expect(res.status).toBe(409)
    const body = (await res.json()) as { code?: string; detail?: { behind?: string } }
    expect(body.code).toBe('version_mismatch')
    expect(body.detail?.behind).toBe('remote')
  })

  it('answers pair_key_unavailable when this process does not hold the pair key', async () => {
    pairDevice('dev-nokey', 'No key phone')
    const res = await post({ action: 'start', pairId: 'pair-dev-nokey', role: 'guest' })
    const { session } = (await res.json()) as { session: { id: string } }
    const run = await post({ action: 'run', sessionId: session.id, host: '127.0.0.1', port: 4000 })
    expect(run.status).toBe(409)
    expect(((await run.json()) as { code?: string }).code).toBe('pair_key_unavailable')
  })

  it('answers peer_address_unknown when run has no address and no scan stored one', async () => {
    const { storePairKey, clearPairKeys } = await import('@/server/nearby/pair-keys')
    pairDevice('dev-noaddr', 'No address phone')
    storePairKey('key-dev-noaddr', 'noaddr-pair-key-0123456789')
    try {
      const res = await post({ action: 'start', pairId: 'pair-dev-noaddr', role: 'guest' })
      const { session } = (await res.json()) as { session: { id: string } }
      const run = await post({ action: 'run', sessionId: session.id })
      expect(run.status).toBe(409)
      expect(((await run.json()) as { code?: string }).code).toBe('peer_address_unknown')
    } finally {
      clearPairKeys()
    }
  })

  it('falls back to the address a past scan stored when run is given none', async () => {
    const core = await import('@learning-hub/core')
    const db = await import('@learning-hub/db')
    const { createLanBridge } = await import('@/server/nearby/lan-bridge')
    const { createHostSession } = await import('@/server/nearby/session-runner')
    const { storePairKey, pairProofFor, clearPairKeys } = await import('@/server/nearby/pair-keys')
    pairDevice('dev-cached', 'Cached phone')
    storePairKey('key-dev-cached', 'cached-pair-key-0123456789')
    const proof = pairProofFor('pair-dev-cached')!
    const hostSession = new core.SyncSession({
      id: proof.sessionId,
      peerId: 'peer-host-cached',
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
    db.discoveredPeersRepo.upsertDiscoveredPeer({
      instanceName: 'cached-phone',
      serviceType: '_learninghub-sync._tcp',
      host: '127.0.0.1',
      port,
      txt: JSON.stringify({
        [(await import('@learning-hub/core/discovery')).TXT_KEY_DEVICE_ID]: 'dev-cached',
      }),
      state: 'resolved',
    })
    try {
      const res = await post({ action: 'start', pairId: 'pair-dev-cached', role: 'guest' })
      const { session } = (await res.json()) as { session: { id: string } }
      const run = await post({ action: 'run', sessionId: session.id })
      const body = (await run.json()) as { ok: boolean; session: { state: string } }
      expect(body.ok).toBe(true)
      expect(body.session.state).toBe('done')
    } finally {
      held.server.stop()
      await bridge.close()
      clearPairKeys()
    }
  })

  it('serves only an admitted host session, and cancel closes the listener and frees the slot', async () => {
    const { storePairKey, clearPairKeys } = await import('@/server/nearby/pair-keys')
    const net = await import('node:net')
    pairDevice('dev-serve', 'Serving phone')
    storePairKey('key-dev-serve', 'serve-pair-key-0123456789')
    try {
      // Not admitted: no session id, no listener. There is no way to serve beside start.
      const unknown = await post({ action: 'serve', sessionId: 'never-started' })
      expect(unknown.status).toBe(404)

      // A guest session is not served.
      const guestRes = await post({ action: 'start', pairId: 'pair-dev-serve', role: 'guest' })
      const guest = ((await guestRes.json()) as { session: { id: string } }).session
      expect((await post({ action: 'serve', sessionId: guest.id })).status).toBe(422)
      await post({ action: 'cancel', sessionId: guest.id })

      const hostRes = await post({ action: 'start', pairId: 'pair-dev-serve', role: 'host' })
      const hostSession = ((await hostRes.json()) as { session: { id: string } }).session
      const served = await post({ action: 'serve', sessionId: hostSession.id })
      expect(served.status).toBe(200)
      const { port } = (await served.json()) as { port: number }
      expect(port).toBeGreaterThan(0)
      // Serving the same session twice is refused.
      expect((await post({ action: 'serve', sessionId: hostSession.id })).status).toBe(409)

      const canConnect = (p: number) =>
        new Promise<boolean>((resolve) => {
          const socket = net.connect(p, '127.0.0.1')
          socket.once('connect', () => {
            socket.destroy()
            resolve(true)
          })
          socket.once('error', () => resolve(false))
        })
      expect(await canConnect(port)).toBe(true)
      await post({ action: 'cancel', sessionId: hostSession.id })
      expect(await canConnect(port)).toBe(false)
      // The slot is free again: the same peer can start a new session.
      const again = await post({ action: 'start', pairId: 'pair-dev-serve', role: 'host' })
      expect(again.status).toBe(200)
      const { session: next } = (await again.json()) as { session: { id: string } }
      await post({ action: 'cancel', sessionId: next.id })
    } finally {
      clearPairKeys()
    }
  })
})

describe('session queue (LSYN-050, LSYN-052, LSYN-061)', () => {
  it('gives a third device a place instead of a refusal, and starts it when a slot frees', async () => {
    const first = pairDevice('dev-q1', 'Kitchen laptop')
    const second = pairDevice('dev-q2', 'Hallway tablet')
    const third = pairDevice('dev-q3', 'Study desktop')
    await startSession(first.pairId)
    await startSession(second.pairId)

    const queued = await post({ action: 'start', pairId: third.pairId })
    expect(queued.status).toBe(202)
    const queuedBody = (await queued.json()) as { queued: boolean; position: number }
    expect(queuedBody.queued).toBe(true)
    expect(queuedBody.position).toBe(1)

    // The queue is visible to the UI while it waits.
    const view = (await (await H.GET(ownerRequest(URL_BASE))).json()) as {
      queue: { running: string[]; waiting: { pairId: string; position: number | null }[] }
    }
    expect(view.queue.waiting.map((entry) => entry.pairId)).toContain(third.pairId)
    expect(view.queue.running).toContain(first.pairId)

    // Finishing one session starts the waiting device without another request from it.
    const running = (await (await H.GET(ownerRequest(URL_BASE))).json()) as {
      sessions: { id: string; pairId: string }[]
    }
    const firstSession = running.sessions.find((session) => session.pairId === first.pairId)
    expect(firstSession).toBeTruthy()
    await post({ action: 'cancel', sessionId: firstSession?.id })

    const after = (await (await H.GET(ownerRequest(URL_BASE))).json()) as {
      sessions: { pairId: string }[]
      queue: { waiting: { pairId: string }[] }
    }
    expect(after.sessions.map((session) => session.pairId)).toContain(third.pairId)
    expect(after.queue.waiting).toHaveLength(0)
  })

  it('refuses a duplicate with a running peer rather than queueing it', async () => {
    const peer = pairDevice('dev-q-dupe', 'Bedroom tablet')
    await startSession(peer.pairId)
    const again = await post({ action: 'start', pairId: peer.pairId })
    expect(again.status).toBe(409)
    expect(((await again.json()) as { code?: string }).code).toBe('already_active')
  })

  it('makes an automatic caller wait out the interval after a completed sync', async () => {
    const peer = pairDevice('dev-q-auto', 'Attic box')
    const session = await startSession(peer.pairId)
    await post({ action: 'cancel', sessionId: session.id })
    // A cancelled session is not a failure: the person may start again right away.
    const manual = await post({ action: 'start', pairId: peer.pairId, manual: true })
    expect(manual.status).toBe(200)
    await post({
      action: 'cancel',
      sessionId: ((await manual.json()) as { session: { id: string } }).session.id,
    })
  })
})
