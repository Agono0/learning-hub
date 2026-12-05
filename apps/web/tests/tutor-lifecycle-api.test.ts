/**
 * /api/social/tutors stop and resume through the handler. The tutor is the person at this install;
 * the handle in the body is only a claim and is refused when it is not the caller's.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-tutlife-')), 't.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/social/tutors/route')
let me: import('./helpers/social-owner').SocialOwner

const today = new Date()
const dayOf = (offset: number) => new Date(today.getTime() + offset * 86_400_000).getUTCDay()

beforeAll(async () => {
  R = await import('../src/server/handlers/social/tutors/route')
  me = await (await import('./helpers/social-owner')).socialOwner('ann')
})

const saveProfile = () =>
  R.POST(
    me.post({
      action: 'profile',
      alias: 'ann',
      zone: 'Africa/Cairo',
      paused: false,
      courses: ['Math'],
      taughtBefore: [],
    }),
  )

const addWindow = () =>
  R.POST(
    me.post({ action: 'window-add', alias: 'ann', weekday: dayOf(1), startMin: 600, endMin: 660 }),
  )

describe('stopping and returning', () => {
  it('refuses a handle that is not the caller', async () => {
    const stranger = await R.POST(me.claim({ action: 'stop', alias: 'bob' }))
    expect(stranger.status).toBe(403)
    expect(((await stranger.json()) as { code: string }).code).toBe('alias_mismatch')
  })

  it('refuses to stop an account with no tutor profile', async () => {
    const res = await R.POST(me.post({ action: 'stop', alias: 'ann' }))
    expect(res.status).toBe(409)
    expect(((await res.json()) as { error: string }).error).toBe('not_a_tutor')
  })

  it('stops, then refuses a return until a window exists', async () => {
    expect((await saveProfile()).status).toBe(200)
    const stopped = await R.POST(me.post({ action: 'stop', alias: 'ann' }))
    expect(stopped.status).toBe(200)
    const body = (await stopped.json()) as {
      declinedCount: number
      profile: { paused: boolean }
    }
    expect(body.declinedCount).toBe(0)
    expect(body.profile.paused).toBe(true)

    const refused = await R.POST(me.post({ action: 'resume', alias: 'ann' }))
    expect(refused.status).toBe(409)
    expect(((await refused.json()) as { error: string }).error).toBe('no_windows')

    expect((await addWindow()).status).toBe(200)
    const back = await R.POST(me.post({ action: 'resume', alias: 'ann' }))
    expect(back.status).toBe(200)
    expect(((await back.json()) as { profile: { paused: boolean } }).profile.paused).toBe(false)
  })
})

describe('blocking a learner', () => {
  it('blocks and lists the handle, then lifts it', async () => {
    const blocked = await R.POST(me.post({ action: 'block', alias: 'ann', learner: 'bob' }))
    expect(blocked.status).toBe(200)
    expect(((await blocked.json()) as { blocked: string[] }).blocked).toEqual(['bob'])

    const lifted = await R.POST(me.post({ action: 'unblock', alias: 'ann', learner: 'bob' }))
    expect(lifted.status).toBe(200)
    const body = (await lifted.json()) as { removed: boolean; blocked: string[] }
    expect(body.removed).toBe(true)
    expect(body.blocked).toEqual([])
  })

  it('refuses a block on yourself', async () => {
    const res = await R.POST(me.post({ action: 'block', alias: 'ann', learner: 'ann' }))
    expect(res.status).toBe(400)
    expect(((await res.json()) as { error: string }).error).toBe('same_person')
  })
})
