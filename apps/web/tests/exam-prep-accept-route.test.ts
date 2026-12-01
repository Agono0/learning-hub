/**
 * Accepting an exam review plan (spec 19.24, PLN-321): a dry run states what it would create and
 * writes nothing, an accept creates dated study blocks labelled with the exam plus one acceptance
 * row, a second accept is refused with the first date instead of doubling the blocks, and the route
 * refuses an anonymous caller.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-accept-route-')), 'a.db')

let owner: Awaited<ReturnType<typeof import('./helpers/principal').makeTestOwner>>
let route: typeof import('../src/server/handlers/exam-prep/accept/route')
let dbm: typeof import('@learning-hub/db')
let examId: number

const day = (offset: number) =>
  new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10)

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
  const { makeTestOwner } = await import('./helpers/principal')
  owner = await makeTestOwner()
  route = await import('../src/server/handlers/exam-prep/accept/route')

  // A real card state: forty studied cards due now, so the planner has something to schedule.
  const db = dbm.getDb()
  const deck = db.insert(dbm.decks).values({ name: 'Statistics' }).returning().get()
  for (let i = 0; i < 40; i++) {
    db.insert(dbm.cards)
      .values({
        deckId: deck.id,
        type: 'basic',
        content: { front: `q${i}`, back: 'a' } as never,
        due: new Date().toISOString(),
        state: 2,
        stability: 2,
        difficulty: 5,
        reps: 3,
        lapses: 0,
        lastReview: new Date(Date.now() - 3 * 86_400_000).toISOString(),
      })
      .run()
  }
  examId = db
    .insert(dbm.examDates)
    .values({ title: 'Statistics final', date: day(14) })
    .returning()
    .get().id
})

const post = (json: unknown) =>
  route.POST(owner.request('/api/exam-prep/accept', { method: 'POST', json }))

const storedBlocks = () => dbm.listPlannedBlocks({ from: day(0), to: day(20) })

describe('POST /api/exam-prep/accept', () => {
  it('401 without a session', async () => {
    const res = await route.POST(
      new Request('http://localhost:3000/api/exam-prep/accept', {
        method: 'POST',
        headers: { host: 'localhost:3000', 'sec-fetch-site': 'same-origin' },
        body: JSON.stringify({ examId }),
      }),
    )
    expect(res.status).toBe(401)
  })

  it('404 for an exam that does not exist', async () => {
    const res = await post({ examId: 9999 })
    expect(res.status).toBe(404)
  })

  it('states the blocks on a dry run and writes nothing', async () => {
    const res = await post({ examId, dryRun: true })
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.dryRun).toBe(true)
    expect(body.willCreate).toBeGreaterThan(0)
    expect(body.willCreate).toBe(body.preview.blocks.length)
    expect(body.preview.totalMinutes).toBe(
      body.preview.blocks.reduce((n: number, b: { minutes: number }) => n + b.minutes, 0),
    )
    expect(storedBlocks()).toHaveLength(0)
    expect(dbm.getPlanAcceptance(examId)).toBeNull()
  })

  it('accepts the plan: dated blocks labelled with the exam, plus one acceptance row', async () => {
    const res = await post({ examId })
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.dryRun).toBe(false)
    expect(body.blockCount).toBeGreaterThan(0)

    const stored = storedBlocks()
    expect(stored).toHaveLength(body.blockCount)
    for (const row of stored) {
      expect(row.source).toBe('exam-prep')
      expect(row.examId).toBe(examId)
      expect(row.label).toContain('Statistics final')
      expect(row.minutes).toBeGreaterThan(0)
      expect(row.endMinute - row.startMinute).toBe(row.minutes)
    }
    // No two blocks of a day start at the same minute, and none runs past midnight.
    const starts = stored.map((r) => `${r.date}@${r.startMinute}`)
    expect(new Set(starts).size).toBe(starts.length)
    expect(stored.every((r) => r.endMinute <= 24 * 60)).toBe(true)

    const acceptance = dbm.getPlanAcceptance(examId)
    expect(acceptance?.blockCount).toBe(body.blockCount)
    expect(acceptance?.totalMinutes).toBe(body.totalMinutes)
  })

  it('refuses a second accept with the date of the first, creating no more blocks', async () => {
    const before = storedBlocks().length
    const res = await post({ examId })
    expect(res.status).toBe(409)
    const body = await res.json()
    expect(body.reason).toBe('already-accepted')
    expect(body.acceptedAt).toBe(dbm.getPlanAcceptance(examId)?.acceptedAt)
    expect(storedBlocks()).toHaveLength(before)
  })

  it('refuses a plan whose every day is a rest day, because it would create nothing', async () => {
    const second = dbm
      .getDb()
      .insert(dbm.examDates)
      .values({ title: 'Rest final', date: day(14) })
      .returning()
      .get().id
    const res = await post({ examId: second, rest: [0, 1, 2, 3, 4, 5, 6] })
    expect(res.status).toBe(422)
    const body = await res.json()
    expect(body.reason).toBe('empty')
    expect(dbm.getPlanAcceptance(second)).toBeNull()
  })
})
