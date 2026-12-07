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

const repo = vi.hoisted(() => ({ deletePushSubscription: vi.fn(), savePushSubscription: vi.fn() }))
vi.mock('@learning-hub/db/repos/invites', () => invitesStub())
vi.mock('@learning-hub/db/repos/principals', () => principalsStub())
vi.mock('@learning-hub/db/review-service', () => reviewServiceStub())
vi.mock('@/lib/auth', () => authStub)

vi.mock('@learning-hub/db/repos/reminders', () => repo)

import { DELETE, GET, POST } from '@/server/handlers/push/route'

const sub = { endpoint: 'https://push.example/abc', keys: { p256dh: 'k', auth: 'a' } }

describe('/api/push', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    delete process.env.VAPID_PUBLIC_KEY
  })

  it('every method needs push.manage', async () => {
    await GET(get('/api/push'), {})
    await POST(post('/api/push', sub), {})
    await DELETE(get('/api/push?endpoint=x', { method: 'DELETE' }), {})
    expect(requirePrincipal.mock.calls.map((c) => c[1]?.capability)).toEqual([
      'push.manage',
      'push.manage',
      'push.manage',
    ])
  })

  it('GET returns the public key, null when unset, and never the private key', async () => {
    process.env.VAPID_PRIVATE_KEY = 'secret'
    expect((await (await GET(get('/api/push'), {})).json()).vapidPublicKey).toBeNull()
    process.env.VAPID_PUBLIC_KEY = 'pub'
    const body = await (await GET(get('/api/push'), {})).json()
    expect(body.vapidPublicKey).toBe('pub')
    expect(JSON.stringify(body)).not.toContain('secret')
    delete process.env.VAPID_PRIVATE_KEY
  })

  it('POST stores only endpoint and keys', async () => {
    await POST(post('/api/push', { ...sub, extra: 'ignored' }), {})
    expect(repo.savePushSubscription).toHaveBeenCalledWith(sub)
  })

  it('POST refuses a non-URL endpoint and missing keys', async () => {
    expect((await POST(post('/api/push', { ...sub, endpoint: 'nope' }), {})).status).toBe(400)
    expect((await POST(post('/api/push', { endpoint: sub.endpoint }), {})).status).toBe(400)
    expect(repo.savePushSubscription).not.toHaveBeenCalled()
  })

  it('DELETE needs ?endpoint= and reports whether one was removed', async () => {
    expect((await DELETE(get('/api/push', { method: 'DELETE' }), {})).status).toBe(400)
    repo.deletePushSubscription.mockReturnValue(true)
    const res = await DELETE(get('/api/push?endpoint=https%3A%2F%2Fp.example%2F1', { method: 'DELETE' }), {})
    expect(repo.deletePushSubscription).toHaveBeenCalledWith('https://p.example/1')
    expect(await res.json()).toEqual({ ok: true, removed: true })
  })
})
