/**
 * The tip route against a real database (spec 13.1328 replay, 13.1339 reset).
 *
 * The route decides nothing: it applies the core rule for the action it was given, then answers the
 * account's state, so a hidden tip stays hidden across screens and a reset brings every one back.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'
import { getDb, onboardingTips } from '@learning-hub/db'
import { TIP_IDS } from '@learning-hub/core/onboarding-tips/tips'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-tips-')), 'tips.db')

const ORIGIN = 'http://localhost:3000'

let route: typeof import('@/server/handlers/onboarding/tips/route')
let owner: TestOwner

const post = async (json: Record<string, unknown>) => {
  const res = await route.POST(owner.request('/api/onboarding/tips', { method: 'POST', json }))
  return {
    status: res.status,
    body: (await res.json()) as {
      tips: { tipId: string; silencedAt: string | null; seenCount: number }[]
      summary: { total: number; silenced: number; seen: number }
    },
  }
}

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  route = await import('@/server/handlers/onboarding/tips/route')
})

beforeEach(() => {
  getDb().delete(onboardingTips).run()
})

describe('/api/onboarding/tips', () => {
  it('refuses a caller with no session', async () => {
    const res = await route.GET(new Request(`${ORIGIN}/api/onboarding/tips`))
    expect(res.status).toBe(401)
  })

  it('lists every tip this build ships, none hidden', async () => {
    const res = await route.GET(owner.request('/api/onboarding/tips'))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      tips: { tipId: string; silencedAt: string | null }[]
      summary: { total: number; silenced: number; seen: number }
    }
    expect(body.tips.map((tip) => tip.tipId).sort()).toEqual([...TIP_IDS].sort())
    expect(body.summary.silenced).toBe(0)
    expect(body.summary.total).toBe(TIP_IDS.length)
  })

  it('silences a tip, replays it, and resets everything', async () => {
    const tipId = TIP_IDS[0]!
    const silenced = await post({ action: 'silence', tipId })
    expect(silenced.status).toBe(200)
    expect(silenced.body.tips.find((tip) => tip.tipId === tipId)!.silencedAt).not.toBeNull()
    expect(silenced.body.summary.silenced).toBe(1)

    const replayed = await post({ action: 'replay', tipId })
    expect(replayed.body.tips.find((tip) => tip.tipId === tipId)!.silencedAt).toBeNull()
    expect(replayed.body.summary.silenced).toBe(0)

    await post({ action: 'silence', tipId })
    const reset = await post({ action: 'reset' })
    expect(reset.body.summary.silenced).toBe(0)
    for (const tip of reset.body.tips) expect(tip.silencedAt).toBeNull()
  })

  it('refuses an action on a tip this build does not ship', async () => {
    const { status } = await post({ action: 'silence', tipId: 'no-such-tip' })
    expect(status).toBe(400)
  })
})
