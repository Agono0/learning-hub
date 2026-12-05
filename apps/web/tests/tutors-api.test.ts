/**
 * /api/social/tutors through the handler: profile, windows, matching and declines.
 *
 * The person at this install states their own availability; the other people in a scenario are
 * counterparts seeded in the repos (Option A: counterpart completion arrives with the peer path).
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  addTutorWindow,
  getTutorProfile,
  recordTutorDecline,
  removeTutorWindow,
  saveTutorProfile,
} from '@learning-hub/db'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-tutors-api-')), 't.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/social/tutors/route')
let me: import('./helpers/social-owner').SocialOwner

const today = new Date()
const dayOf = (offset: number) => new Date(today.getTime() + offset * 86_400_000).getUTCDay()

let seedCount = 0
const nextSeed = () => (seedCount += 1)

/** A tutor who lives on another install: their rows arrive locally as counterpart data. */
const seedTutor = (opts: {
  alias: string
  paused?: boolean
  courses?: string[]
  windows?: { weekday: number; startMin: number; endMin: number }[]
}) => {
  const saved = saveTutorProfile({
    alias: opts.alias,
    zone: 'Africa/Cairo',
    paused: opts.paused ?? false,
    courses: opts.courses ?? ['Math'],
    taughtBefore: opts.courses ?? ['Math'],
    now: Date.now(),
  })
  expect(saved.ok).toBe(true)
  // A counterpart re-sync replaces what was known about their windows.
  for (const old of getTutorProfile(opts.alias)?.windows ?? [])
    removeTutorWindow(old.id, opts.alias)
  for (const w of opts.windows ?? []) {
    const id = `w_${nextSeed()}`
    const added = addTutorWindow({ id, alias: opts.alias, ...w })
    expect(added.ok).toBe(true)
  }
}

beforeAll(async () => {
  R = await import('../src/server/handlers/social/tutors/route')
  me = await (await import('./helpers/social-owner')).socialOwner('ann')
})

