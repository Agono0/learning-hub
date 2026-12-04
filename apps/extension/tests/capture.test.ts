import { describe, expect, it, vi } from 'vitest'
import {
  MAX_CARD_FRONT,
  MAX_CLIP_QUEUE,
  buildCardCreate,
  buildClipCapture,
  buildReaderIngest,
  drainClipQueue,
  enqueueClip,
  captureEndpoints,
  pickDeckId,
  resolveDeck,
  sendToFirst,
  staleClipCount,
} from '../src/capture'

describe('context-menu capture', () => {
  it('orders native loopback before the web dev server', () => {
    expect(captureEndpoints(47615)).toEqual(['http://127.0.0.1:47615', 'http://localhost:3000'])
  })

  it('builds an ingest body using the `mode` discriminator the handler expects', () => {
    const req = buildReaderIngest('https://example.com/a', '  Article  ')
    expect(req).toEqual({
      path: '/api/reading/ingest',
      body: { mode: 'url', url: 'https://example.com/a', title: 'Article' },
    })
  })

  it('skips non-http pages and omits blank titles', () => {
    expect(buildReaderIngest('chrome://extensions', 'x')).toBeNull()
    expect(buildReaderIngest(undefined, 'x')).toBeNull()
    expect(buildReaderIngest('http://x.dev', '   ')?.body).toEqual({
      mode: 'url',
      url: 'http://x.dev',
    })
  })

  it('builds a basic card, normalising whitespace and capping length', () => {
    const req = buildCardCreate('  a\n\n b  ', 7, 'https://src.dev')
    expect(req?.body).toMatchObject({
      deckId: 7,
      type: 'basic',
      content: { basic: { front: 'a b', back: 'Source: https://src.dev' } },
      source: 'https://src.dev',
    })
    const long = buildCardCreate('x'.repeat(5000), 1, undefined)
    const front = (long?.body as { content: { basic: { front: string } } }).content.basic.front
    expect(front).toHaveLength(MAX_CARD_FRONT)
    expect(buildCardCreate('   ', 1, undefined)).toBeNull()
  })

  it('picks the first valid deck id', () => {
    expect(pickDeckId({ decks: [{ id: 'x' }, { id: 4 }, { id: 9 }] })).toBe(4)
    expect(pickDeckId({ decks: [] })).toBeNull()
    expect(pickDeckId(null)).toBeNull()
  })

  it('falls through unreachable and failing backends', async () => {
    const fetchFn = vi
      .fn()
      .mockRejectedValueOnce(new Error('down'))
      .mockResolvedValueOnce(new Response('{}', { status: 201 }))
    const out = await sendToFirst(fetchFn, ['a', 'b'], { path: '/p', body: {} })
    expect(out?.base).toBe('b')
    expect(fetchFn).toHaveBeenCalledTimes(2)

    const none = await sendToFirst(
      vi.fn().mockResolvedValue(new Response('', { status: 500 })),
      ['a'],
      { path: '/p', body: {} },
    )
    expect(none).toBeNull()
  })

  it('resolves a deck from the first backend that has one', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(Response.json({ decks: [] }))
      .mockResolvedValueOnce(Response.json({ decks: [{ id: 3 }] }))
    expect(await resolveDeck(fetchFn, ['a', 'b'])).toEqual({ base: 'b', deckId: 3 })
  })
})

