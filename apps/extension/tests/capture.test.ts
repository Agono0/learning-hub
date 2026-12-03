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
      queuedAt: i,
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
})
