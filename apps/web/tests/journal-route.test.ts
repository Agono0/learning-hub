/**
 * /api/journal handler tests: create, update, validation, delete and the rewrite-after-delete
 * XP rule, against a real temp database.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'
import { OwnerRequest as Request } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-journal-route-')), 'journal.db')

type Modules = {
  route: typeof import('../src/server/handlers/journal/route')
  db: typeof import('@learning-hub/db')
}
let M: Modules

beforeAll(async () => {
  M = {
    route: await import('../src/server/handlers/journal/route'),
    db: await import('@learning-hub/db'),
  }
})

function send(method: string, url: string, body?: unknown): Request {
  return Req(`http://localhost${url}`, {
    method,
    headers: body !== undefined ? { 'content-type': 'application/json' } : undefined,
    body: body !== undefined ? JSON.stringify(body) : undefined,
  })
}
/**
 * Dates are relative to today because JRA-203 refuses anything more than seven days
 * back: a fixed November date would now be outside the window and the test would be
 * asserting the wrong thing.
 */
const daysAgo = (n: number): string =>
  new Date(Date.now() - n * 86_400_000).toISOString().slice(0, 10)
const D0 = daysAgo(0)
const D1 = daysAgo(1)
const D2 = daysAgo(2)
const D3 = daysAgo(3)

const post = (body: unknown) => M.route.POST(send('POST', '/api/journal', body))
const del = (query: string) => M.route.DELETE(send('DELETE', `/api/journal${query}`))
const journalXp = () =>
  M.db.db
    .select()
    .from(M.db.xpEvents)
    .all()
    .filter((e) => e.source === 'journal').length

describe('POST /api/journal', () => {
  it('creates the day with 201 and 15 XP, then updates with 200 and 0 XP', async () => {
    const first = await post({ date: D0, mood: 4, smallWins: 'x' })
    expect(first.status).toBe(201)
    expect(await first.json()).toMatchObject({ created: true, xpAwarded: 15 })
    const second = await post({ date: D0, mood: 4, smallWins: 'y' })
    expect(second.status).toBe(200)
    expect(await second.json()).toMatchObject({ created: false, xpAwarded: 0 })
  })

  it('rejects an empty entry with 400', async () => {
    const res = await post({ date: D2 })
    expect(res.status).toBe(400)
    const body = (await res.json()) as { errors: string[] }
    expect(body.errors.join(' ')).toContain('Write something')
  })

  it('accepts 2000/4000 characters and rejects one more with 400', async () => {
    expect((await post({ date: D3, smallWins: 'a'.repeat(2001) })).status).toBe(400)
    expect((await post({ date: D3, gratitude: 'a'.repeat(2001) })).status).toBe(400)
    expect((await post({ date: D3, worryDump: 'a'.repeat(4001) })).status).toBe(400)
    const ok = await post({
      date: D3,
      smallWins: 'a'.repeat(2000),
      worryDump: 'a'.repeat(4000),
    })
    expect(ok.status).toBe(201)
  })
})

describe('DELETE /api/journal', () => {
  it('deletes an existing day: 200, row gone, tombstone recorded, XP kept', async () => {
    await post({ date: D0, smallWins: 'to delete' })
    const xpBefore = journalXp()
    const res = await del(`?date=${D0}`)
    expect(res.status).toBe(200)
    expect(await res.json()).toEqual({ deleted: true, date: D0 })
    expect(M.db.getJournalEntry(D0)).toBeNull()
    const tomb = M.db
      .getRawDb()
      .prepare('SELECT COUNT(*) AS n FROM sync_tombstones WHERE table_name = ? AND record_key = ?')
      .get('journal_entries', `date:${D0}:type:`) as { n: number }
    expect(tomb.n).toBe(1)
    expect(journalXp()).toBe(xpBefore)
  })

  it('returns 404 for a day with no entry', async () => {
    const res = await del(`?date=${D1}`)
    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ error: 'No entry for that date.' })
  })

  it.each(['', '?date=bad', '?date=2026-02-31'])('returns 400 for %s', async (query) => {
    expect((await del(query)).status).toBe(400)
  })

  it('rewrite after delete pays 0 XP', async () => {
    await post({ date: D2, smallWins: 'first' })
    await del(`?date=${D2}`)
    const xpBefore = journalXp()
    const res = await post({ date: D2, smallWins: 'again' })
    expect(res.status).toBe(201)
    expect(await res.json()).toMatchObject({ created: true, xpAwarded: 0 })
    expect(journalXp()).toBe(xpBefore)
  })
})
