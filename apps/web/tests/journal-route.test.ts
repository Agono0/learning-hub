/**
 * /api/journal handler tests: create, update, validation, delete and the rewrite-after-delete
 * XP rule, against a real temp database.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { JOURNAL_BACKDATE_WINDOW_DAYS, JOURNAL_FIELD_LIMITS } from '@learning-hub/core/journal'
import { en as inboxInsights } from '@learning-hub/core/i18n/catalogs/lanes/l10b-inbox-insights'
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

  // The numbers come from the constant the handler validates against, so moving a limit moves
  // the test with it and the boundary stays pinned instead of going stale at 2000/4000.
  it('accepts exactly the field limits and rejects one character more with 400', async () => {
    const short = JOURNAL_FIELD_LIMITS.smallWins
    const long = JOURNAL_FIELD_LIMITS.worryDump
    expect((await post({ date: D3, smallWins: 'a'.repeat(short + 1) })).status).toBe(400)
    expect((await post({ date: D3, gratitude: 'a'.repeat(short + 1) })).status).toBe(400)
    expect((await post({ date: D3, worryDump: 'a'.repeat(long + 1) })).status).toBe(400)
    const ok = await post({
      date: D3,
      smallWins: 'a'.repeat(short),
      worryDump: 'a'.repeat(long),
    })
    expect(ok.status).toBe(201)
  })

  it('names the field and the limit in the 400, so the message cannot drift from the constant', async () => {
    const res = await post({ date: D3, worryDump: 'a'.repeat(JOURNAL_FIELD_LIMITS.worryDump + 1) })
    expect(res.status).toBe(400)
    const body = (await res.json()) as { errors: string[] }
    expect(body.errors).toEqual([
      `Worry dump must be at most ${JOURNAL_FIELD_LIMITS.worryDump} characters.`,
    ])
  })
})

describe('DELETE /api/journal', () => {
  it('refuses a future day, and the day past the window, with the constant in the message', async () => {
    const future = await post({ date: daysAgo(-1), smallWins: 'x' })
    expect(future.status).toBe(400)
    const futureBody = (await future.json()) as {
      code: string
      error: string
      messageId: string
      params?: unknown
    }
    expect(futureBody.code).toBe('journal.date.future')
    expect(futureBody.error).toBe('You cannot write a journal entry for a future day.')
    // The future refusal carries no number, so it carries no params - a placeholder without its
    // value is how `{days}` ends up on a screen.
    expect(futureBody.messageId).toBe(futureBody.code)
    expect(Object.hasOwn(inboxInsights, futureBody.messageId)).toBe(true)
    expect(futureBody.params).toBeUndefined()

    // The last day inside the window is accepted; the next one back is refused and says how far
    // back the window reaches, read from the constant rather than repeated as 7.
    expect(
      (await post({ date: daysAgo(JOURNAL_BACKDATE_WINDOW_DAYS), smallWins: 'x' })).status,
    ).toBe(201)
    const past = await post({ date: daysAgo(JOURNAL_BACKDATE_WINDOW_DAYS + 1), smallWins: 'x' })
    expect(past.status).toBe(400)
    const pastBody = (await past.json()) as {
      code: string
      error: string
      messageId: string
      params?: { days?: number }
    }
    expect(pastBody.code).toBe('journal.date.too_old')
    expect(pastBody.error).toBe(
      `Journal entries can be written up to ${JOURNAL_BACKDATE_WINDOW_DAYS} days back.`,
    )
    // The code the client receives is the key the catalogs hold. Before this, the handler sent
    // `journal.date.too_old` while the entry was spelled `journal.date.tooOld`, so no renderer
    // could ask for the sentence: a localized screen had nothing to show but the English fallback.
    expect(pastBody.messageId).toBe(pastBody.code)
    expect(Object.hasOwn(inboxInsights, pastBody.messageId)).toBe(true)
    expect(String(inboxInsights[pastBody.messageId] ?? '')).toContain('{days}')
    expect(pastBody.params).toEqual({ days: JOURNAL_BACKDATE_WINDOW_DAYS })
  })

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
      .get('journal_entries', `date:${D0}:owner:default:type:`) as { n: number }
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
