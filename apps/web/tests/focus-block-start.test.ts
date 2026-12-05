/**
 * Starting a focus session from a plan block, and the `?course=` subject link (F14, F6; spec 08
 * file 27 AMB-2702, file 18 AMB-1801). The mapper turns a stored row into the block the rules read,
 * the floor and the once-only warning come from the rule modules, the route marks a block started
 * and says what it held before, and the lane's copy exists in both languages.
 */
import { mkdtempSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  blockState,
  parseBlockStartQuery,
  plannerBlockFromRow,
  zonedInstant,
  type PlannedBlockLike,
} from '@learning-hub/core/focus/plan-handoff/block-mapper'
import { prefill, secondSessionOnBlock } from '@learning-hub/core/focus/plan-handoff/plan-start'
import { prefillFromBlock, shouldWarn } from '@learning-hub/core/focus/start/planner-handoff'
import { en } from '../../../packages/core/src/i18n/catalogs/lanes/foc-block-start'
import { ar } from '../../../packages/core/src/i18n/catalogs/lanes/foc-block-start.ar'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-block-start-')), 'p.db')

const row = (over: Partial<PlannedBlockLike> = {}): PlannedBlockLike => ({
  id: 7,
  date: '2026-12-04',
  planningZone: 'Africa/Cairo',
  startMinute: 9 * 60,
  endMinute: 9 * 60 + 45,
  minutes: 45,
  label: 'Biology - cell division',
  status: null,
  ...over,
})

describe('the row to block mapper', () => {
  it('carries the title, the length and the id', () => {
    const block = plannerBlockFromRow(row())
    expect(block).toMatchObject({
      id: '7',
      subject: 'Biology - cell division',
      plannedMinutes: 45,
      state: 'planned',
    })
    expect(prefillFromBlock(block)).toEqual({
      plannedMinutes: 45,
      taskLabel: 'Biology - cell division',
    })
  })

  it("builds the window from the day and minutes in the block's own zone", () => {
    // Cairo is UTC+2 on 4 December 2026.
    expect(plannerBlockFromRow(row()).window).toEqual({
      start: '2026-12-04T07:00:00.000Z',
      end: '2026-12-04T07:45:00.000Z',
    })
    expect(zonedInstant('2026-12-04', 0, 'UTC')).toBe('2026-12-04T00:00:00.000Z')
    expect(zonedInstant('2026-12-04', 1440, 'UTC')).toBe('2026-12-05T00:00:00.000Z')
    // The wall clock holds across a clock change: New York is UTC-5 in winter, UTC-4 in summer.
    expect(zonedInstant('2026-12-04', 600, 'America/New_York')).toBe('2026-12-04T15:00:00.000Z')
    expect(zonedInstant('2026-07-04', 600, 'America/New_York')).toBe('2026-07-04T14:00:00.000Z')
  })

  it("uses the reader's zone when the row recorded none, and no window when none is usable", () => {
    const noZone = row({ planningZone: null })
    expect(plannerBlockFromRow(noZone, { fallbackZone: 'UTC' }).window?.start).toBe(
      '2026-12-04T09:00:00.000Z',
    )
    expect(plannerBlockFromRow(noZone).window).toBeNull()
    expect(plannerBlockFromRow(row({ planningZone: 'Not/AZone' })).window).toBeNull()
  })

  it("reads the status column as the rule's state", () => {
    expect(blockState(null)).toBe('planned')
    expect(blockState('in-progress')).toBe('started')
    expect(blockState('done')).toBe('done')
    expect(blockState('something-else')).toBe('planned')
  })
})

describe('the start from a block', () => {
  it('prefills 45 minutes and the title for a 45 minute block', () => {
    const from = prefillFromBlock(plannerBlockFromRow(row()))
    const start = prefill({ title: from.taskLabel ?? '', minutes: from.plannedMinutes })
    expect(start).toMatchObject({ taskLabel: 'Biology - cell division', plannedMinutes: 45 })
    expect(start.notes).toEqual([])
  })

  it('starts a 3 minute block at 5 with the stated note', () => {
    const start = prefill({ title: 'Quick review', minutes: 3 })
    expect(start.plannedMinutes).toBe(5)
    expect(start.notes).toEqual(['A block shorter than 5 min starts at 5 min.'])
  })

  it('warns once when the start is outside the window, and never inside it', () => {
    const block = plannerBlockFromRow(row())
    expect(shouldWarn('2026-12-04T05:00:00.000Z', block, false)).toBe(true)
    expect(shouldWarn('2026-12-04T05:00:00.000Z', block, true)).toBe(false)
    expect(shouldWarn('2026-12-04T07:10:00.000Z', block, false)).toBe(false)
    expect(
      shouldWarn(
        '2026-12-04T05:00:00.000Z',
        plannerBlockFromRow(row({ planningZone: null })),
        false,
      ),
    ).toBe(false)
  })

  it('asks once on a second session and keeps one status', () => {
    expect(secondSessionOnBlock(true)).toEqual({ asksOnce: true, statuses: 1 })
    expect(secondSessionOnBlock(false).asksOnce).toBe(false)
  })
})

