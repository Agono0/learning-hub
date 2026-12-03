import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'
import { OwnerRequest as Request } from './helpers/principal'

/**
 * QTS-603 language on the library: the GET route filters by `lang`, rejects an unknown value with
 * 400 instead of returning an empty list, and the create and edit routes store the language.
 */

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-quotes-lang-')), 'q.db')

type Quotes = typeof import('../src/server/handlers/quotes/route')
type Item = typeof import('../src/server/handlers/quotes/[id]/route')
let quotes: Quotes
let item: Item

const req = (method: string, body?: unknown, url = 'http://localhost/api/quotes') =>
  new Request(url, {
    method,
    headers: { ...ownerHeaders(), 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
const params = (id: number | string) => ({ params: Promise.resolve({ id: String(id) }) })

const ARABIC_TEXT = 'العلم نور يهدي من يطلبه'
const ARABIC_AUTHOR = 'مؤلف تجريبي'

beforeAll(async () => {
  quotes = await import('../src/server/handlers/quotes/route')
  item = await import('../src/server/handlers/quotes/[id]/route')
  // lang=all needs a row in more than one language; the Arabic row is created by the first test
  // below, so seed the English one here.
  await quotes.POST(
    req('POST', { text: 'Knowledge is light', author: 'Sample Writer', language: 'en' }),
  )
})

describe('POST /api/quotes language', () => {
  it('stores an Arabic quote with its language', async () => {
    const res = await quotes.POST(
      req('POST', { text: ARABIC_TEXT, author: ARABIC_AUTHOR, language: 'ar' }),
    )
    expect(res.status).toBe(201)
    const { quote } = (await res.json()) as { quote: { language: string; text: string } }
    expect(quote.language).toBe('ar')
    expect(quote.text).toBe(ARABIC_TEXT)
  })

  it('rejects a language outside en, ar and other', async () => {
    const res = await quotes.POST(
      req('POST', { text: 'Bad language row', author: 'Writer', language: 'fr' }),
    )
    expect(res.status).toBe(400)
  })
})

describe('GET /api/quotes lang filter', () => {
  it('returns only Arabic quotes for lang=ar', async () => {
    const res = await quotes.GET(
      req('GET', undefined, 'http://localhost/api/quotes?mode=all&lang=ar'),
    )
    expect(res.status).toBe(200)
    const { quotes: rows } = (await res.json()) as { quotes: { text: string; language?: string }[] }
    expect(rows.length).toBeGreaterThan(0)
    expect(rows.every((r) => r.language === 'ar')).toBe(true)
    expect(rows.some((r) => r.text === ARABIC_TEXT)).toBe(true)
  })

  it('returns every language for lang=all', async () => {
    const res = await quotes.GET(
      req('GET', undefined, 'http://localhost/api/quotes?mode=all&lang=all'),
    )
    const { quotes: rows } = (await res.json()) as { quotes: { language?: string }[] }
    const langs = new Set(rows.map((r) => r.language ?? 'en'))
    expect(langs.has('ar')).toBe(true)
    expect(langs.has('en')).toBe(true)
  })

  it('answers 400 for an unknown lang value rather than an empty list', async () => {
    const res = await quotes.GET(
      req('GET', undefined, 'http://localhost/api/quotes?mode=all&lang=klingon'),
    )
    expect(res.status).toBe(400)
    const body = (await res.json()) as { error: string }
    expect(body.error).toBe('lang must be en, ar, other or all')
  })

  it('applies the language filter to the daily pick', async () => {
    const res = await quotes.GET(
      req('GET', undefined, 'http://localhost/api/quotes?mode=daily&date=2026-03-01&lang=ar'),
    )
    expect(res.status).toBe(200)
    const { quote } = (await res.json()) as { quote: { language?: string } | null }
    expect(quote?.language).toBe('ar')
  })
})

describe('PUT /api/quotes/:id language', () => {
  it('changes the language of a user quote', async () => {
    const created = await quotes.POST(
      req('POST', { text: 'Switch my language', author: 'Language Owner', language: 'en' }),
    )
    const { quote } = (await created.json()) as { quote: { id: number } }
    const res = await item.PUT(
      req('PUT', { language: 'other' }, `http://localhost/api/quotes/${quote.id}`),
      params(quote.id),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { quote: { language: string } }
    expect(body.quote.language).toBe('other')
  })
})
