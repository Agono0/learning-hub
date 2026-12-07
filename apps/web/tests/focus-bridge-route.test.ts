import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  authStub,
  get,
  invitesStub,
  post,
  principalsStub,
  requirePrincipal,
  reviewServiceStub,
} from './helpers/route-stubs'

const repo = vi.hoisted(() => ({
  getOrCreateFocusBridge: vi.fn(),
  rotateFocusBridgeToken: vi.fn(),
  recordFocusBridgeHeartbeat: vi.fn(),
}))
vi.mock('@learning-hub/db/repos/invites', () => invitesStub())
vi.mock('@learning-hub/db/repos/principals', () => principalsStub())
vi.mock('@learning-hub/db/review-service', () => reviewServiceStub())
vi.mock('@/lib/auth', () => authStub)

vi.mock('@learning-hub/db/repos/focus-lock', () => repo)

import { GET, POST } from '@/server/handlers/focus/bridge/route'

const bridge = { pairingToken: 'tok-1', lastHeartbeatAt: '2026-12-07T00:00:00Z', extensionId: 'ext' }

describe('/api/focus/bridge', () => {
  beforeEach(() => vi.clearAllMocks())

  it('GET needs content.read and returns the pairing token with the loopback port', async () => {
    repo.getOrCreateFocusBridge.mockReturnValue(bridge)
    const res = await GET(get('/api/focus/bridge'), {})
    expect(requirePrincipal.mock.calls[0]![1]).toEqual({ capability: 'content.read' })
    expect(await res.json()).toEqual({ ok: true, ...bridge, loopbackPort: 47615 })
  })

  it('POST rotate needs study.state and returns the NEW token without the extension id', async () => {
    repo.rotateFocusBridgeToken.mockReturnValue({ ...bridge, pairingToken: 'tok-2' })
    const res = await POST(post('/api/focus/bridge', { action: 'rotate' }), {})
    expect(requirePrincipal.mock.calls[0]![1]).toEqual({ capability: 'study.state' })
    const body = await res.json()
    expect(body.pairingToken).toBe('tok-2')
    expect(body).not.toHaveProperty('extensionId')
  })

  it('POST heartbeat records the extension id and does not rotate', async () => {
    const res = await POST(post('/api/focus/bridge', { action: 'heartbeat', extensionId: 'abc' }), {})
    expect(repo.recordFocusBridgeHeartbeat).toHaveBeenCalledWith('abc')
    expect(repo.rotateFocusBridgeToken).not.toHaveBeenCalled()
    expect(await res.json()).toEqual({ ok: true })
  })

  it('POST refuses an unknown action with 400 and changes nothing', async () => {
    const res = await POST(post('/api/focus/bridge', { action: 'reveal' }), {})
    expect(res.status).toBe(400)
    expect(repo.rotateFocusBridgeToken).not.toHaveBeenCalled()
    expect(repo.recordFocusBridgeHeartbeat).not.toHaveBeenCalled()
  })
})
