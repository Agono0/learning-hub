/**
 * /api/planner/busy (spec 08.05, AMB-505), against an isolated temp database: the range is validated,
 * the owner comes from the verified session, and the busy days come from the learner's own academic
 * calendar without writing anything back to it.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-amb505-')), 'api.db')

let route: typeof import('@/server/handlers/planner/busy/route')
let pair: typeof import('@/server/handlers/auth/pair/route')
let dbm: typeof import('@learning-hub/db')

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  route = await import('@/server/handlers/planner/busy/route')
  pair = await import('@/server/handlers/auth/pair/route')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
})

const HEADERS = { host: 'localhost:3000', 'sec-fetch-site': 'same-origin' }

const get = (query: string, headers: Record<string, string> = {}) =>
  new Request(`http://localhost:3000/api/planner/busy${query}`, {
    headers: { ...HEADERS, ...headers },
  })

describe('identity', () => {
  it('refuses a read with no session', async () => {
    const res = await route.GET(get('?from=2026-06-01&to=2026-06-30'))
    expect(res.status).toBe(401)
  })
})

describe('with an owner session', () => {
  let cookie = ''

  it('pairs an owner and keeps the session cookie', async () => {
    const issued = dbm.issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' })
    const res = await pair.POST(
      new Request('http://localhost:3000/api/auth/pair', {
        method: 'POST',
        headers: { ...HEADERS, 'content-type': 'application/json' },
        body: JSON.stringify({ secret: issued.secret, deviceLabel: 'Test browser' }),
      }),
    )
    expect(res.status).toBe(201)
    cookie = (res.headers.get('set-cookie') ?? '').split(';')[0] ?? ''
    expect(cookie).toContain('=')
  })

  it('refuses a range that is not a pair of day keys', async () => {
    const res = await route.GET(get('?from=June&to=2026-06-30', { cookie }))
    expect(res.status).toBe(400)
  })

  it('refuses a range that ends before it starts', async () => {
    const res = await route.GET(get('?from=2026-06-30&to=2026-06-01', { cookie }))
    expect(res.status).toBe(400)
  })

  it('returns no busy days when the learner has no academic calendar', async () => {
    const res = await route.GET(get('?from=2026-06-01&to=2026-06-30', { cookie }))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { periods: unknown[]; source: string }
    expect(body.source).toBe('academic-calendar')
    expect(body.periods).toEqual([])
  })

  it('turns an academic period into busy days for the asked range only', async () => {
    const calendar = dbm.examDatesRepo.createAcademicCalendar({
      nameEn: 'Cairo University, faculty of engineering',
      nameAr: 'جامعة القاهرة، كلية الهندسة',
      regionTag: 'EG',
      sourceNote: 'Entered by the learner from the faculty timetable',
      periods: [
        { nameEn: 'Finals', nameAr: 'الامتحانات', startDate: '2026-06-08', endDate: '2026-06-11' },
      ],
    })

    const res = await route.GET(get('?from=2026-06-09&to=2026-06-12', { cookie }))
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      periods: { calendarId: string; date: string; title: string | null; allDay: boolean }[]
    }
    expect(body.periods.map((p) => p.date)).toEqual(['2026-06-09', '2026-06-10', '2026-06-11'])
    expect(body.periods.every((p) => p.allDay)).toBe(true)
    expect(body.periods.every((p) => p.calendarId === `academic:${calendar.calendar.id}`)).toBe(
      true,
    )
    expect(body.periods[0]?.title).toBe('Finals')
  })

  it('leaves the calendar exactly as it was, so the read is read-only', async () => {
    const before = dbm.examDatesRepo.listAcademicCalendars()
    await route.GET(get('?from=2026-06-01&to=2026-07-01', { cookie }))
    const after = dbm.examDatesRepo.listAcademicCalendars()
    expect(after).toEqual(before)
  })
})
