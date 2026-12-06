/**
 * DELETE /api/planner/blocks/:id (spec 19.2 PLN-110, 19.24 PLN-323): one block leaves, the rest of
 * its day stays exactly as it was.
 *
 * Why this route exists: the two deletes the planner already had are the wrong shape for one block.
 * DELETE /api/study-plan removes the saved plan, not the stored blocks; POST /api/planner/blocks
 * replaces a range from the weekly template, so a block it does not know about survives and one it
 * does know about comes back. A block that arrived from an import therefore had no way out.
 *
 * The assertions are about the neighbours: their ids, times, status and seconds are read before and
 * after, because "one block went" is only true if nothing else moved with it.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, beforeEach, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-block-delete-')), 'p.db')

let owner: Awaited<ReturnType<typeof import('./helpers/principal').makeTestOwner>>
let route: typeof import('../src/server/handlers/planner/blocks/[id]/route')
let dbm: typeof import('@learning-hub/db')

const day = '2026-12-02'
const stored = () => dbm.listPlannedBlocks({ from: day, to: day })

/** The [id] handler reads its id from the route params, which Next hands over as a promise. */
const remove = (id: string) =>
  route.DELETE(owner.request(`/api/planner/blocks/${id}`, { method: 'DELETE' }), {
    params: Promise.resolve({ id }),
  })

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
  const { makeTestOwner } = await import('./helpers/principal')
  owner = await makeTestOwner()
  route = await import('../src/server/handlers/planner/blocks/[id]/route')
})

beforeEach(() => {
  dbm.replacePlannedBlocks(
    [
      {
        date: day,
        startMinute: 540,
        endMinute: 600,
        minutes: 60,
        courseId: 7,
        label: 'Statistics',
      },
      { date: day, startMinute: 600, endMinute: 660, minutes: 60, courseId: 8, label: 'Algebra' },
      { date: day, startMinute: 660, endMinute: 720, minutes: 60, courseId: 9, label: 'Geometry' },
    ],
    { from: day, to: day },
  )
})

describe('DELETE /api/planner/blocks/:id', () => {
  it('401 without a session', async () => {
    const res = await route.DELETE(
      new Request(`http://localhost:3000/api/planner/blocks/1`, {
        method: 'DELETE',
        headers: { host: 'localhost:3000', 'sec-fetch-site': 'same-origin' },
      }),
      { params: Promise.resolve({ id: '1' }) },
    )
    expect(res.status).toBe(401)
    expect(stored()).toHaveLength(3)
  })

  it('removes the one block and says which day it was on', async () => {
    const middle = stored()[1]!
    const res = await remove(String(middle.id))
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ ok: true, id: middle.id, date: day })
    expect(stored().map((block) => block.label)).toEqual(['Statistics', 'Geometry'])
  })

  it('leaves the neighbours untouched: same ids, times, status and seconds', async () => {
    const before = stored()
    const [first, middle, last] = before as [
      (typeof before)[0],
      (typeof before)[0],
      (typeof before)[0],
    ]
    // A neighbour that a session has already touched: deleting the block between them must not
    // reset it or move it.
    dbm.setPlannedBlockStatus(first.id, 'done', { times: { actualSeconds: 2700 } })
    const expected = stored()

    expect((await remove(String(middle.id))).status).toBe(200)

    const after = stored()
    expect(after.map((block) => block.id)).toEqual([first.id, last.id])
    expect(after).toEqual(expected.filter((block) => block.id !== middle.id).map((block) => block))
    const kept = after[0]!
    expect(kept.startMinute).toBe(first.startMinute)
    expect(kept.endMinute).toBe(first.endMinute)
    expect(kept.status).toBe('done')
    expect(kept.actualSeconds).toBe(2700)
  })

  it('an id that is already gone answers 404 and writes nothing', async () => {
    const middle = stored()[1]!
    expect((await remove(String(middle.id))).status).toBe(200)
    const remaining = stored()

    expect((await remove(String(middle.id))).status).toBe(404)
    expect(stored()).toEqual(remaining)
  })

  it('an id that is not a number answers 404 rather than reaching the database', async () => {
    expect((await remove('not-a-block')).status).toBe(404)
    expect(stored()).toHaveLength(3)
  })
})
