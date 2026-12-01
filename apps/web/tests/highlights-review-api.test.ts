import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

const Req = (u: string | URL, init: RequestInit = {}) =>
  new Request(u, {
    ...init,
    headers: { ...ownerHeaders(), ...(init.headers as Record<string, string> | undefined) },
  })
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'hlreview-')), 'db.sqlite')
const get = (path: string) => Req(`http://localhost/api/${path}`)
const post = (path: string, body: unknown) =>
  Req(`http://localhost/api/${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

it('lists with counts, filters, bulk discards and undoes, drafts cards, exports and searches', async () => {
  const list = await import('@/server/handlers/highlights/route')
  const bulk = await import('@/server/handlers/highlights/bulk/route')
  const exp = await import('@/server/handlers/highlights/export/route')
  const search = await import('@/server/handlers/highlights/search/route')
  const db = await import('@learning-hub/db')
  const src = db.createSource({ title: 'Deep Work', content: 'c', url: 'https://example.com/dw' })
  const arabic = db.createSource({ title: 'الكتاب', content: 'c' })
  const rows = db.createHighlightCandidates(src.id, ['Focus wins.', 'Shallow work loses.'], {})
  const ar = db.createHighlightCandidates(arabic.id, ['قال أَحْمَد ذلك'], {})
  db.triageHighlight(rows[1]!.id, 'keep')

  const all = await (await list.GET(get('highlights'))).json()
  expect(all.total).toBe(3)
  expect(all.counts.state).toEqual({ new: 2, kept: 1, discarded: 0 })
  const kept = await (await list.GET(get('highlights?states=kept'))).json()
  expect(kept.highlights.map((h: { id: number }) => h.id)).toEqual([rows[1]!.id])
  expect((await list.GET(get('highlights?states=bogus'))).status).toBe(400)
  expect((await list.GET(get('highlights?from=yesterday'))).status).toBe(400)

  const ids = rows.map((r) => r.id)
  expect((await bulk.POST(post('highlights/bulk', { action: 'discard', ids: [] }))).status).toBe(
    400,
  )
  expect((await bulk.POST(post('highlights/bulk', { action: 'nope', ids }))).status).toBe(400)
  const done = await (await bulk.POST(post('highlights/bulk', { action: 'discard', ids }))).json()
  expect(done.changed).toHaveLength(2)
  const after = await (await list.GET(get('highlights?states=discarded'))).json()
  expect(after.highlights).toHaveLength(2)
  const undone = await (
    await bulk.POST(
      post('highlights/bulk', { action: 'undo', undoOf: 'discard', changed: done.changed }),
    )
  ).json()
  expect(undone.restored).toBe(2)
  expect(
    (await (await list.GET(get('highlights?states=discarded'))).json()).highlights,
  ).toHaveLength(0)

  const drafts = await (
    await bulk.POST(post('highlights/bulk', { action: 'cards', ids: [...ids, ar[0]!.id] }))
  ).json()
  expect(drafts.drafts).toHaveLength(3)
  expect(drafts.skippedOverCap).toBe(0)

  const md = await exp.GET(get('highlights/export?format=markdown'))
  expect(md.headers.get('content-disposition')).toContain('highlights-markdown.md')
  const text = await md.text()
  expect(text).toContain('## Deep Work')
  expect(text).toContain('> قال أَحْمَد ذلك')
  const csvRes = await exp.GET(get(`highlights/export?format=csv&ids=${rows[0]!.id}`))
  const bytes = new Uint8Array(await csvRes.arrayBuffer())
  expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf])
  const csv = new TextDecoder('utf-8', { ignoreBOM: true }).decode(bytes)
  expect(csv).toContain('Focus wins.')
  expect(csv).not.toContain('Shallow')
  expect((await exp.GET(get('highlights/export?format=pdf'))).status).toBe(400)
  expect((await exp.GET(get('highlights/export?ids=1,x'))).status).toBe(400)

  const hits = await (
    await search.GET(get('highlights/search?q=' + encodeURIComponent('احمد')))
  ).json()
  expect(hits.hits).toHaveLength(1)
  expect(hits.hits[0].field).toBe('quote')
  expect((await (await search.GET(get('highlights/search?q=deep'))).json()).hits).toHaveLength(2)
  expect((await search.GET(get('highlights/search?q=x&limit=0'))).status).toBe(400)
})

it('creates cards from highlight drafts through the cards route', async () => {
  const cardsRoute = await import('@/server/handlers/highlights/cards/route')
  const db = await import('@learning-hub/db')
  const src = db.createSource({ title: 'Cards', content: 'c' })
  const [h] = db.createHighlightCandidates(src.id, ['A quote to learn'], {})
  const deck = db.findOrCreateDeck('Route deck')
  const bad = await cardsRoute.POST(post('highlights/cards', { deckId: deck.id, items: [] }))
  expect(bad.status).toBe(400)
  const noDeck = await cardsRoute.POST(
    post('highlights/cards', {
      deckId: deck.id + 999,
      items: [{ highlightId: h!.id, front: 'Q' }],
    }),
  )
  expect(noDeck.status).toBe(404)
  const ok = await (
    await cardsRoute.POST(
      post('highlights/cards', {
        deckId: deck.id,
        items: [{ highlightId: h!.id, front: 'What?' }],
      }),
    )
  ).json()
  expect(ok.created).toHaveLength(1)
  const again = await (
    await cardsRoute.POST(
      post('highlights/cards', {
        deckId: deck.id,
        items: [{ highlightId: h!.id, front: 'What?' }],
      }),
    )
  ).json()
  expect(again.created).toHaveLength(0)
  expect(again.skippedLinked).toEqual([h!.id])
})
