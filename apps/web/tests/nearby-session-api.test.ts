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
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-nearby-session-')), 't.db')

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

  it('runs a guest session against a live listener and finishes done (run action)', async () => {
    const core = await import('@learning-hub/core')
    const db = await import('@learning-hub/db')
    const { createLanBridge } = await import('@/server/nearby/lan-bridge')
    const { createHostSession } = await import('@/server/nearby/session-runner')
    pairDevice('dev-run', 'Runner phone')
    const guest = await (async () => {
      const res = await post({ action: 'start', pairId: 'pair-dev-run', role: 'guest' })
      return ((await res.json()) as { session: { id: string } }).session
    })()
    const token = 'run-token-0123456789abcdef'
    const hostSession = new core.SyncSession({
      id: guest.id,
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
      sessionId: guest.id,
      sessionToken: token,
      handlers: host.handlers,
      binder: bridge.binder,
    })
    held.server.start()
    try {
      const res = await post({ action: 'run', sessionId: guest.id, host: '127.0.0.1', port, token })
      const body = (await res.json()) as { ok: boolean; session: { state: string } }
      expect(body.ok).toBe(true)
      expect(body.session.state).toBe('done')
    } finally {
      held.server.stop()
      await bridge.close()
    }
  })

  it('refuses to dial a host outside the local network', async () => {
    pairDevice('dev-far', 'Far phone')
    const res = await post({ action: 'start', pairId: 'pair-dev-far', role: 'guest' })
    const { session } = (await res.json()) as { session: { id: string } }
    const run = await post({
      action: 'run',
      sessionId: session.id,
      host: '8.8.8.8',
      port: 4000,
      token: 'far-token-0123456789abcdef',
    })
    expect(run.status).toBe(422)
  })
})
