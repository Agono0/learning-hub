/**
 * Ratings through the handler (SOC-403 rules 5 and 6): each side rates once after the session, an
 * edit is refused once seven days have passed, and the only thing a read returns is an aggregate
 * that does not exist below three ratings.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-rate-api-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/social/tutor-sessions/route')
let me: import('./helpers/social-owner').SocialOwner
const as = (alias: string) => me.actingAs(alias)

const DAY = 86_400_000
const END = Date.now() - 3_600_000
let past = ''

beforeAll(async () => {
  R = await import('../src/server/handlers/social/tutor-sessions/route')
  me = await (await import('./helpers/social-owner')).socialOwner('ann')
})

const schedule = async (learner: string, endsAt = END) => {
  const res = (await (
    await R.POST(
      as('ann').post({
        action: 'schedule',
        alias: 'ann',
        tutor: 'ann',
        learner,
        course: 'Math',
        startsAt: endsAt - 1_800_000,
        endsAt,
      }),
    )
  ).json()) as { sessionId: string }
  return res.sessionId
}

const rate = (alias: string, sessionId: string, score: number) =>
  R.POST(as(alias).post({ action: 'rate', alias, sessionId, score }))

const ratings = async (alias: string) =>
  (await (await R.GET(as(alias).get('ratings=1'))).json()) as {
    tutor: { average: number; count: number } | null
    learner: { average: number; count: number } | null
  }

describe('rating a session', () => {
  it('takes a score from each side after the session', async () => {
    past = await schedule('bob')
    expect((await rate('bob', past, 5)).status).toBe(200)
    expect((await rate('ann', past, 4)).status).toBe(200)
  })

  it('refuses a score outside 1 to 5 and a rating before the session ended', async () => {
    expect((await rate('bob', past, 0)).status).toBe(400)
    expect((await rate('bob', past, 6)).status).toBe(400)
    const future = await schedule('cara', Date.now() + 3_600_000)
    expect((await rate('cara', future, 5)).status).toBe(409)
  })

  it('refuses an edit once seven days have passed, and allows one inside', async () => {
    const old = await schedule('dan', Date.now() - 8 * DAY)
    expect((await rate('dan', old, 2)).status).toBe(200)
    expect((await rate('dan', old, 5)).status).toBe(409)
    expect((await rate('bob', past, 1)).status).toBe(200)
  })
})

describe('the only rating surface is an aggregate', () => {
  it('shows nothing for a tutor with two ratings, and an average at three', async () => {
    await schedule('eve')
    await schedule('fay')
    expect((await ratings('ann')).tutor).toBeNull()

    const third = await schedule('gus')
    await rate('gus', third, 5)
    const shown = await ratings('ann')
    // bob's edited 1, dan's 2 and gus's 5, rounded to one decimal: no individual score here.
    expect(shown.tutor).toEqual({ average: 2.7, count: 3 })
    expect(Object.keys(shown.tutor!).sort()).toEqual(['average', 'count'])
  })

  it('hides the count too: a null aggregate carries no number at all', async () => {
    const body = (await (await R.GET(as('zed').get('ratings=1'))).json()) as Record<string, unknown>
    expect(body.tutor).toBeNull()
    expect(JSON.stringify(body)).not.toMatch(/\d/)
  })
})
