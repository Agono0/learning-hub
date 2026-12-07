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

const quests = vi.hoisted(() => ({ evaluateAndUnlockAchievements: vi.fn() }))
const bus = vi.hoisted(() => ({ eventBus: { emit: vi.fn() } }))
vi.mock('@learning-hub/db/repos/invites', () => invitesStub())
vi.mock('@learning-hub/db/repos/principals', () => principalsStub())
vi.mock('@learning-hub/db/review-service', () => reviewServiceStub())
vi.mock('@/lib/auth', () => authStub)

vi.mock('@learning-hub/db/repos/quests', () => quests)
vi.mock('@learning-hub/core/events', () => bus)

import { GET } from '@/server/handlers/achievements/route'

describe('GET /api/achievements', () => {
  beforeEach(() => vi.clearAllMocks())

  it('needs content.read and returns catalog, stats and the newly unlocked keys', async () => {
    quests.evaluateAndUnlockAchievements.mockReturnValue({
      catalog: [{ key: 'a' }],
      stats: { reviews: 3 },
      newlyUnlocked: [],
    })
    const res = await GET(get('/api/achievements'), {})
    expect(requirePrincipal.mock.calls[0]![1]).toEqual({ capability: 'content.read' })
    expect(await res.json()).toEqual({ catalog: [{ key: 'a' }], stats: { reviews: 3 }, newlyUnlocked: [] })
    expect(bus.eventBus.emit).not.toHaveBeenCalled()
  })

  it('emits one achievement.unlocked per newly unlocked key, after the write', async () => {
    quests.evaluateAndUnlockAchievements.mockReturnValue({
      catalog: [],
      stats: {},
      newlyUnlocked: ['first_review', 'streak_7'],
    })
    await GET(get('/api/achievements'), {})
    expect(bus.eventBus.emit.mock.calls).toEqual([
      ['achievement.unlocked', { achievementId: 'first_review' }],
      ['achievement.unlocked', { achievementId: 'streak_7' }],
    ])
  })

  it('does not evaluate or emit when the principal check refuses', async () => {
    const { ApiError } = await import('@/lib/api')
    requirePrincipal.mockImplementationOnce(() => {
      throw new ApiError(403, 'forbidden')
    })
    expect((await GET(get('/api/achievements'), {})).status).toBe(403)
    expect(quests.evaluateAndUnlockAchievements).not.toHaveBeenCalled()
  })
})
