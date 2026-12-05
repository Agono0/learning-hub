/**
 * Calendar feed addresses (spec 10.54). The owner's routes need a real session, the public feed
 * answers only a live address, and an unknown, a malformed and a revoked address are the same
 * answer, so the response cannot be used to learn that an address exists.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { examDates, getDb } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-feed-api-')), 't.db')

const ORIGIN = 'http://localhost:3000'
const path = (p: string) => `${ORIGIN}${p}`
const tokenOf = (address: string) => address.split('/').pop() ?? ''

/** The public route's context: Next hands the segment in, and the wrapper awaits it. */
const segment = (token: string) => ({ params: Promise.resolve({ token }) })
/** The owner routes' context: the feed's id, not its address. */
const byId = (id: string) => ({ params: Promise.resolve({ id }) })

interface Handlers {
  list: typeof import('@/server/handlers/calendar-feed-tokens/route')
  revoke: typeof import('@/server/handlers/calendar-feed-tokens/[id]/route')
  rotate: typeof import('@/server/handlers/calendar-feed-tokens/[id]/rotate/route')
  feed: typeof import('@/server/handlers/calendar.ics/[token]/route')
}

let H: Handlers
let owner: TestOwner

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  H = {
    list: await import('@/server/handlers/calendar-feed-tokens/route'),
    revoke: await import('@/server/handlers/calendar-feed-tokens/[id]/route'),
    rotate: await import('@/server/handlers/calendar-feed-tokens/[id]/rotate/route'),
    feed: await import('@/server/handlers/calendar.ics/[token]/route'),
  }
})

async function makeFeed(label: string, scopes: string[] = ['exams']) {
  const res = await H.list.POST(
    owner.request('/api/calendar-feed-tokens', { method: 'POST', json: { label, scopes } }),
  )
  expect(res.status).toBe(200)
  const body = (await res.json()) as { feed: { id: string }; address: string }
  return { id: body.feed.id, address: body.address, token: tokenOf(body.address) }
}

describe('the owner routes need a session', () => {
  it('refuses a list, a create, a rotate and a stop without one', async () => {
    const bare = (p: string, method: string) =>
      new Request(path(p), { method, headers: { host: new URL(ORIGIN).host } })
    expect((await H.list.GET(bare('/api/calendar-feed-tokens', 'GET'))).status).toBe(401)
    expect((await H.list.POST(bare('/api/calendar-feed-tokens', 'POST'))).status).toBe(401)
    expect(
      (await H.rotate.POST(bare('/api/calendar-feed-tokens/x/rotate', 'POST'), byId('x'))).status,
    ).toBe(401)
    expect(
      (await H.revoke.DELETE(bare('/api/calendar-feed-tokens/x', 'DELETE'), byId('x'))).status,
    ).toBe(401)
  })
})

describe('making an address', () => {
  it('answers with the address once and never lists it again', async () => {
    const made = await makeFeed('My phone', ['exams', 'due'])
    expect(made.address).toMatch(/^\/api\/calendar\.ics\/[0-9A-HJKMNP-TV-Z]{26}$/)

    const listed = await H.list.GET(owner.request('/api/calendar-feed-tokens'))
    expect(listed.status).toBe(200)
    const text = await listed.text()
    const body = JSON.parse(text) as { feeds: { id: string; token: null; scopes: string[] }[] }
    const row = body.feeds.find((f) => f.id === made.id)
    expect(row).toBeDefined()
    expect(row?.token).toBeNull()
    expect(row?.scopes).toEqual(['exams', 'due'])
    // The address is a secret, so it is nowhere in the list a screen renders.
    expect(text).not.toContain(made.token)
  })

  it('refuses a feed with no name', async () => {
    const res = await H.list.POST(
      owner.request('/api/calendar-feed-tokens', { method: 'POST', json: { label: '  ' } }),
    )
    expect(res.status).toBe(400)
  })
})

