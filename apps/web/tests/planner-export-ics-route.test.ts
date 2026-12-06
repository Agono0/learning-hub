/**
 * GET /api/planner/export.ics (spec 19.8 PLN-170): the stored plan as a calendar file. The route
 * refuses an anonymous caller, writes the stored blocks and exam dates, counts what it left out,
 * answers a preview without a file, and over the cap writes nothing and offers a range.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-export-ics-')), 'p.db')

let owner: Awaited<ReturnType<typeof import('./helpers/principal').makeTestOwner>>
let route: typeof import('../src/server/handlers/planner/export.ics/route')
let dbm: typeof import('@learning-hub/db')

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
  const { makeTestOwner } = await import('./helpers/principal')
  owner = await makeTestOwner()
  route = await import('../src/server/handlers/planner/export.ics/route')
  dbm.replacePlannedBlocks(
    [
      {
        date: '2026-12-07',
        startMinute: 540,
        endMinute: 600,
        minutes: 60,
        courseId: 7,
        label: 'Statistics, chapter 3; part B',
      },
      {
        date: '2026-12-08',
        startMinute: 600,
        endMinute: 660,
        minutes: 60,
        courseId: 7,
        label: 'مراجعة الإحصاء',
      },
      {
        date: '2027-06-01',
        startMinute: 540,
        endMinute: 600,
        minutes: 60,
        courseId: 7,
        label: 'Far away',
      },
    ],
    { from: '2026-12-01', to: '2027-12-31' },
  )
  dbm.getDb().insert(dbm.examDates).values({ title: 'Final', date: '2026-12-20' }).run()
  dbm
    .getDb()
    .insert(dbm.examDates)
    .values({ title: 'Timed midterm', date: '2026-12-15', time: '10:00', zoneId: 'Europe/London' })
    .run()
})

const get = (qs: string) => route.GET(owner.request(`/api/planner/export.ics?${qs}`))
const unfold = (t: string) => t.replace(/\r\n[ \t]/g, '').split('\r\n')

describe('GET /api/planner/export.ics', () => {
  it('401 without a session', async () => {
    const res = await route.GET(
      new Request('http://localhost:3000/api/planner/export.ics?zone=Africa/Cairo', {
        headers: { host: 'localhost:3000', 'sec-fetch-site': 'same-origin' },
      }),
    )
    expect(res.status).toBe(401)
  })

  it('writes the stored blocks and exams in the range as one downloadable file', async () => {
    const res = await get('zone=Africa/Cairo&from=2026-12-01&to=2026-12-31')
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toContain('text/calendar')
    expect(res.headers.get('content-disposition')).toContain('attachment')
    expect(res.headers.get('cache-control')).toBe('no-store')
    const lines = unfold(await res.text())
    expect(lines).toContain('X-WR-TIMEZONE:Africa/Cairo')
    expect(lines).toContain('DTSTART:20261207T070000Z') // 09:00 Cairo
    expect(lines).toContain('SUMMARY:Statistics\\, chapter 3\\; part B')
    expect(lines).toContain('SUMMARY:مراجعة الإحصاء')
    // The all-day exam is a date. The timed exam is 10:00 in London (UTC+0) on 2026-12-15.
    expect(lines).toContain('DTSTART;VALUE=DATE:20261220')
    expect(lines).toContain('DTSTART:20261215T100000Z')
    expect(lines.filter((l) => l === 'BEGIN:VEVENT')).toHaveLength(4)
    expect(res.headers.get('x-plan-events')).toBe('4')
  })

  it('leaves a block outside the range out', async () => {
    const lines = unfold(
      await (await get('zone=Africa/Cairo&from=2026-12-01&to=2026-12-31')).text(),
    )
    expect(lines.join('\n')).not.toContain('Far away')
  })

  it('previews the counts without a file', async () => {
    const res = await get('zone=Africa/Cairo&from=2026-12-01&to=2026-12-31&preview=1')
    expect(res.headers.get('content-type')).toContain('application/json')
    const body = await res.json()
    expect(body).toMatchObject({ ok: true, events: 4, cap: 5000, zone: 'Africa/Cairo' })
    expect(body.skipped).toEqual({ untimed: 0, invalid: 0, outOfRange: 0 })
  })

  it('400 for a zone this app does not know and for a range that runs backwards', async () => {
    expect((await get('zone=Mars/Olympus')).status).toBe(400)
    expect((await get('zone=Africa/Cairo&from=2026-12-31&to=2026-12-01')).status).toBe(400)
    expect((await get('from=2026-12-01')).status).toBe(400)
  })

  it('never puts a session record, a note or a checklist in the file', async () => {
    const text = await (await get('zone=Africa/Cairo&from=2026-12-01&to=2027-12-31')).text()
    expect(text).not.toMatch(/DESCRIPTION|ATTENDEE|ORGANIZER|ATTACH/)
  })

  it('over the cap writes nothing, answers 413 and offers the range that fits', async () => {
    const day = (i: number) =>
      new Date(Date.UTC(2030, 0, 1) + i * 86_400_000).toISOString().slice(0, 10)
    const blocks = Array.from({ length: 5001 }, (_, i) => ({
      date: day(Math.floor(i / 3)),
      startMinute: 480 + (i % 3) * 120,
      endMinute: 540 + (i % 3) * 120,
      minutes: 60,
      courseId: null,
      label: `Block ${i}`,
    }))
    // Inserted straight, in chunks: one insert of 5001 rows is past SQLite's bound-variable limit.
    for (let i = 0; i < blocks.length; i += 400) {
      dbm
        .getDb()
        .insert(dbm.plannedBlocks)
        .values(blocks.slice(i, i + 400))
        .run()
    }
    const res = await get('zone=UTC&from=2030-01-01&to=2036-12-31')
    expect(res.status).toBe(413)
    const body = await res.json()
    expect(body).toMatchObject({ ok: false, code: 'over_cap', total: 5001, cap: 5000 })
    expect(body.suggestedRange.from).toBe('2030-01-01')
    // 5000 events at three a day is 1666 whole days, so the last whole day that fits is day 1665.
    expect(body.suggestedRange.to).toBe(day(1665))
    const again = await get(`zone=UTC&from=2030-01-01&to=${body.suggestedRange.to}&preview=1`)
    expect((await again.json()).events).toBe(4998)
    // A preview over the cap is not a failure: the card needs the count and the range that fits.
    const overPreview = await get('zone=UTC&from=2030-01-01&to=2036-12-31&preview=1')
    expect(overPreview.status).toBe(200)
    expect(await overPreview.json()).toMatchObject({
      ok: true,
      overCap: true,
      total: 5001,
      cap: 5000,
      suggestedRange: { from: '2030-01-01', to: day(1665) },
    })
  })
})
