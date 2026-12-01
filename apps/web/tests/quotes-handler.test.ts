import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-quotes-handler-')), 'q.db')

type Quotes = typeof import('../src/server/handlers/quotes/route')
type Dashboard = typeof import('../src/server/handlers/dashboard/route')
let quotes: Quotes
let dashboard: Dashboard
let db: typeof import('@learning-hub/db')
let core: typeof import('@learning-hub/core')
let quoteId: number

const json = (method: string, body: unknown) =>
  Req('http://localhost/api/quotes', {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

beforeAll(async () => {
  quotes = await import('../src/server/handlers/quotes/route')
  dashboard = await import('../src/server/handlers/dashboard/route')
  db = await import('@learning-hub/db')
  core = await import('@learning-hub/core')
  const res = await quotes.POST(
    json('POST', { text: 'Handler test quote', author: 'Test Author', tags: ['focus'] }),
  )
  quoteId = ((await res.json()) as { quote: { id: number } }).quote.id
})

describe('PATCH /api/quotes', () => {
  it('rejects a body with only an id', async () => {
    const res = await quotes.PATCH(json('PATCH', { id: quoteId }))
    expect(res.status).toBe(400)
  })

  it('sets and clears the favourite flag', async () => {
    const on = await quotes.PATCH(json('PATCH', { id: quoteId, favorite: true }))
    expect(on.status).toBe(200)
    expect(((await on.json()) as { quote: { favorite: boolean } }).quote.favorite).toBe(true)
    const off = await quotes.PATCH(json('PATCH', { id: quoteId, favorite: false }))
    expect(((await off.json()) as { quote: { favorite: boolean } }).quote.favorite).toBe(false)
  })

  it('accepts a numeric string id', async () => {
    const res = await quotes.PATCH(json('PATCH', { id: String(quoteId), favorite: true }))
    expect(res.status).toBe(200)
  })

  it('rejects a non-integer id with a clear message', async () => {
    const res = await quotes.PATCH(json('PATCH', { id: 7.5, favorite: true }))
    expect(res.status).toBe(400)
    expect(JSON.stringify(await res.json())).toContain('id must be an integer')
  })

  it('returns 404 for an unknown id', async () => {
    const res = await quotes.PATCH(json('PATCH', { id: 999999, favorite: true }))
    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ error: 'Quote not found' })
  })
})

describe('GET /api/quotes?mode=daily', () => {
  it('reports filtered true for a matching tag and false for a missing one', async () => {
    const hit = await quotes.GET(Req('http://localhost/api/quotes?mode=daily&tag=focus'))
    expect(((await hit.json()) as { filtered: boolean }).filtered).toBe(true)
    const miss = await quotes.GET(Req('http://localhost/api/quotes?mode=daily&tag=zzz'))
    const body = (await miss.json()) as { filtered: boolean; quote: unknown }
    expect(body.filtered).toBe(false)
    expect(body.quote).not.toBeNull()
  })
})

describe('dashboard quote', () => {
  it('equals the daily quote for the same day', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date('2026-11-15T12:00:00Z'))
    try {
      const res = await dashboard.GET(Req('http://localhost/api/dashboard'))
      const body = (await res.json()) as { quote: { id: number } | null }
      const expected = db.getDailyQuote({ date: core.dayKey(new Date()) }).quote
      expect(body.quote?.id).toBe(expected?.id)
    } finally {
      vi.useRealTimers()
    }
  })
})
