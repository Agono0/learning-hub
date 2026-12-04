/**
 * The reading endpoints that had no behavioural test: page, search, exposure, sq3r and the source route.
 * Real handlers, real Requests, a throwaway database. Messages are not pinned: status codes and shapes are the contract.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { OwnerRequest as Request } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-reading-endpoints-')), 'test.db')

let db: typeof import('@learning-hub/db')
let pageRoute: typeof import('../src/server/handlers/reading/page/route')
let searchRoute: typeof import('../src/server/handlers/reading/search/route')
let exposureRoute: typeof import('../src/server/handlers/reading/exposure/route')
let sq3rRoute: typeof import('../src/server/handlers/reading/sq3r/route')
let sourceRoute: typeof import('../src/server/handlers/reading/[id]/route')
let reflowId = 0
let fixedId = 0

// Generic over the keys so a route that declares its own params (`{ id, ordinal }`) still accepts the
// fixture: a plain Record<string, string> is wider than the handler's signature and does not.
const params = <K extends string>(p: Record<K, string | number>) => ({
  params: Promise.resolve(
    Object.fromEntries(Object.entries(p).map(([k, v]) => [k, String(v)])) as Record<K, string>,
  ),
})
const json = (method: string, body: unknown) =>
  new Request('http://localhost/api', {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
const get = (path = '') => new Request(`http://localhost/api${path}`)

beforeAll(async () => {
  db = await import('@learning-hub/db')
  pageRoute = await import('../src/server/handlers/reading/page/route')
  searchRoute = await import('../src/server/handlers/reading/search/route')
  exposureRoute = await import('../src/server/handlers/reading/exposure/route')
  sq3rRoute = await import('../src/server/handlers/reading/sq3r/route')
  sourceRoute = await import('../src/server/handlers/reading/[id]/route')

  const reflow = db.createSource({
    kind: 'epub',
    title: 'Reflow book',
    content: 'Spaced repetition beats cramming.',
  })
  reflowId = reflow.id
  db.storeBook({
    sourceId: reflowId,
    detectedDirection: 'ltr',
    chapters: [
      { id: 'c1', title: 'One', markdown: 'Spaced repetition beats cramming every time.' },
      { id: 'c2', title: 'Two', markdown: 'Nothing about the topic here.' },
    ],
  })

  const fixed = db.createSource({ kind: 'epub', title: 'Fixed book', content: 'pictures' })
  fixedId = fixed.id
  db.storeBook({
    sourceId: fixedId,
    detectedDirection: 'ltr',
    chapters: [{ id: 'c1', title: 'Pages', markdown: 'pictures' }],
  })
  db.storeBookPages({
    sourceId: fixedId,
    pages: [
      {
        href: 'p0.png',
        mediaType: 'image/png',
        bytes: new Uint8Array([1, 2, 3, 4]),
        textLayer: 'lighthouse keeper',
      },
      { href: 'p1.png', mediaType: 'image/png', bytes: new Uint8Array([9]), textLayer: null },
    ],
  })
})

describe('GET /api/reading/[id]/page/[ordinal]', () => {
  it('serves the stored bytes with the stored media type and no cache', async () => {
    const res = await pageRoute.GET(get(), params({ id: fixedId, ordinal: 0 }))
    expect(res.status).toBe(200)
    expect(res.headers.get('content-type')).toBe('image/png')
    expect(res.headers.get('cache-control')).toContain('no-store')
    expect(res.headers.get('x-page-text-layer')).toBe('present')
    expect([...new Uint8Array(await res.arrayBuffer())]).toEqual([1, 2, 3, 4])
  })

  it('omits the text-layer header on a page without one', async () => {
    const res = await pageRoute.GET(get(), params({ id: fixedId, ordinal: 1 }))
    expect(res.status).toBe(200)
    expect(res.headers.get('x-page-text-layer')).toBeNull()
  })

  it('refuses a bad id or ordinal with 400 and a missing page with 404', async () => {
    expect((await pageRoute.GET(get(), params({ id: 'abc', ordinal: 0 }))).status).toBe(400)
    expect((await pageRoute.GET(get(), params({ id: fixedId, ordinal: -1 }))).status).toBe(400)
    expect((await pageRoute.GET(get(), params({ id: fixedId, ordinal: 1.5 }))).status).toBe(400)
    expect((await pageRoute.GET(get(), params({ id: fixedId, ordinal: 99 }))).status).toBe(404)
  })
})

describe('GET /api/reading/[id]/search', () => {
  it('finds a word chapter by chapter in a reflowed book', async () => {
    const res = await searchRoute.GET(get('?q=repetition'), params({ id: reflowId }))
    expect(res.status).toBe(200)
    const body = await res.json()
    expect(body.layout).toBe('reflow')
    expect(body.sourceId).toBe(reflowId)
    expect(JSON.stringify(body)).toContain('"ordinal":0')
    expect(JSON.stringify(body)).not.toContain('"ordinal":1')
  })

  it('searches the page text layer of a fixed book', async () => {
    const res = await searchRoute.GET(get('?q=lighthouse'), params({ id: fixedId }))
    expect(res.status).toBe(200)
    expect((await res.json()).layout).toBe('fixed')
  })

  it('answers an empty query with 200 and no hits, not an error', async () => {
    const res = await searchRoute.GET(get('?q='), params({ id: reflowId }))
    expect(res.status).toBe(200)
  })

  it('refuses a bad id with 400 and a source that is not a book with 404', async () => {
    expect((await searchRoute.GET(get('?q=a'), params({ id: 0 }))).status).toBe(400)
    const plain = db.createSource({ kind: 'article', title: 'plain', content: 'text' })
    expect((await searchRoute.GET(get('?q=text'), params({ id: plain.id }))).status).toBe(404)
  })
})

describe('/api/reading/exposure', () => {
  it('records an encounter and lists the word back', async () => {
    const res = await exposureRoute.POST(
      json('POST', {
        action: 'record',
        token: 'serendipity',
        sourceType: 'reading',
        contextSnippet: 'a happy accident',
      }),
    )
    expect(res.status).toBe(200)
    const list = await (await exposureRoute.GET(get('?limit=50'))).json()
    expect(JSON.stringify(list.words)).toContain('serendipity')
  })

  it('refuses a token with no letters or digits, and an unknown action', async () => {
    expect(
      (
        await exposureRoute.POST(
          json('POST', { action: 'record', token: '!!!', sourceType: 'reading' }),
        )
      ).status,
    ).toBe(400)
    expect((await exposureRoute.POST(json('POST', { action: 'nope' }))).status).toBe(400)
    expect((await exposureRoute.GET(get('?limit=0'))).status).toBe(400)
  })

  it('analyzes a long text through POST', async () => {
    const res = await exposureRoute.POST(
      json('POST', { action: 'analyze', text: 'the quick brown fox' }),
    )
    expect(res.status).toBe(200)
    expect((await res.json()).coverageAnalysis).toBeTruthy()
  })

  it('promotes a word to a card once and answers 409 the second time', async () => {
    const first = await exposureRoute.POST(
      json('POST', { action: 'promote', token: 'ephemeral', back: 'short-lived' }),
    )
    expect(first.status).toBe(201)
    const again = await exposureRoute.POST(json('POST', { action: 'promote', token: 'ephemeral' }))
    expect(again.status).toBe(409)
  })

  it('answers 404 when the requested deck does not exist', async () => {
    const res = await exposureRoute.POST(
      json('POST', { action: 'promote', token: 'nodeckword', deckId: 987654 }),
    )
    expect(res.status).toBe(404)
  })
})

describe('/api/reading/sq3r', () => {
  it('creates a session, saves progress and converts answered questions to cards', async () => {
    const created = await sq3rRoute.GET(get(`?sourceId=${reflowId}`))
    expect(created.status).toBe(200)

    const saved = await sq3rRoute.PUT(
      json('PUT', {
        sourceId: reflowId,
        questions: [{ id: 'q1', question: 'What beats cramming?', answer: 'Spaced repetition' }],
        completedSteps: ['survey', 'question'],
      }),
    )
    expect(saved.status).toBe(200)
    expect(JSON.stringify((await saved.json()).session)).toContain('q1')

    const converted = await sq3rRoute.POST(json('POST', { sourceId: reflowId }))
    expect(converted.status).toBe(200)
    expect((await converted.json()).createdCards).toBe(1)
  })

  it('refuses a missing sourceId and an invalid body with 400', async () => {
    expect((await sq3rRoute.GET(get())).status).toBe(400)
    expect(
      (await sq3rRoute.PUT(json('PUT', { sourceId: reflowId, completedSteps: ['nope'] }))).status,
    ).toBe(400)
    expect(
      (
        await sq3rRoute.PUT(
          json('PUT', { sourceId: reflowId, questions: [{ id: 'x', question: '' }] }),
        )
      ).status,
    ).toBe(400)
  })

  it('answers 404 for a source that does not exist', async () => {
    expect((await sq3rRoute.GET(get('?sourceId=987654'))).status).toBe(404)
    expect((await sq3rRoute.PUT(json('PUT', { sourceId: 987654 }))).status).toBe(404)
    expect((await sq3rRoute.POST(json('POST', { sourceId: 987654 }))).status).toBe(404)
  })

  it('answers 400 when converting a source that has no session', async () => {
    const fresh = db.createSource({ kind: 'article', title: 'no session', content: 'x' })
    expect((await sq3rRoute.POST(json('POST', { sourceId: fresh.id }))).status).toBe(400)
  })
})

describe('/api/reading/[id]', () => {
  it('reads, patches the exact word position and deletes a source', async () => {
    const src = db.createSource({
      kind: 'article',
      title: 'to delete',
      content: 'some words to read',
    })
    const read = await sourceRoute.GET(get(), params({ id: src.id }))
    expect(read.status).toBe(200)

    const patched = await sourceRoute.PATCH(
      json('PATCH', { position: 40, positionWord: 7 }),
      params({ id: src.id }),
    )
    expect(patched.status).toBe(200)
    expect((await patched.json()).source).toMatchObject({ position: 40, positionWord: 7 })

    const cleared = await sourceRoute.PATCH(
      json('PATCH', { positionWord: null }),
      params({ id: src.id }),
    )
    expect((await cleared.json()).source.positionWord).toBeNull()

    expect((await sourceRoute.DELETE(get(), params({ id: src.id }))).status).toBe(200)
    expect((await sourceRoute.GET(get(), params({ id: src.id }))).status).toBe(404)
  })

  it('refuses an out-of-range position and a bad id with 400, an unknown source with 404', async () => {
    expect(
      (await sourceRoute.PATCH(json('PATCH', { position: 101 }), params({ id: reflowId }))).status,
    ).toBe(400)
    expect(
      (await sourceRoute.PATCH(json('PATCH', { positionWord: 1.5 }), params({ id: reflowId })))
        .status,
    ).toBe(400)
    expect((await sourceRoute.GET(get(), params({ id: 'x' }))).status).toBe(400)
    expect(
      (await sourceRoute.PATCH(json('PATCH', { position: 1 }), params({ id: 987654 }))).status,
    ).toBe(404)
  })
})
