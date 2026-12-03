/**
 * Study capacity (spec 19/03, PLN-126): the defaults are stated once, an unavailable day round-trips
 * and is named in the summary, a bad window is refused, and writing capacity changes no block.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-capacity-route-')), 'c.db')

let owner: Awaited<ReturnType<typeof import('./helpers/principal').makeTestOwner>>
let route: typeof import('../src/server/handlers/settings/capacity/route')
let dbm: typeof import('@learning-hub/db')

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
  const { makeTestOwner } = await import('./helpers/principal')
  owner = await makeTestOwner()
  route = await import('../src/server/handlers/settings/capacity/route')
})

const read = () => route.GET(owner.request('/api/settings/capacity'))
const put = (json: unknown) =>
  route.PUT(owner.request('/api/settings/capacity', { method: 'PUT', json }))

const week = (over: Record<number, unknown> = {}) =>
  Array.from({ length: 7 }, (_, d) =>
    d in over ? over[d] : { startMinute: 9 * 60, endMinute: 21 * 60 },
  )

describe('/api/settings/capacity', () => {
  it('401 without a session', async () => {
    const res = await route.GET(
      new Request('http://localhost:3000/api/settings/capacity', {
        headers: { host: 'localhost:3000', 'sec-fetch-site': 'same-origin' },
      }),
    )
    expect(res.status).toBe(401)
  })

  it('reads the stored defaults: twelve hours a day and a ceiling of 30 reviews', async () => {
    const body = await (await read()).json()
    expect(body.capacity.reviewCeiling).toBe(30)
    expect(body.capacity.hours).toHaveLength(7)
    expect(body.summary.minutesPerWeek).toBe(720 * 7)
    expect(body.summary.availableDays).toBe(7)
    expect(body.summary.unavailableDays).toEqual([])
  })

  it('stores a day with no capacity and names it in the summary', async () => {
    const res = await put({ hours: week({ 1: null, 6: null }), reviewCeiling: 45 })
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.summary.availableDays).toBe(5)
    expect(body.summary.unavailableDays).toEqual(['Monday', 'Saturday'])
    expect(body.summary.reviewCeiling).toBe(45)

    const readBack = await (await read()).json()
    expect(readBack.capacity.hours[1]).toBeNull()
    expect(readBack.capacity.reviewCeiling).toBe(45)
  })

  it('refuses a window that ends before it starts', async () => {
    const res = await put({
      hours: week({ 2: { startMinute: 600, endMinute: 600 } }),
      reviewCeiling: 20,
    })
    expect(res.status).toBe(400)
    const body = await res.json()
    expect(body.ok).toBe(false)
  })

  it('changes no planned block when capacity is written', async () => {
    dbm.replacePlannedBlocks(
      [
        {
          date: '2026-12-02',
          startMinute: 540,
          endMinute: 600,
          minutes: 60,
          courseId: 3,
          label: 'Statistics',
        },
      ],
      { from: '2026-12-01', to: '2026-12-07' },
    )
    const before = dbm.listPlannedBlocks({ from: '2026-12-01', to: '2026-12-07' })
    await put({ hours: week({ 3: null }), reviewCeiling: 15 })
    const after = dbm.listPlannedBlocks({ from: '2026-12-01', to: '2026-12-07' })
    expect(after).toEqual(before)
    expect(after).toHaveLength(1)
  })
})
