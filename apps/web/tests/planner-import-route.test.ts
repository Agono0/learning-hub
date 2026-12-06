/**
 * POST /api/planner/import.ics (spec 19.8 PLN-171): the preview says what would happen, applying
 * writes it once, and importing the same file again changes nothing.
 */
import { en as l2PagesCollabEn } from '@learning-hub/core/i18n/catalogs/lanes/l2-pages-collab'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { buildPlanIcs } from '@learning-hub/core'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-import-ics-')), 'p.db')

let owner: Awaited<ReturnType<typeof import('./helpers/principal').makeTestOwner>>
let dbm: typeof import('@learning-hub/db')
let route: typeof import('../src/server/handlers/planner/import.ics/route')

/** A same-origin POST as the owner: `owner.request` builds the Request, the route answers it. */
const post = (body: unknown) =>
  route.POST(owner.request('/api/planner/import.ics', { method: 'POST', json: body }))

const NOW = new Date('2026-12-05T10:00:00Z')
const ZONE = 'Africa/Cairo'

const file = (
  items: { id: string; title: string; day: string; startMinute: number; minutes: number }[],
) => {
  const built = buildPlanIcs({
    items: items.map((i) => ({ ...i, kind: 'block' as const })),
    zone: ZONE,
    now: NOW,
  })
  if (!built.ok) throw new Error(built.reason)
  return built.text
}

const one = [
  { id: 'u1', title: 'Statistics, chapter 3', day: '2026-12-07', startMinute: 540, minutes: 60 },
]

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
  const { makeTestOwner } = await import('./helpers/principal')
  owner = await makeTestOwner()
  route = await import('../src/server/handlers/planner/import.ics/route')
})

describe('POST /api/planner/import.ics', () => {
  it('refuses an anonymous caller', async () => {
    const res = await route.POST(
      new Request('http://x/api/planner/import.ics', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ ics: 'x', zone: ZONE }),
      }),
    )
    expect([401, 403]).toContain(res.status)
  })

  it('previews what a file would add, and writes nothing', async () => {
    const res = await post({ ics: file(one), zone: ZONE })
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.preview.counts).toMatchObject({ add: 1, update: 0, skip: 0, refuse: 0 })
    expect(body.preview.entries[0]).toMatchObject({
      day: '2026-12-07',
      startMinute: 540,
      action: 'add',
    })
    expect(dbm.listPlannedBlocks({ from: '2026-12-01', to: '2026-12-31' })).toHaveLength(0)
  })

  it('writes the blocks when applied, then treats the same file as a no-op', async () => {
    const first = await post({ ics: file(one), zone: ZONE, apply: true })
    expect((await first.json()).applied).toMatchObject({ added: 1, updated: 0, refused: 0 })
    const stored = dbm.listPlannedBlocks({ from: '2026-12-01', to: '2026-12-31' })
    expect(stored).toHaveLength(1)
    expect(stored[0]).toMatchObject({
      date: '2026-12-07',
      startMinute: 540,
      label: 'Statistics, chapter 3',
      source: 'import',
    })
    expect(stored[0].sourceUid).toBeTruthy()

    const again = await post({ ics: file(one), zone: ZONE, apply: true })
    expect((await again.json()).applied).toMatchObject({ added: 0, updated: 0, unchanged: 1 })
    expect(dbm.listPlannedBlocks({ from: '2026-12-01', to: '2026-12-31' })).toHaveLength(1)
  })

  it('updates the block it came from when the file moved the event, instead of adding one', async () => {
    const moved = await post({
      ics: file([{ ...one[0], day: '2026-12-09', startMinute: 600 }]),
      zone: ZONE,
      apply: true,
    })
    expect((await moved.json()).applied).toMatchObject({ added: 0, updated: 1 })
    const stored = dbm.listPlannedBlocks({ from: '2026-12-01', to: '2026-12-31' })
    expect(stored).toHaveLength(1)
    expect(stored[0]).toMatchObject({ date: '2026-12-09', startMinute: 600 })
  })

  it('refuses an item whose slot is taken, and leaves the block that is there', async () => {
    dbm.replacePlannedBlocks(
      [
        {
          date: '2026-12-11',
          startMinute: 540,
          endMinute: 600,
          minutes: 60,
          courseId: null,
          label: l2PagesCollabEn['threads.filter.mine'],
        },
      ],
      { from: '2026-12-11', to: '2026-12-11' },
    )
    const res = await post({
      ics: file([
        { id: 'u2', title: 'From the file', day: '2026-12-11', startMinute: 540, minutes: 60 },
      ]),
      zone: ZONE,
      apply: true,
    })
    const body = await res.json()
    expect(body.applied.refused).toBe(1)
    const onDay = dbm.listPlannedBlocks({ from: '2026-12-11', to: '2026-12-11' })
    expect(onDay).toHaveLength(1)
    expect(onDay[0].label).toBe(l2PagesCollabEn['threads.filter.mine'])
  })

  it('refuses text that is not a calendar', async () => {
    const res = await post({ ics: 'this is not a calendar', zone: ZONE })
    expect(res.status).toBe(400)
  })
})
