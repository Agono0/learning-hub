/**
 * GET/POST /api/study-days against an isolated temp database: the ledger's review count must come from the
 * real revlog query that excludes undone reviews, and must drop after an undo even though the stored row
 * kept the higher number. This is the SQL wiring the pure ledger tests cannot see. CI only.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-study-days-')), 'api.db')

let H: {
  get: typeof import('@/server/handlers/study-days/route').GET
  post: typeof import('@/server/handlers/study-days/route').POST
}
let dbm: typeof import('@learning-hub/db')

beforeAll(async () => {
  const route = await import('@/server/handlers/study-days/route')
  H = { get: route.GET, post: route.POST }
  dbm = await import('@learning-hub/db')
  dbm.db.insert(dbm.decks).values({ id: 1, name: 'Study days deck' }).onConflictDoNothing().run()
  dbm.db
    .insert(dbm.cards)
    .values({
      id: 1,
      deckId: 1,
      type: 'basic',
      content: { basic: { front: 'f', back: 'b' } },
      tags: [],
      state: 2,
      due: new Date().toISOString(),
    })
    .onConflictDoNothing()
    .run()
})

const url = '/api/study-days?zone=UTC&dayStartHour=0'
const get = () => H.get(Req(`http://localhost${url}`))
const todayOf = (j: { today: string }) => j.today

describe('/api/study-days', () => {
  it('review undo lowers the ledger count even though the stored row kept the higher number', async () => {
    const base = Date.now()
    for (let i = 0; i < 3; i++) {
      dbm.db
        .insert(dbm.revlog)
        .values({
          id: base + i,
          cardId: 1,
          rating: 3,
          state: 2,
          elapsedDays: 0,
          scheduledDays: 1,
          timeMs: 1000,
          confidence: 1,
          reviewedAt: new Date().toISOString(),
        })
        .run()
    }
    const first = await (await get()).json()
    const today = todayOf(first)
    expect(first.snapshots.find((s: { dayKey: string }) => s.dayKey === today).reviewsDone).toBe(3)

    // Persist today's numbers (the stored row now holds 3).
    const saved = await H.post(
      Req('http://localhost/api/study-days', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ zone: 'UTC', dayStartHour: 0, day: today }),
      }),
    )
    expect(saved.status).toBe(200)
    expect(dbm.studyDaysRepo.listStudyDays(today)[0]?.reviewsDone).toBe(3)

    // Undo one review: the real revlog_undos row the app writes.
    dbm.db.insert(dbm.revlogUndos).values({ revlogId: base, cardId: 1 }).run()
    const after = await (await get()).json()
    expect(after.snapshots.find((s: { dayKey: string }) => s.dayKey === today).reviewsDone).toBe(2)
    // The stored high-water number is untouched, so the ledger is not reading it.
    expect(dbm.studyDaysRepo.listStudyDays(today)[0]?.reviewsDone).toBe(3)
  })

  it('refuses closing a day that has not ended, and a bad zone', async () => {
    const j = await (await get()).json()
    const send = (body: unknown) =>
      H.post(
        Req('http://localhost/api/study-days', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(body),
        }),
      )
    const open = await send({
      zone: 'UTC',
      dayStartHour: 0,
      day: j.today,
      status: 'closed',
      promptId: 'a',
    })
    expect(open.status).toBe(400)
    const badZone = await H.get(Req('http://localhost/api/study-days?zone=Mars/Base'))
    expect(badZone.status).toBe(400)
  })
})