describe('clip to inbox', () => {
  it('clips a selection with a cleaned address and tags', () => {
    const req = buildClipCapture({
      selection: '  key idea ',
      pageUrl: 'https://Site.com/a?utm_source=x&id=1',
      title: ' A  title ',
      clientId: 'c1',
    })
    expect(req).toEqual({
      path: '/api/hud/capture',
      clientId: 'c1',
      body: {
        text: 'key idea',
        sourceUrl: 'https://site.com/a?id=1',
        sourceTitle: 'A title',
        tags: ['web-clip', 'selection'],
      },
    })
  })
  it('falls back to a bookmark and skips non-web pages', () => {
    expect(buildClipCapture({ pageUrl: 'https://a.dev/x', title: 'T' })?.body).toMatchObject({
      text: 'T',
      tags: ['web-clip'],
    })
    expect(buildClipCapture({ pageUrl: 'https://a.dev/x' })?.body).toMatchObject({
      text: 'https://a.dev/x',
    })
    expect(buildClipCapture({ pageUrl: 'chrome://extensions', title: 'x' })).toBeNull()
  })
  it('queues without duplicates and refuses past the limit', () => {
    const clip = { clientId: 'a', req: { path: '/p', body: {} }, queuedAt: 1 }
    const one = enqueueClip([], clip)
    expect(one.added).toBe(true)
    expect(enqueueClip(one.queue, clip).added).toBe(false)
    const full = Array.from({ length: MAX_CLIP_QUEUE }, (_, i) => ({ ...clip, clientId: `q${i}` }))
    expect(enqueueClip(full, clip)).toMatchObject({ added: false, full: true })
  })
  it('drains oldest first and stops at the first miss', async () => {
    const q = ['a', 'b', 'c'].map((id, i) => ({
      clientId: id,
      req: { path: `/${id}`, body: {} },
      queuedAt: Date.now() + i,
    }))
    const calls: string[] = []
    const fetchFn = vi.fn(async (url: string) => {
      calls.push(url)
      if (url.endsWith('/b')) throw new Error('offline')
      return new Response('{}', { status: 200 })
    })
    const left = await drainClipQueue(fetchFn, ['http://x'], q)
    expect(left.map((c) => c.clientId)).toEqual(['b', 'c'])
    expect(calls).toEqual(['http://x/a', 'http://x/b'])
  })
  it('a clip the server refuses does not stop the ones behind it, and is parked at five failures', async () => {
    let q = ['a', 'poison', 'c'].map((id, i) => ({
      clientId: id,
      req: { path: `/${id}`, body: {} },
      queuedAt: Date.now() + i,
    })) as import('../src/capture').QueuedClip[]
    const calls: string[] = []
    const fetchFn = vi.fn(async (url: string) => {
      calls.push(url)
      return new Response('{}', { status: url.endsWith('/poison') ? 422 : 200 })
    })
    q = await drainClipQueue(fetchFn, ['http://x'], q)
    // a and c went out; the poison clip stayed with one counted failure
    expect(calls).toEqual(['http://x/a', 'http://x/poison', 'http://x/c'])
    expect(q).toHaveLength(1)
    expect(q[0]).toMatchObject({ clientId: 'poison', attempts: 1, code: '422' })
    expect(q[0].parked).toBeFalsy()
    for (let i = 0; i < 4; i++) q = await drainClipQueue(fetchFn, ['http://x'], q)
    expect(q[0]).toMatchObject({ attempts: 5, parked: true })
    // parked: still stored, never sent again
    const before = calls.length
    q = await drainClipQueue(fetchFn, ['http://x'], q)
    expect(calls.length).toBe(before)
    expect(q).toHaveLength(1)
  })
  it('a clip older than 90 days is held for the person, not sent and not dropped', async () => {
    const day = 24 * 60 * 60 * 1000
    const now = 1_000 * day
    const q = [
      { clientId: 'old', req: { path: '/old', body: {} }, queuedAt: now - 91 * day },
      { clientId: 'new', req: { path: '/new', body: {} }, queuedAt: now - 1 * day },
    ]
    const calls: string[] = []
    const fetchFn = vi.fn(async (url: string) => {
      calls.push(url)
      return new Response('{}', { status: 200 })
    })
    const left = await drainClipQueue(fetchFn, ['http://x'], q, {}, { now })
    expect(calls).toEqual(['http://x/new'])
    expect(left.map((c) => c.clientId)).toEqual(['old'])
    expect(staleClipCount(left, now)).toBe(1)
    // After the person says send, it goes out.
    const after = await drainClipQueue(fetchFn, ['http://x'], left, {}, { now, confirmStale: true })
    expect(calls).toEqual(['http://x/new', 'http://x/old'])
    expect(after).toEqual([])
  })
  it('offline and a down server never count toward parking', async () => {
    const q = [{ clientId: 'a', req: { path: '/a', body: {} }, queuedAt: Date.now() }]
    const down = vi.fn(async () => new Response('', { status: 503 }))
    const off = vi.fn(async () => {
      throw new Error('offline')
    })
    for (let i = 0; i < 8; i++) {
      expect((await drainClipQueue(down, ['http://x'], q))[0].attempts).toBeUndefined()
      expect((await drainClipQueue(off, ['http://x'], q))[0].attempts).toBeUndefined()
    }
  })
  it('sends at most twenty clips in one drain', async () => {
    const q = Array.from({ length: 25 }, (_, i) => ({
      clientId: `c${i}`,
      req: { path: `/c${i}`, body: {} },
      queuedAt: Date.now() + i,
    }))
    const fetchFn = vi.fn(async () => new Response('{}', { status: 200 }))
    const left = await drainClipQueue(fetchFn, ['http://x'], q)
    expect(fetchFn).toHaveBeenCalledTimes(20)
    expect(left).toHaveLength(5)
  })
})
