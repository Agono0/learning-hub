import { beforeEach, describe, expect, it, vi } from 'vitest'
import {
  authStub,
  get,
  invitesStub,
  principalsStub,
  requirePrincipal,
  reviewServiceStub,
} from './helpers/route-stubs'

const timeline = vi.hoisted(() => ({ getActivityTimeline: vi.fn(() => [{ kind: 'review' }]) }))
const engines = vi.hoisted(() => ({ ensureEnginesLoaded: vi.fn() }))
vi.mock('@learning-hub/db/repos/invites', () => invitesStub())
vi.mock('@learning-hub/db/repos/principals', () => principalsStub())
vi.mock('@learning-hub/db/review-service', () => reviewServiceStub())
vi.mock('@/lib/auth', () => authStub)
vi.mock('@learning-hub/db/repos/timeline', () => timeline)
vi.mock('@/server/engine', () => engines)

import { GET } from '@/server/handlers/timeline/route'

describe('GET /api/timeline', () => {
  beforeEach(() => {
    requirePrincipal.mockClear()
    timeline.getActivityTimeline.mockClear()
    engines.ensureEnginesLoaded.mockClear()
  })

  it('asks for content.read before it reads anything', async () => {
    await GET(get('/api/timeline'), {})
    expect(requirePrincipal.mock.calls[0]![1]).toEqual({ capability: 'content.read' })
  })

  it('does not touch the ledgers when the principal check refuses', async () => {
    const { ApiError } = await import('@/lib/api')
    requirePrincipal.mockImplementationOnce(() => {
      throw new ApiError(403, 'forbidden')
    })
    const res = await GET(get('/api/timeline'), {})
    expect(res.status).toBe(403)
    expect(timeline.getActivityTimeline).not.toHaveBeenCalled()
    expect(engines.ensureEnginesLoaded).not.toHaveBeenCalled()
  })

  it('boots the engines, then returns the entries for the default 14 days', async () => {
    const res = await GET(get('/api/timeline'), {})
    expect(engines.ensureEnginesLoaded).toHaveBeenCalledTimes(1)
    expect(timeline.getActivityTimeline).toHaveBeenCalledWith(14)
    expect(await res.json()).toEqual({ ok: true, entries: [{ kind: 'review' }] })
  })

  it('clamps ?days to 1..31 and falls back on junk', async () => {
    const days = async (q: string) => {
      timeline.getActivityTimeline.mockClear()
      await GET(get(`/api/timeline${q}`), {})
      return (timeline.getActivityTimeline.mock.calls[0] as unknown as [number])[0]
    }
    expect(await days('?days=500')).toBe(31)
    expect(await days('?days=0')).toBe(1)
    expect(await days('?days=-5')).toBe(1)
    expect(await days('?days=7')).toBe(7)
    expect(await days('?days=abc')).toBe(14)
  })
})
