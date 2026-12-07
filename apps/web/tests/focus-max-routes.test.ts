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
  extendMaxFocusSession: vi.fn(),
  listMaxFocusExits: vi.fn(() => ['exit']),
  listMaxFocusSessions: vi.fn(() => ['session']),
}))
vi.mock('@learning-hub/db/repos/invites', () => invitesStub())
vi.mock('@learning-hub/db/repos/principals', () => principalsStub())
vi.mock('@learning-hub/db/review-service', () => reviewServiceStub())
vi.mock('@/lib/auth', () => authStub)

vi.mock('@learning-hub/db/repos/focus-lock', () => repo)

import { POST as extend } from '@/server/handlers/focus/max/extend/route'
import { GET as history } from '@/server/handlers/focus/max/history/route'

describe('POST /api/focus/max/extend', () => {
  beforeEach(() => vi.clearAllMocks())

  it('needs study.state and returns the session and lock', async () => {
    repo.extendMaxFocusSession.mockReturnValue({ session: { id: 1 }, lock: { on: true } })
    const res = await extend(post('/api/focus/max/extend', { extraMinutes: 15 }), {})
    expect(requirePrincipal.mock.calls[0]![1]).toEqual({ capability: 'study.state' })
    expect(repo.extendMaxFocusSession).toHaveBeenCalledWith(15)
    expect(await res.json()).toEqual({ ok: true, session: { id: 1 }, lock: { on: true } })
  })

  it('no active session or a pending exit is a 409 conflict, other failures are 400', async () => {
    for (const message of ['No active Max Focus session', 'An exit is pending']) {
      repo.extendMaxFocusSession.mockImplementationOnce(() => {
        throw new Error(message)
      })
      const res = await extend(post('/api/focus/max/extend', { extraMinutes: 5 }), {})
      expect(res.status).toBe(409)
    }
    repo.extendMaxFocusSession.mockImplementationOnce(() => {
      throw new Error('cap reached')
    })
    expect((await extend(post('/api/focus/max/extend', { extraMinutes: 5 }), {})).status).toBe(400)
  })

  it('refuses a body without extraMinutes before extending', async () => {
    expect((await extend(post('/api/focus/max/extend', {}), {})).status).toBe(400)
    expect(repo.extendMaxFocusSession).not.toHaveBeenCalled()
  })
})

describe('GET /api/focus/max/history', () => {
  beforeEach(() => vi.clearAllMocks())

  it('needs content.read and reads sessions and exits with the default limit 20', async () => {
    const res = await history(get('/api/focus/max/history'), {})
    expect(requirePrincipal.mock.calls[0]![1]).toEqual({ capability: 'content.read' })
    expect(repo.listMaxFocusSessions).toHaveBeenCalledWith({ limit: 20 })
    expect(repo.listMaxFocusExits).toHaveBeenCalledWith({ limit: 20 })
    expect(await res.json()).toEqual({ ok: true, sessions: ['session'], exits: ['exit'] })
  })

  it('passes ?limit through and refuses 0 and 101', async () => {
    await history(get('/api/focus/max/history?limit=50'), {})
    expect(repo.listMaxFocusSessions).toHaveBeenCalledWith({ limit: 50 })
    expect((await history(get('/api/focus/max/history?limit=0'), {})).status).toBe(400)
    expect((await history(get('/api/focus/max/history?limit=101'), {})).status).toBe(400)
  })
})
