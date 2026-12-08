/**
 * PATCH /api/planner/blocks/:id { date } (spec 08.05 AMB-504 rule 3): the night guard's "schedule for
 * tomorrow" as a real move.
 *
 * Why this route answers a day key: the guard used to print "Moved to tomorrow" and write nothing.
 * Moving a block to another day had no path at all: DELETE takes the block away, POST
 * /api/planner/blocks rebuilds a range from the weekly template, and /api/planner/reschedule moves
 * blocks inside one day. The row here keeps its id, so the block that comes back is the block that
 * left, and the day it left keeps every other block.
 *
 * The assertions are about the neighbours and about the refusals: a block that already has time on
 * it is not carried across dates, and a day with no room writes nothing rather than dropping the
 * block on top of another one.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-block-move-')), 'p.db')

let owner: Awaited<ReturnType<typeof import('./helpers/principal').makeTestOwner>>
let route: typeof import('../src/server/handlers/planner/blocks/[id]/route')
let dbm: typeof import('@learning-hub/db')

const tonight = '2026-12-03'
const tomorrow = '2026-12-04'

// Fixture tokens, not copy: the labels are rows in the test's own database, and a catalog
// sentence here would read as an assertion on the app's words (#3751).
const MOVING = 'fixture-alpha'

const stored = () => dbm.listPlannedBlocks({ from: tonight, to: tomorrow })
const snapshot = () => JSON.stringify(stored())

/**
 * Empty the table first. A rebuild keeps a row a person moved and keeps a row's state in its slot,
 * so it is not a reset: without this, what one test left behind is what the next one starts with.
 */
const clear = () => dbm.db.delete(dbm.plannedBlocks).run()

const seed = (extra: Parameters<typeof dbm.replacePlannedBlocks>[0] = []) => {
  clear()
  return dbm.replacePlannedBlocks(
    [
      // The block the guard would move: 21:00 to 21:45, still open.
      { date: tonight, startMinute: 1260, endMinute: 1305, minutes: 45, courseId: 7, label: MOVING },
      // A neighbour on the same day, which a move must leave exactly as it is.
      { date: tonight, startMinute: 540, endMinute: 600, minutes: 60, courseId: 8, label: 'fixture-beta' },
      // Tomorrow already has its own blocks, so the move has to find a slot rather than land on one.
      { date: tomorrow, startMinute: 540, endMinute: 600, minutes: 60, courseId: 9, label: 'fixture-gamma' },
      { date: tomorrow, startMinute: 600, endMinute: 660, minutes: 60, courseId: 10, label: 'fixture-delta' },
      ...extra,
    ],
    { from: tonight, to: tomorrow },
  )
}

const move = (id: string, date: string) =>
  route.PATCH(
    owner.request(`/api/planner/blocks/${id}`, { method: 'PATCH', json: { date } }),
    { params: Promise.resolve({ id }) },
  )

const moving = () => stored().find((block) => block.label === MOVING)!

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
  const { makeTestOwner } = await import('./helpers/principal')
  owner = await makeTestOwner()
  route = await import('../src/server/handlers/planner/blocks/[id]/route')
})

beforeEach(() => {
  seed()
})

describe('PATCH /api/planner/blocks/:id { date }', () => {
  it('401 without a session', async () => {
    const res = await route.PATCH(
      new Request(`http://localhost:3000/api/planner/blocks/1`, {
        method: 'PATCH',
        headers: { host: 'localhost:3000', 'sec-fetch-site': 'same-origin' },
        body: JSON.stringify({ date: tomorrow }),
      }),
      { params: Promise.resolve({ id: '1' }) },
    )
    expect(res.status).toBe(401)
    expect(stored()).toHaveLength(4)
  })

  it('moves the one block to the earliest free time on the next day and keeps its id', async () => {
    const before = moving()
    const res = await move(String(before.id), tomorrow)
    expect(res.status).toBe(200)
    const body = (await res.json()) as Record<string, unknown>
    expect(body.moved).toBe(true)
    expect(body.from).toEqual({
      date: tonight,
      startMinute: 1260,
      endMinute: 1305,
    })
    const after = moving()
    expect(after.id).toBe(before.id)
    expect(after.date).toBe(tomorrow)
    // 06:00 is the earliest free time tomorrow that holds 45 minutes.
    expect({ startMinute: after.startMinute, endMinute: after.endMinute }).toEqual({
      startMinute: 360,
      endMinute: 405,
    })
    expect(after.minutes).toBe(45)
    expect(after.label).toBe(MOVING)
  })

  it('leaves the day it left and the day it joined otherwise untouched', async () => {
    const before = stored().filter((block) => block.label !== MOVING)
    await move(String(moving().id), tomorrow)
    const after = stored().filter((block) => block.label !== MOVING)
    expect(after).toEqual(before)
  })

  it('says so and writes nothing when the block is already on that day', async () => {
    const before = snapshot()
    const res = await move(String(moving().id), tonight)
    expect(res.status).toBe(200)
    expect(((await res.json()) as Record<string, unknown>).moved).toBe(false)
    expect(snapshot()).toBe(before)
  })

  it('refuses a block that already has time on it and writes nothing', async () => {
    const block = moving()
    dbm.setPlannedBlockStatus(block.id, 'in-progress')
    const before = snapshot()
    const res = await move(String(block.id), tomorrow)
    expect(res.status).toBe(409)
    expect(((await res.json()) as Record<string, unknown>).code).toBe('block_has_time')
    expect(snapshot()).toBe(before)
  })

  it('refuses a day with no room for the block and writes nothing', async () => {
    // Tomorrow filled from 06:00 to 23:00 in whole hours, and nothing else on it, so no gap holds
    // 45 minutes and no two rows share a start minute.
    const full: Parameters<typeof dbm.replacePlannedBlocks>[0] = [
      { date: tonight, startMinute: 1260, endMinute: 1305, minutes: 45, courseId: 7, label: MOVING },
      { date: tonight, startMinute: 540, endMinute: 600, minutes: 60, courseId: 8, label: 'fixture-beta' },
    ]
    for (let minute = 360; minute + 60 <= 1380; minute += 60) {
      full.push({
        date: tomorrow,
        startMinute: minute,
        endMinute: minute + 60,
        minutes: 60,
        courseId: 9,
        label: `fixture-fill-${minute}`,
      })
    }
    clear()
    dbm.replacePlannedBlocks(full, { from: tonight, to: tomorrow })
    const before = snapshot()
    const res = await move(String(moving().id), tomorrow)
    expect(res.status).toBe(409)
    expect(((await res.json()) as Record<string, unknown>).code).toBe('no_room_on_day')
    expect(snapshot()).toBe(before)
  })

  it('404 for a block that is gone', async () => {
    const res = await move('999999', tomorrow)
    expect(res.status).toBe(404)
  })
})