describe('tutor profile and windows', () => {
  it('refuses an unknown zone and a claimed handle', async () => {
    const own = await R.GET(me.get())
    expect(own.status).toBe(200)
    expect(((await own.json()) as { profile: unknown }).profile).toBeNull()

    const bad = await R.POST(
      me.post({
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

    const stranger = await R.POST(
      me.claim({
        action: 'profile',
        alias: 'bob',
        zone: 'Africa/Cairo',
        paused: false,
        courses: ['Math'],
        taughtBefore: [],
      }),
    )
    expect(stranger.status).toBe(403)
    expect(((await stranger.json()) as { code: string }).code).toBe('alias_mismatch')
  })

  it('saves a profile, states no times yet, then offers times', async () => {
    const ok = await R.POST(
      me.post({
        action: 'profile',
        alias: 'ann',
        zone: 'Africa/Cairo',
        paused: false,
        courses: ['Math', 'Physics'],
        taughtBefore: ['Math', 'Chemistry'],
      }),
    )
    expect(ok.status).toBe(200)
    const first = (await (await R.GET(me.get())).json()) as {
      profile: { label: string; taughtBefore: string[]; windows: unknown[] }
    }
    expect(first.profile.label).toBe('none_stated')
    expect(first.profile.windows).toEqual([])
    expect(first.profile.taughtBefore).toEqual(['Math'])

    const added = await R.POST(
      me.post({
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
      me.post({
        action: 'window-add',
        alias: 'ann',
        weekday: dayOf(2),
        startMin: 600,
        endMin: 610,
      }),
    )
    expect(short.status).toBe(400)
    expect(((await short.json()) as { error: string }).error).toBe('too_short')

    const overlap = await R.POST(
      me.post({
        action: 'window-add',
        alias: 'ann',
        weekday: dayOf(1),
        startMin: 18 * 60 + 30,
        endMin: 19 * 60 + 30,
      }),
    )
    expect(overlap.status).toBe(400)
    expect(((await overlap.json()) as { error: string }).error).toBe('overlap')

    const stranger = await R.POST(
      me.claim({ action: 'window-add', alias: 'nobody', weekday: 1, startMin: 600, endMin: 700 }),
    )
    expect(stranger.status).toBe(403)

    // The person here has stated no profile yet, so a window has nothing to attach to.
    const fresh = me.actingAs('zed')
    const orphan = await R.POST(
      fresh.post({ action: 'window-add', alias: 'zed', weekday: 1, startMin: 600, endMin: 700 }),
    )
    expect(orphan.status).toBe(409)
    expect(((await orphan.json()) as { error: string }).error).toBe('no_profile')
  })

  it('removes a window and refuses someone else removing it', async () => {
    const mine = (await (await R.GET(me.get())).json()) as {
      profile: { windows: { id: string }[] }
    }
    const id = mine.profile.windows[0]!.id
    const stranger = await R.POST(me.claim({ action: 'window-remove', alias: 'bob', windowId: id }))
    expect(stranger.status).toBe(403)
    const gone = await R.POST(me.post({ action: 'window-remove', alias: 'ann', windowId: id }))
    expect(gone.status).toBe(200)
    expect(((await gone.json()) as { profile: { windows: unknown[] } }).profile.windows).toEqual([])
  })
})

describe('finding a tutor', () => {
  it('matches a learner to a tutor with a time, and never to themselves', async () => {
    const learner = me.actingAs('bob')
    seedTutor({
      alias: 'ann',
      courses: ['Math'],
      windows: [
        { weekday: dayOf(1), startMin: 17 * 60, endMin: 18 * 60 },
        { weekday: dayOf(3), startMin: 17 * 60, endMin: 18 * 60 },
      ],
    })

    const res = (await (
      await R.POST(learner.post({ action: 'find', alias: 'bob', courseId: 'Math' }))
    ).json()) as {
      shown: {
        tutorId: string
        taughtBefore: boolean
        tutorZone?: string
        windows?: { startsAt: number; endsAt: number }[]
      }[]
      others: number
    }
    expect(res.shown.map((c) => c.tutorId)).toEqual(['ann'])
    expect(res.shown[0]!.taughtBefore).toBe(true)
    expect(res.others).toBe(0)
    // The learner gets instants plus the tutor's zone, so the panel can name it (SOC-1101 rule 2).
    expect(res.shown[0]!.tutorZone).toBe('Africa/Cairo')
    expect(res.shown[0]!.windows!.length).toBeGreaterThan(0)
    expect(res.shown[0]!.windows![0]!.endsAt).toBeGreaterThan(res.shown[0]!.windows![0]!.startsAt)

    // The tutor looking for a tutor of their own course is not offered to themselves.
    const self = (await (
      await R.POST(me.actingAs('ann').post({ action: 'find', alias: 'ann', courseId: 'Math' }))
    ).json()) as { shown: { tutorId: string }[] }
    expect(self.shown.map((c) => c.tutorId)).toEqual([])
  })

  it('hides a paused tutor and a tutor who declined this learner twice', async () => {
    const learner = me.actingAs('bob')
    seedTutor({
      alias: 'ann',
      paused: true,
      courses: ['Math'],
      windows: [{ weekday: dayOf(1), startMin: 17 * 60, endMin: 18 * 60 }],
    })
    const paused = (await (
      await R.POST(learner.post({ action: 'find', alias: 'bob', courseId: 'Math' }))
    ).json()) as { shown: unknown[] }
    expect(paused.shown).toEqual([])

    seedTutor({
      alias: 'ann',
      paused: false,
      courses: ['Math'],
      windows: [{ weekday: dayOf(1), startMin: 17 * 60, endMin: 18 * 60 }],
    })
    recordTutorDecline('ann', 'bob')
    const once = (await (
      await R.POST(learner.post({ action: 'find', alias: 'bob', courseId: 'Math' }))
    ).json()) as { shown: { tutorId: string }[] }
    expect(once.shown.map((c) => c.tutorId)).toEqual(['ann'])

    recordTutorDecline('ann', 'bob')
    const twice = (await (
      await R.POST(learner.post({ action: 'find', alias: 'bob', courseId: 'Math' }))
    ).json()) as { shown: unknown[] }
    expect(twice.shown).toEqual([])
  })

  it('returns nothing for a course nobody teaches', async () => {
    const learner = me.actingAs('bob')
    const res = (await (
      await R.POST(learner.post({ action: 'find', alias: 'bob', courseId: 'Astronomy' }))
    ).json()) as { shown: unknown[]; others: number }
    expect(res.shown).toEqual([])
    expect(res.others).toBe(0)
  })
})

describe('a learner reading a tutor window in their own zone', () => {
  it('converts the time and names the tutor zone', async () => {
    seedTutor({
      alias: 'zoe',
      windows: [{ weekday: dayOf(1), startMin: 18 * 60, endMin: 19 * 60 }],
    })
    const res = await R.GET(me.get('tutor=zoe&zone=Europe/London'))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      tutor: { zone: string; label: string; windows: { viewerZone: string; statement: string }[] }
    }
    expect(body.tutor.zone).toBe('Africa/Cairo')
    expect(body.tutor.windows.length).toBeGreaterThan(0)
    expect(body.tutor.windows[0]!.viewerZone).toBe('Europe/London')
    expect(body.tutor.windows[0]!.statement).toContain('your time')
    expect(body.tutor.windows[0]!.statement).toContain('(Africa/Cairo)')
  })

  it('falls back to the tutor zone when the learner zone is unknown, and 404s a stranger', async () => {
    const unknown = await R.GET(me.get('tutor=zoe&zone=Mars/Olympus'))
    expect(unknown.status).toBe(200)
    const body = (await unknown.json()) as { tutor: { windows: { viewerZone: string }[] } }
    expect(body.tutor.windows[0]!.viewerZone).toBe('Africa/Cairo')

    const missing = await R.GET(me.get('tutor=nobody-here&zone=Europe/London'))
    expect(missing.status).toBe(404)
    expect(((await missing.json()) as { error: string }).error).toBe('not_found')
  })
})