describe('the public feed', () => {
  it('serves the calendar at a live address, unindexed and uncached', async () => {
    const made = await makeFeed('Laptop')
    const res = await H.feed.GET(new Request(path(made.address)), segment(made.token))
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/calendar')
    expect(res.headers.get('x-robots-tag')).toContain('noindex')
    expect(res.headers.get('referrer-policy')).toBe('no-referrer')
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(await res.text()).toContain('BEGIN:VCALENDAR')
  })

  it('answers an unknown, a malformed and a revoked address identically', async () => {
    const made = await makeFeed('Spare')
    const unknown = 'A'.repeat(26)
    const malformed = 'not-a-token'

    const before = await H.feed.GET(new Request(path(made.address)), segment(made.token))
    expect(before.status).toBe(200)

    const stop = await H.revoke.DELETE(
      owner.request(`/api/calendar-feed-tokens/${made.id}`, { method: 'DELETE' }),
      byId(made.id),
    )
    expect(stop.status).toBe(200)

    const answers = await Promise.all(
      [unknown, malformed, made.token].map(async (token) => {
        const res = await H.feed.GET(
          new Request(path(`/api/calendar.ics/${token}`)),
          segment(token),
        )
        return {
          status: res.status,
          body: await res.text(),
          robots: res.headers.get('x-robots-tag'),
          referrer: res.headers.get('referrer-policy'),
          cache: res.headers.get('cache-control'),
        }
      }),
    )
    for (const answer of answers) {
      expect(answer.status).toBe(404)
      expect(answer).toEqual(answers[0])
    }
  })

  it('stops the old address the moment it is rotated, and serves the new one', async () => {
    const made = await makeFeed('Old phone')
    const rotated = await H.rotate.POST(
      owner.request(`/api/calendar-feed-tokens/${made.id}/rotate`, { method: 'POST' }),
      byId(made.id),
    )
    expect(rotated.status).toBe(200)
    const body = (await rotated.json()) as { address: string }
    expect(body.address).not.toBe(made.address)

    const old = await H.feed.GET(new Request(path(made.address)), segment(made.token))
    expect(old.status).toBe(404)
    const fresh = await H.feed.GET(new Request(path(body.address)), segment(tokenOf(body.address)))
    expect(fresh.status).toBe(200)
  })

  it('rotating a stopped feed is refused, because its address is already gone', async () => {
    const made = await makeFeed('Gone')
    await H.revoke.DELETE(
      owner.request(`/api/calendar-feed-tokens/${made.id}`, { method: 'DELETE' }),
      byId(made.id),
    )
    const rotated = await H.rotate.POST(
      owner.request(`/api/calendar-feed-tokens/${made.id}/rotate`, { method: 'POST' }),
      byId(made.id),
    )
    expect(rotated.status).toBe(404)
  })
})

describe('scopes', () => {
  it('gives an exams feed the exam and a plan-only feed nothing of it', async () => {
    const day = new Date(Date.now() + 3 * 86_400_000).toISOString().slice(0, 10)
    getDb().insert(examDates).values({ title: 'Biology', date: day }).run()

    const exams = await makeFeed('Exams only', ['exams'])
    const examsBody = await (
      await H.feed.GET(new Request(path(exams.address)), segment(exams.token))
    ).text()
    expect(examsBody).toContain('Exam: Biology')

    const planOnly = await makeFeed('Plan only', ['plan'])
    const planBody = await (
      await H.feed.GET(new Request(path(planOnly.address)), segment(planOnly.token))
    ).text()
    expect(planBody).not.toContain('Biology')
  })
})

describe('a day is the reader’s day, not UTC', () => {
  it('dates a review due after local midnight on the reader’s day', async () => {
    const { cards, decks, getDb } = await import('@learning-hub/db')
    const { buildCalendarEvents } = await import('@/server/calendar-feed-events')
    const deckId = getDb().insert(decks).values({ name: 'Feed day deck' }).returning().all()[0]!.id
    getDb()
      .insert(cards)
      .values({
        deckId,
        type: 'basic',
        content: { basic: { front: 'q', back: 'a' } },
        due: '2026-12-02T23:30:00.000Z',
        state: 2,
      })
      .run()

    // 23:30Z is 01:30 on 2026-12-03 for a reader at UTC+2, and still 2026-12-02 at UTC.
    const evening = new Date('2026-12-02T20:00:00.000Z')
    expect(buildCalendarEvents(['due'], -120, evening)).toEqual([
      expect.objectContaining({ date: '2026-12-03', title: '1 card due' }),
    ])
    expect(buildCalendarEvents(['due'], 0, evening)).toEqual([
      expect.objectContaining({ date: '2026-12-02', title: '1 card due' }),
    ])
  })

  it('drops an exam that is already yesterday for the reader', async () => {
    const { examDates, getDb } = await import('@learning-hub/db')
    const { buildCalendarEvents } = await import('@/server/calendar-feed-events')
    getDb().insert(examDates).values({ title: 'Feed day past exam', date: '2026-12-02' }).run()

    // 01:30 on 2026-12-03 in Cairo: the exam is over for the reader, not still upcoming.
    const lateNight = new Date('2026-12-02T23:30:00.000Z')
    const titles = (offset: number) =>
      buildCalendarEvents(['exams'], offset, lateNight).map((e) => e.title)
    expect(titles(-120)).not.toContain('Exam: Feed day past exam')
    expect(titles(0)).toContain('Exam: Feed day past exam')
  })

  it('writes every plan block on the weekday it belongs to', async () => {
    const { getDb, studyPlans } = await import('@learning-hub/db')
    const { buildCalendarEvents } = await import('@/server/calendar-feed-events')
    getDb()
      .insert(studyPlans)
      .values({
        weeklyMinutes: 120,
        plan: { blocks: [{ day: 4, minutes: 30, label: 'Feed Thursday' }] },
      })
      .run()

    const evening = new Date('2026-12-02T20:00:00.000Z') // a Wednesday
    const blocks = buildCalendarEvents(['plan'], -120, evening).filter(
      (e) => e.title === 'Study: Feed Thursday',
    )
    expect(blocks.length).toBeGreaterThan(0)
    expect(blocks[0]?.date).toBe('2026-12-03')
    for (const b of blocks) expect(new Date(`${b.date}T12:00:00.000Z`).getUTCDay()).toBe(4)
  })
})
