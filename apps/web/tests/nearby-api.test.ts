/**
 * /api/nearby/pairing and /api/nearby/peers (spec 26-local-sync DISC-031/032/034/035).
 *
 * The server owns the pairing rules: the code lives only in memory, expires after two minutes,
 * survives five wrong entries, and confirms once. Peers list, rename locally, and revoke
 * without touching anything else.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-nearby-api-')), 't.db')

import { ownerHeaders } from './helpers/principal'

/** A request carrying the paired owner's session: the nearby routes resolve a real principal. */
function ownerRequest(url: string, init: RequestInit = {}): Request {
  return new Request(url, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })
}

type Handlers = {
  pairing: typeof import('@/server/handlers/nearby/pairing/route')
  peers: typeof import('@/server/handlers/nearby/peers/route')
}
let H: Handlers

const URL_BASE = 'http://localhost/api/nearby'

beforeAll(async () => {
  H = {
    pairing: await import('@/server/handlers/nearby/pairing/route'),
    peers: await import('@/server/handlers/nearby/peers/route'),
  }
})

afterEach(() => {
  vi.useRealTimers()
})

function post(body: unknown) {
  return H.pairing.POST(
    ownerRequest(`${URL_BASE}/pairing`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(body),
    }),
  )
}

async function startSession() {
  const res = await post({ action: 'start' })
  expect(res.status).toBe(200)
  const body = (await res.json()) as {
    session: { sessionId: string; code: string; expiresAt: number; attemptsRemaining: number }
  }
  return body.session
}

describe('POST /api/nearby/pairing', () => {
  it('starts a session with a dashed 8-character code and a two minute window', async () => {
    const session = await startSession()
    expect(session.code).toMatch(/^[2-9A-HJ-NP-Z]{4}-[2-9A-HJ-NP-Z]{4}$/)
    expect(session.attemptsRemaining).toBe(5)
    expect(session.expiresAt).toBeGreaterThan(Date.now())
    expect(session.expiresAt).toBeLessThanOrEqual(Date.now() + 120_000)
  })

  it('confirms the code once and writes the pair', async () => {
    const session = await startSession()
    const res = await post({
      action: 'confirm',
      sessionId: session.sessionId,
      code: session.code,
      peerDeviceId: 'device-confirm-1',
      peerName: 'Hallway tablet',
    })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { ok: boolean; peer: { pairId: string; keyRef?: string } }
    expect(body.ok).toBe(true)
    expect(body.peer.pairId).toBeTruthy()
    // The key reference never comes back to the client.
    expect(body.peer.keyRef).toBeUndefined()

    const list = (await (await H.peers.GET(ownerRequest(`${URL_BASE}/peers`))).json()) as {
      peers: { deviceId: string; displayName: string; active: boolean; label: string }[]
    }
    const peer = list.peers.find((p) => p.deviceId === 'device-confirm-1')
    expect(peer?.displayName).toBe('Hallway tablet')
    expect(peer?.active).toBe(true)
    expect(peer?.label).toBe('Hallway tablet')

    // The session is spent: the same id cannot confirm again.
    const again = await post({
      action: 'confirm',
      sessionId: session.sessionId,
      code: session.code,
      peerDeviceId: 'device-confirm-1',
      peerName: 'Hallway tablet',
    })
    expect(again.status).toBe(404)
  })

  it('counts wrong entries and locks after five, server side', async () => {
    const session = await startSession()
    for (let attempt = 1; attempt <= 4; attempt += 1) {
      const res = await post({
        action: 'confirm',
        sessionId: session.sessionId,
        code: 'ZZZZ-9999',
        peerDeviceId: 'device-lock',
        peerName: 'Attic box',
      })
      expect(res.status).toBe(422)
      const body = (await res.json()) as {
        detail: {
          reason: string
          session: { attemptsRemaining: number }
          guidance: { retry: string; fallback: string | null; copyKey: string }
          retryable: boolean
        }
      }
      expect(body.detail.reason).toBe('mismatch')
      expect(body.detail.session.attemptsRemaining).toBe(5 - attempt)
      // DISC-036: the failure carries its next action, so the client does not invent one.
      expect(body.detail.guidance.retry).toBe('same_code')
      expect(body.detail.guidance.copyKey).toBe('pairing.failed.mismatch')
      expect(body.detail.retryable).toBe(true)
    }
    const locked = await post({
      action: 'confirm',
      sessionId: session.sessionId,
      code: 'ZZZZ-9999',
      peerDeviceId: 'device-lock',
      peerName: 'Attic box',
    })
    expect(locked.status).toBe(429)
    const lockedBody = (await locked.json()) as {
      detail: { reason: string; guidance: { retry: string; fallback: string | null } }
    }
    expect(lockedBody.detail.reason).toBe('locked')
    // A locked entry needs a fresh code and has nowhere else to send the user.
    expect(lockedBody.detail.guidance.retry).toBe('new_code')
    expect(lockedBody.detail.guidance.fallback).toBeNull()

    // The locked session is gone, so even the right code cannot rescue it.
    const late = await post({
      action: 'confirm',
      sessionId: session.sessionId,
      code: session.code,
      peerDeviceId: 'device-lock',
      peerName: 'Attic box',
    })
    expect(late.status).toBe(404)
  })

  it('expires the code after 120 seconds', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-12-01T09:00:00.000Z'))
    const session = await startSession()
    vi.setSystemTime(new Date('2026-12-01T09:02:01.000Z'))
    const res = await post({
      action: 'confirm',
      sessionId: session.sessionId,
      code: session.code,
      peerDeviceId: 'device-late',
      peerName: 'Late phone',
    })
    expect(res.status).toBe(410)
    const expiredBody = (await res.json()) as {
      detail: { reason: string; guidance: { retry: string; fallback: string | null } }
    }
    expect(expiredBody.detail.reason).toBe('expired')
    // An expired code is replaced, and the sheet can offer the QR path instead of retyping.
    expect(expiredBody.detail.guidance.retry).toBe('new_code')
    expect(expiredBody.detail.guidance.fallback).toBe('qr')
  })

  it('reports the open session and drops it on cancel', async () => {
    const session = await startSession()
    const open = (await (await H.pairing.GET(ownerRequest(`${URL_BASE}/pairing`))).json()) as {
      session: { sessionId: string; code: string | null } | null
    }
    expect(open.session?.sessionId).toBe(session.sessionId)
    expect(open.session?.code).toBe(session.code)

    const cancelled = await post({ action: 'cancel', sessionId: session.sessionId })
    expect(cancelled.status).toBe(200)
    const after = (await (await H.pairing.GET(ownerRequest(`${URL_BASE}/pairing`))).json()) as {
      session: unknown
    }
    expect(after.session).toBeNull()
  })

  it('rejects an unknown session', async () => {
    const res = await post({
      action: 'confirm',
      sessionId: 'pair-does-not-exist',
      code: 'ABCD-2345',
      peerDeviceId: 'x',
      peerName: 'x',
    })
    expect(res.status).toBe(404)
  })
})

