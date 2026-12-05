/**
 * A deck's weekly pattern (spec 10.84 LWD-001 to LWD-003): the owner header is required, a saved
 * pattern is read back, an all-rest week is refused, the preview moves no card, and an uncapped deck
 * has no week number.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { decks, getDb, readDeckWeeklyPattern } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-weekly-pattern-')), 't.db')

const ORIGIN = 'http://localhost:3000'

let R: typeof import('@/server/handlers/decks/[id]/weekly-pattern/route')
let P: typeof import('@/server/handlers/decks/[id]/weekly-pattern/preview/route')
let owner: TestOwner
let deckId: number
let uncappedId: number

const ctx = (id: number) => ({ params: Promise.resolve({ id: String(id) }) })
const get = (id = deckId) =>
  R.GET(owner.request(`/api/decks/${id}/weekly-pattern`, { method: 'GET' }), ctx(id))
const put = (pattern: unknown, id = deckId) =>
  R.PUT(
    owner.request(`/api/decks/${id}/weekly-pattern`, { method: 'PUT', json: { pattern } }),
    ctx(id),
  )
const preview = (pattern: unknown, id = deckId) =>
  P.POST(
    owner.request(`/api/decks/${id}/weekly-pattern/preview`, { method: 'POST', json: { pattern } }),
    ctx(id),
  )

const week = (marks: Record<number, string> = {}) =>
  Array.from({ length: 7 }, (_, i) => marks[i] ?? 'normal')

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  R = await import('@/server/handlers/decks/[id]/weekly-pattern/route')
  P = await import('@/server/handlers/decks/[id]/weekly-pattern/preview/route')
  const db = getDb()
  deckId = db
    .insert(decks)
    .values({ name: 'Weekly drill', maxReviewsPerDay: 20 })
    .returning()
    .all()[0]!.id
  uncappedId = db.insert(decks).values({ name: 'No limit' }).returning().all()[0]!.id
})

describe('reading the pattern', () => {
  it('needs the owner header', async () => {
    const res = await R.GET(
      new Request(`${ORIGIN}/api/decks/${deckId}/weekly-pattern`),
      ctx(deckId),
    )
    expect(res.status).toBeGreaterThanOrEqual(400)
  })

  it('answers the default week and a fourteen day plan for a deck that never set one', async () => {
    const res = await get()
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.isDefault).toBe(true)
    expect(body.pattern).toEqual(week())
    expect(body.cap).toBe(20)
    expect(body.weeklyTarget).toBe(140)
    expect(body.plan).toHaveLength(14)
    expect(body.plan[0].dayKey).toBe(body.dayKey)
  })

  it('answers no week number for a deck with no daily limit', async () => {
    const body = await (await get(uncappedId)).json()
    expect(body.cap).toBeNull()
    expect(body.weeklyTarget).toBeNull()
    expect(body.plan.every((d: { target: unknown }) => d.target === null)).toBe(true)
  })

  it('answers 404 for a deck that does not exist', async () => {
    const res = await get(999_999)
    expect(res.status).toBe(404)
  })
})

describe('saving the pattern', () => {
  it('stores a valid pattern and reads it back', async () => {
    const marks = week({ 0: 'rest', 1: 'lighter' })
    const res = await put(marks)
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.isDefault).toBe(false)
    expect(body.pattern).toEqual(marks)
    expect(body.weeklyTarget).toBe(5 * 20 + 10)
    expect(readDeckWeeklyPattern(deckId)?.pattern).toEqual(marks)
  })

  it('refuses an all-rest week and keeps what was saved', async () => {
    const res = await put(Array(7).fill('rest'))
    expect(res.status).toBe(422)
    expect(readDeckWeeklyPattern(deckId)?.pattern).toEqual(week({ 0: 'rest', 1: 'lighter' }))
  })

  it('refuses a wrong length or an unknown kind', async () => {
    expect((await put(['normal'])).status).toBe(422)
    expect((await put(week({ 2: 'holiday' }))).status).toBe(422)
  })

  it('clears to the default week when every day is normal', async () => {
    const body = await (await put(week())).json()
    expect(body.isDefault).toBe(true)
    expect(readDeckWeeklyPattern(deckId)?.isDefault).toBe(true)
  })

  it('answers 404 when saving to a deck that does not exist', async () => {
    expect((await put(week({ 3: 'rest' }), 999_999)).status).toBe(404)
  })
})

describe('the preview', () => {
  it('says what changes and moves no card, and saves nothing', async () => {
    const before = readDeckWeeklyPattern(deckId)?.pattern
    const current = await (await get()).json()
    const weekdayOfFirst = new Date(`${current.dayKey}T00:00:00Z`).getUTCDay()
    const res = await preview(week({ [weekdayOfFirst]: 'rest' }))
    expect(res.status).toBe(200)
    const { preview: result } = await res.json()
    expect(result.cardsMoved).toBe(0)
    // The same weekday falls twice in fourteen days.
    expect(result.changedDays).toBe(2)
    expect(result.weeklyAfter).toBeLessThan(result.weeklyBefore)
    expect(readDeckWeeklyPattern(deckId)?.pattern).toEqual(before)
  })

  it('refuses an all-rest proposal', async () => {
    expect((await preview(Array(7).fill('rest'))).status).toBe(422)
  })

  it('reports no week number on an uncapped deck', async () => {
    const { preview: result } = await (await preview(week({ 2: 'lighter' }), uncappedId)).json()
    expect(result.changedDays).toBe(2)
    expect(result.weeklyBefore).toBeNull()
    expect(result.weeklyAfter).toBeNull()
  })
})
