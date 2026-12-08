import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'
import { OwnerRequest as Request } from './helpers/principal'
const authed = (url: string, init?: RequestInit) =>
  new Request(url, { ...init, headers: { ...ownerHeaders(), ...(init?.headers ?? {}) } })

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-quotes-library-')), 'q.db')

type Quotes = typeof import('../src/server/handlers/quotes/route')
type Item = typeof import('../src/server/handlers/quotes/[id]/route')
type Pins = typeof import('../src/server/handlers/goals/[id]/quotes/route')
let quotes: Quotes
let item: Item
let pins: Pins
let db: typeof import('@learning-hub/db')

const req = (method: string, body?: unknown, url = 'http://localhost/api/quotes') =>
  authed(url, {
    method,
    headers: { 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const params = (id: number | string) => ({ params: Promise.resolve({ id: String(id) }) })

beforeAll(async () => {
  quotes = await import('../src/server/handlers/quotes/route')
  item = await import('../src/server/handlers/quotes/[id]/route')
  pins = await import('../src/server/handlers/goals/[id]/quotes/route')
  db = await import('@learning-hub/db')
})

describe('POST /api/quotes', () => {
  it('normalises tags on write', async () => {
    const res = await quotes.POST(
      req('POST', {
        text: 'Tag me well',
        author: 'Tagger',
        tags: ['Focus', ' focus ', '', 'Deep Work'],
      }),
    )
    expect(res.status).toBe(201)
    const { quote } = (await res.json()) as { quote: { tags: string[]; language: string } }
    expect(quote.tags).toEqual(['focus', 'deep work'])
    expect(quote.language).toBe('en')
  })

  it('rejects a context over the cap', async () => {
    const res = await quotes.POST(
      req('POST', { text: 'Long context', author: 'Writer', context: 'x'.repeat(281) }),
    )
    expect(res.status).toBe(400)
  })

  it('rejects a duplicate with 409, ignoring case and edge spacing', async () => {
    await quotes.POST(req('POST', { text: 'Only once', author: 'Solo Author' }))
    const res = await quotes.POST(req('POST', { text: '  only ONCE ', author: 'solo author' }))
    expect(res.status).toBe(409)
  })
})

describe('GET /api/quotes daily', () => {
  it('uses the date the browser sends and rejects a malformed one', async () => {
    const ok = await quotes.GET(authed('http://localhost/api/quotes?mode=daily&date=2026-03-05'))
    const body = (await ok.json()) as { date: string }
    expect(body.date).toBe('2026-03-05')
    const bad = await quotes.GET(authed('http://localhost/api/quotes?mode=daily&date=tomorrow'))
    expect(bad.status).toBe(400)
  })

  it('skips hidden quotes in the daily pick but still lists them', async () => {
    const created = await quotes.POST(req('POST', { text: 'Hide this one', author: 'Hidden Hand' }))
    const { quote } = (await created.json()) as { quote: { id: number } }
    const hide = await item.PUT(req('PUT', { hidden: true }), params(quote.id))
    expect(hide.status).toBe(200)
    for (let d = 1; d <= 28; d++) {
      const day = `2026-02-${String(d).padStart(2, '0')}`
      const res = await quotes.GET(authed(`http://localhost/api/quotes?mode=daily&date=${day}`))
      const body = (await res.json()) as { quote: { id: number } | null }
      expect(body.quote?.id).not.toBe(quote.id)
    }
    const all = await quotes.GET(authed('http://localhost/api/quotes?mode=all'))
    const list = (await all.json()) as { quotes: Array<{ id: number }> }
    expect(list.quotes.some((q) => q.id === quote.id)).toBe(true)
  })
})

describe('PUT and DELETE /api/quotes/[id]', () => {
  it('edits a user quote and rejects an empty body', async () => {
    const created = await quotes.POST(req('POST', { text: 'Typo quote', author: 'Editor' }))
    const { quote } = (await created.json()) as { quote: { id: number } }
    const res = await item.PUT(
      req('PUT', { text: 'Fixed quote', context: 'Said once', tags: ['Learning'] }),
      params(quote.id),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { quote: { text: string; context: string; tags: string[] } }
    expect(body.quote).toMatchObject({
      text: 'Fixed quote',
      context: 'Said once',
      tags: ['learning'],
    })
    expect((await item.PUT(req('PUT', {}), params(quote.id))).status).toBe(400)
    expect((await item.PUT(req('PUT', { text: 'x' }), params(quote.id))).status).toBe(400)
    expect((await item.PUT(req('PUT', { hidden: true }), params(999999))).status).toBe(404)
  })

  it('refuses to edit or delete a curated quote but lets it be hidden', async () => {
    const curated = db.createQuote({
      text: 'Curated seed line',
      author: 'Seed Author',
      isUserAdded: false,
    })
    expect((await item.PUT(req('PUT', { text: 'Changed' }), params(curated.id))).status).toBe(403)
    expect((await item.DELETE(req('DELETE'), params(curated.id))).status).toBe(403)
    expect((await item.PUT(req('PUT', { hidden: true }), params(curated.id))).status).toBe(200)
    expect(db.getQuote(curated.id)?.hidden).toBe(true)
  })

  it('deletes a user quote together with its goal pins and featured id', async () => {
    const created = await quotes.POST(req('POST', { text: 'Delete me', author: 'Goner' }))
    const { quote } = (await created.json()) as { quote: { id: number } }
    const goal = db.createGoal(db.INSTALL_CONTENT_SCOPE, { wish: 'A goal', quoteId: quote.id })
    db.linkGoalQuote(goal.id, quote.id)
    expect((await item.DELETE(req('DELETE'), params(quote.id))).status).toBe(200)
    expect(db.getQuote(quote.id)).toBeNull()
    expect(db.listGoalQuotes(goal.id)).toEqual([])
    expect(db.getGoal(goal.id)?.quoteId).toBeNull()
    expect((await item.DELETE(req('DELETE'), params(quote.id))).status).toBe(404)
  })
})

describe('goal quote pins', () => {
  it('pins, lists, ignores a repeat pin, and unpins', async () => {
    const a = db.createQuote({ text: 'Pin quote one', author: 'Pinner' })
    const b = db.createQuote({ text: 'Pin quote two', author: 'Pinner' })
    const goal = db.createGoal(db.INSTALL_CONTENT_SCOPE, { wish: 'Pinned goal' })
    const url = `http://localhost/api/goals/${goal.id}/quotes`
    expect((await pins.POST(req('POST', { quoteId: a.id }, url), params(goal.id))).status).toBe(201)
    await pins.POST(req('POST', { quoteId: a.id }, url), params(goal.id))
    await pins.POST(req('POST', { quoteId: b.id }, url), params(goal.id))
    const list = await pins.GET(req('GET', undefined, url), params(goal.id))
    expect(
      ((await list.json()) as { quotes: Array<{ id: number }> }).quotes.map((q) => q.id),
    ).toEqual([a.id, b.id])
    const del = await pins.DELETE(req('DELETE', { quoteId: a.id }, url), params(goal.id))
    expect(
      ((await del.json()) as { quotes: Array<{ id: number }> }).quotes.map((q) => q.id),
    ).toEqual([b.id])
  })

  it('answers 404 for an unknown goal or quote', async () => {
    const goal = db.createGoal(db.INSTALL_CONTENT_SCOPE, { wish: 'Another goal' })
    expect((await pins.GET(req('GET'), params(987654))).status).toBe(404)
    expect((await pins.POST(req('POST', { quoteId: 987654 }), params(goal.id))).status).toBe(404)
  })
})