describe('/api/nearby/peers', () => {
  async function pairDevice(deviceId: string, name: string) {
    const session = await startSession()
    const res = await post({
      action: 'confirm',
      sessionId: session.sessionId,
      code: session.code,
      peerDeviceId: deviceId,
      peerName: name,
    })
    expect(res.status).toBe(200)
    return ((await res.json()) as { peer: { pairId: string } }).peer
  }

  it('renames a peer locally', async () => {
    const peer = await pairDevice('device-rename', 'Bedroom speaker')
    const res = await H.peers.PATCH(
      ownerRequest(`${URL_BASE}/peers`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ pairId: peer.pairId, alias: 'Nightstand' }),
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { peers: { pairId: string; label: string; alias: string }[] }
    const row = body.peers.find((p) => p.pairId === peer.pairId)
    expect(row?.alias).toBe('Nightstand')
    expect(row?.label).toBe('Nightstand')
  })

  it('refuses to rename an unknown peer', async () => {
    const res = await H.peers.PATCH(
      ownerRequest(`${URL_BASE}/peers`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ pairId: 'pair-nope', alias: 'x' }),
      }),
    )
    expect(res.status).toBe(404)
  })

  it('revokes a pair and keeps the row for the record', async () => {
    const peer = await pairDevice('device-revoke', 'Garage display')
    const res = await H.peers.DELETE(
      ownerRequest(`${URL_BASE}/peers?pairId=${encodeURIComponent(peer.pairId)}`),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      peers: { pairId: string; active: boolean; revokedAt: number | null }[]
    }
    const row = body.peers.find((p) => p.pairId === peer.pairId)
    expect(row?.active).toBe(false)
    expect(row?.revokedAt).toBeGreaterThan(0)

    const missing = await H.peers.DELETE(ownerRequest(`${URL_BASE}/peers?pairId=pair-nope`))
    expect(missing.status).toBe(404)
    const noId = await H.peers.DELETE(ownerRequest(`${URL_BASE}/peers`))
    expect(noId.status).toBe(400)
  })

  it('lists revoked pairs after active ones', async () => {
    const res = await H.peers.GET(ownerRequest(`${URL_BASE}/peers`))
    const body = (await res.json()) as { peers: { active: boolean }[] }
    const firstRevoked = body.peers.findIndex((p) => !p.active)
    if (firstRevoked !== -1) {
      expect(body.peers.slice(firstRevoked).every((p) => !p.active)).toBe(true)
    }
  })
})

describe('PATCH /api/nearby/peers sync mode (LSYN-026)', () => {
  it('stores the mode per pair and reports it back in the list', async () => {
    const started = await post({ action: 'start' })
    const session = (await started.json()) as { session: { sessionId: string; code: string } }
    const confirmed = await post({
      action: 'confirm',
      sessionId: session.session.sessionId,
      code: session.session.code,
      peerDeviceId: 'device-mode',
      peerName: 'Kitchen laptop',
    })
    expect(confirmed.status).toBe(200)
    const pair = (await confirmed.json()) as { peer: { pairId: string } }

    const patched = await H.peers.PATCH(
      ownerRequest(`${URL_BASE}/peers`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ pairId: pair.peer.pairId, syncMode: 'on_meeting' }),
      }),
    )
    expect(patched.status).toBe(200)
    const body = (await patched.json()) as { peers: { pairId: string; syncMode: string }[] }
    expect(body.peers.find((peer) => peer.pairId === pair.peer.pairId)?.syncMode).toBe('on_meeting')

    // A fresh read keeps it: the mode is stored, not a one-off echo.
    const list = (await (await H.peers.GET(ownerRequest(`${URL_BASE}/peers`))).json()) as {
      peers: { pairId: string; syncMode: string }[]
    }
    expect(list.peers.find((peer) => peer.pairId === pair.peer.pairId)?.syncMode).toBe('on_meeting')
  })

  it('refuses a mode it does not know', async () => {
    // Signed in on purpose: an anonymous request is refused before the body is read, so the
    // refusal this test is about can only be seen with a principal.
    const res = await H.peers.PATCH(
      ownerRequest(`${URL_BASE}/peers`, {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ pairId: 'pair-anything', syncMode: 'whenever' }),
      }),
    )
    expect(res.status).toBe(400)
  })
})
