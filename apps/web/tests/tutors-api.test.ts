/** /api/social/tutors through the handler: profile, windows, matching and declines. */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-tutors-api-')), 't.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/social/tutors/route')
const req = (body: unknown) =>
  new Request('http://x/api', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
const get = (alias: string) => R.GET(new Request(`http://x/api?alias=${alias}`))

const today = new Date()
const dayOf = (offset: number) => new Date(today.getTime() + offset * 86_400_000).getUTCDay()

beforeAll(async () => {
  R = await import('../src/server/handlers/social/tutors/route')
})

describe('tutor profile and windows', () => {
  it('refuses an unknown zone and a stranger alias', async () => {
    expect((await get('')).status).toBe(400)
    const bad = await R.POST(
      req({
        action: 'profile',
        alias: 'ann',
        zone: 'Mars/Olympus',
        paused: false,
        courses: ['Math'],
        taughtBefore: [],
      }),
    )
    expect(bad.status).toBe(400)
    expect(((await bad.json()) as { error: string }).error).toBe('bad_zone')
  })

  it('saves a profile, states no times yet, then offers times', async () => {
    const ok = await R.POST(
      req({
        action: 'profile',
        alias: 'ann',
        zone: 'Africa/Cairo',
        paused: false,
        courses: ['Math', 'Physics'],
        taughtBefore: ['Math', 'Chemistry'],
      }),
    )
    expect(ok.status).toBe(200)
    const first = (await (await get('ann')).json()) as {
      profile: { label: string; taughtBefore: string[]; windows: unknown[] }
    }
    expect(first.profile.label).toBe('none_stated')
    expect(first.profile.windows).toEqual([])
    expect(first.profile.taughtBefore).toEqual(['Math'])

    const added = await R.POST(
      req({
        action: 'window-add',
        alias: 'ann',
        weekday: dayOf(1),
        startMin: 18 * 60,
        endMin: 19 * 60,
      }),
    )
    expect(added.status).toBe(200)
    const after = (await added.json()) as {
      profile: { label: string; windows: { id: string }[] }
    }
    expect(after.profile.label).toBe('available')
    expect(after.profile.windows).toHaveLength(1)
  })

  it('refuses a short window, an overlap and a window with no profile', async () => {
    const short = await R.POST(
      req({ action: 'window-add', alias: 'ann', weekday: dayOf(2), startMin: 600, endMin: 610 }),
    )
    expect(short.status).toBe(400)
    expect(((await short.json()) as { error: string }).error).toBe('too_short')

    const overlap = await R.POST(
      req({
        action: 'window-add',
        alias: 'ann',
        weekday: dayOf(1),
        startMin: 18 * 60 + 30,
        endMin: 19 * 60 + 30,
      }),
    )
    expect(overlap.status).toBe(400)
    expect(((await overlap.json()) as { error: string }).error).toBe('overlap')

    const orphan = await R.POST(
      req({ action: 'window-add', alias: 'nobody', weekday: 1, startMin: 600, endMin: 700 }),
    )
    expect(orphan.status).toBe(409)
    expect(((await orphan.json()) as { error: string }).error).toBe('no_profile')
  })

  it('removes a window and refuses someone else removing it', async () => {
    const mine = (await (await get('ann')).json()) as { profile: { windows: { id: string }[] } }
    const id = mine.profile.windows[0]!.id
    expect(
      (await R.POST(req({ action: 'window-remove', alias: 'bob', windowId: id }))).status,
    ).toBe(404)
    const gone = await R.POST(req({ action: 'window-remove', alias: 'ann', windowId: id }))
    expect(gone.status).toBe(200)
    expect(((await gone.json()) as { profile: { windows: unknown[] } }).profile.windows).toEqual([])
  })
})

describe('finding a tutor', () => {
  it('matches a learner to a tutor with a time, and never to themselves', async () => {
    await R.POST(
      req({
        action: 'profile',
        alias: 'ann',
        zone: 'Africa/Cairo',
        paused: false,
        courses: ['Math'],
        taughtBefore: ['Math'],
      }),
    )
    for (const offset of [1, 3]) {
      await R.POST(
        req({
          action: 'window-add',
          alias: 'ann',
          weekday: dayOf(offset),
          startMin: 17 * 60,
          endMin: 18 * 60,
        }),
      )
    }
    await R.POST(
      req({
        action: 'profile',
        alias: 'bob',
        zone: 'Africa/Cairo',
        paused: false,
        courses: ['Math'],
        taughtBefore: [],
      }),
    )
    const res = (await (
      await R.POST(req({ action: 'find', alias: 'bob', courseId: 'Math' }))
    ).json()) as { shown: { tutorId: string; taughtBefore: boolean }[]; others: number }
    expect(res.shown.map((c) => c.tutorId)).toEqual(['ann'])
    expect(res.shown[0]!.taughtBefore).toBe(true)
    expect(res.others).toBe(0)

    const self = (await (
      await R.POST(req({ action: 'find', alias: 'ann', courseId: 'Math' }))
    ).json()) as { shown: { tutorId: string }[] }
    expect(self.shown.map((c) => c.tutorId)).toEqual(['bob'].filter(() => false))
  })

  it('hides a paused tutor and a tutor who declined this learner twice', async () => {
    await R.POST(
      req({
        action: 'profile',
        alias: 'ann',
        zone: 'Africa/Cairo',
        paused: true,
        courses: ['Math'],
        taughtBefore: ['Math'],
      }),
    )
    const paused = (await (
      await R.POST(req({ action: 'find', alias: 'bob', courseId: 'Math' }))
    ).json()) as { shown: unknown[] }
    expect(paused.shown).toEqual([])

    await R.POST(
      req({
        action: 'profile',
        alias: 'ann',
        zone: 'Africa/Cairo',
        paused: false,
        courses: ['Math'],
        taughtBefore: ['Math'],
      }),
    )
    await R.POST(req({ action: 'decline', alias: 'ann', learner: 'bob' }))
    const once = (await (
      await R.POST(req({ action: 'find', alias: 'bob', courseId: 'Math' }))
    ).json()) as { shown: { tutorId: string }[] }
    expect(once.shown.map((c) => c.tutorId)).toEqual(['ann'])

    await R.POST(req({ action: 'decline', alias: 'ann', learner: 'bob' }))
    const twice = (await (
      await R.POST(req({ action: 'find', alias: 'bob', courseId: 'Math' }))
    ).json()) as { shown: unknown[] }
    expect(twice.shown).toEqual([])
  })

  it('returns nothing for a course nobody teaches', async () => {
    const res = (await (
      await R.POST(req({ action: 'find', alias: 'bob', courseId: 'Astronomy' }))
    ).json()) as { shown: unknown[]; others: number }
    expect(res.shown).toEqual([])
    expect(res.others).toBe(0)
  })
})