describe('the start link', () => {
  it('reads a block id and a course with its label', () => {
    expect(parseBlockStartQuery('12', 'bio-101', 'Biology 101')).toEqual({
      blockId: 12,
      subject: { id: 'bio-101', label: 'Biology 101' },
    })
  })

  it('refuses a block id that is not a positive whole number', () => {
    for (const bad of ['0', '-3', '1.5', 'abc', '', '9'.repeat(13)]) {
      expect(parseBlockStartQuery(bad, null, null).blockId).toBeNull()
    }
    expect(parseBlockStartQuery(null, null, null)).toEqual({ blockId: null, subject: null })
  })

  it('shows the id when the link has no label, and bounds a long label', () => {
    expect(parseBlockStartQuery(null, 'c9', null).subject).toEqual({ id: 'c9', label: 'c9' })
    expect(parseBlockStartQuery(null, 'c9', 'x'.repeat(500)).subject?.label).toHaveLength(120)
    expect(parseBlockStartQuery(null, '', 'Orphan label').subject).toBeNull()
  })
})

describe('GET and PATCH /api/planner/blocks/:id', () => {
  let owner: Awaited<ReturnType<typeof import('./helpers/principal').makeTestOwner>>
  let route: typeof import('../src/server/handlers/planner/blocks/[id]/route')
  let dbm: typeof import('@learning-hub/db')
  let id = 0

  beforeAll(async () => {
    dbm = await import('@learning-hub/db')
    await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
    const { makeTestOwner } = await import('./helpers/principal')
    owner = await makeTestOwner()
    route = await import('../src/server/handlers/planner/blocks/[id]/route')
    dbm.replacePlannedBlocks(
      [
        {
          date: '2026-12-04',
          planningZone: 'Africa/Cairo',
          startMinute: 540,
          endMinute: 585,
          minutes: 45,
          courseId: null,
          label: 'Biology - cell division',
        },
      ],
      { from: '2026-12-04', to: '2026-12-04' },
    )
    id = dbm.listPlannedBlocks({ from: '2026-12-04', to: '2026-12-04' })[0]!.id
  })

  const ctx = (value: string) => ({ params: Promise.resolve({ id: value }) })
  const get = (value: string) =>
    route.GET(owner.request(`/api/planner/blocks/${value}`), ctx(value))
  const patch = (value: string, json: unknown) =>
    route.PATCH(
      owner.request(`/api/planner/blocks/${value}`, { method: 'PATCH', json }),
      ctx(value),
    )

  it('401 without a session', async () => {
    const res = await route.GET(
      new Request(`http://localhost:3000/api/planner/blocks/${id}`, {
        headers: { host: 'localhost:3000', 'sec-fetch-site': 'same-origin' },
      }),
      ctx(String(id)),
    )
    expect(res.status).toBe(401)
  })

  it('reads one block, and 404s on an unknown or malformed id', async () => {
    const res = await get(String(id))
    expect(res.status).toBe(200)
    expect((await res.json()).block).toMatchObject({
      id,
      label: 'Biology - cell division',
      minutes: 45,
    })
    expect((await get('999999')).status).toBe(404)
    expect((await get('abc')).status).toBe(404)
  })

  it('marks the block in progress and says what it held before', async () => {
    const first = await patch(String(id), { status: 'in-progress' })
    expect(first.status).toBe(200)
    const one = await first.json()
    expect(one.previousStatus).toBeNull()
    expect(one.block.status).toBe('in-progress')
    const second = await (await patch(String(id), { status: 'in-progress' })).json()
    expect(second.previousStatus).toBe('in-progress')
    const stored = dbm.getPlannedBlock(id)!
    expect(stored).toMatchObject({ status: 'in-progress', startMinute: 540, endMinute: 585 })
  })

  it('refuses any other status or field, and 404s on an unknown block', async () => {
    expect((await patch(String(id), { status: 'done' })).status).toBe(400)
    expect((await patch(String(id), { status: 'in-progress', minutes: 1 })).status).toBe(400)
    expect((await patch('999999', { status: 'in-progress' })).status).toBe(404)
  })
})

describe('the copy and the surfaces', () => {
  it('has every key in both languages, with Arabic that is not the English', () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort())
    for (const key of Object.keys(en)) {
      expect(key.startsWith('focBlockStart.')).toBe(true)
      expect(ar[key]).not.toBe(en[key])
      expect(ar[key]).toMatch(/[\u0600-\u06FF]/)
    }
  })

  it('every key the surfaces use is in the lane', () => {
    const files = [
      '../src/components/planner/TodayBlocksCard.tsx',
      '../src/components/focus/FocusLifecycle.tsx',
      '../app/focus/page.tsx',
    ]
    const used = new Set<string>()
    for (const f of files) {
      const text = readFileSync(join(__dirname, f), 'utf8')
      for (const m of text.matchAll(/'(focBlockStart\.[A-Za-z.]+)'/g)) used.add(m[1]!)
    }
    expect(used.size).toBeGreaterThan(0)
    for (const key of used) expect(en[key], key).toBeTypeOf('string')
  })

  it('the planner card links each block to the focus screen by its id', () => {
    const text = readFileSync(
      join(__dirname, '../src/components/planner/TodayBlocksCard.tsx'),
      'utf8',
    )
    expect(text).toContain('href={`/focus?block=${b.id}`}')
  })

  it('the record carries the block id and the course', () => {
    const text = readFileSync(join(__dirname, '../src/components/focus/FocusLifecycle.tsx'), 'utf8')
    expect(text).toContain('blockId: link?.blockId')
    expect(text).toContain('courseId: link?.courseId')
  })
})
