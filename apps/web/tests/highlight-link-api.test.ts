import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it, vi } from 'vitest'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'hlinkapi-')), 'db.sqlite')
// The handler calls requirePrincipal first (family guard rule), so the suite runs as the real
// paired owner: only the cookie is added, the actor stays genuine.
vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))
const call = (method: string, body: unknown) =>
  new Request('http://localhost/api/reading/highlights', {
    method,
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
it('adds a manual highlight, links a card, edits the note and keeps triage working', async () => {
  const h = await import('@/server/handlers/reading/highlights/route')
  const db = await import('@learning-hub/db')
  const source = db.createSource({ title: 'S', content: 'Body text.' })
  const [deck] = db.getDb().insert(db.decks).values({ name: 'D' }).returning().all()
  const [card] = db
    .getDb()
    .insert(db.cards)
    .values({
      deckId: deck!.id,
      type: 'basic',
      content: { front: 'Q', back: 'A' },
      due: new Date().toISOString(),
    } as never)
    .returning()
    .all()

  expect((await h.POST(call('POST', { sourceId: source.id, manual: { text: ' ' } }))).status).toBe(
    400,
  )
  expect((await h.POST(call('POST', { sourceId: 99999, manual: { text: 'x' } }))).status).toBe(404)
  const made = await h.POST(
    call('POST', { sourceId: source.id, manual: { text: 'A passage', note: 'why it matters' } }),
  )
  expect(made.status).toBe(201)
  const { highlight } = await made.json()
  expect(highlight).toMatchObject({ note: 'why it matters', cardId: null })

  expect((await h.PATCH(call('PATCH', { id: highlight.id }))).status).toBe(400)
  const linked = await (await h.PATCH(call('PATCH', { id: highlight.id, cardId: card!.id }))).json()
  expect(linked.highlight.cardId).toBe(card!.id)
  expect((await h.PATCH(call('PATCH', { id: highlight.id, cardId: 99999 }))).status).toBe(404)
  const cleared = await (
    await h.PATCH(call('PATCH', { id: highlight.id, cardId: null, note: null }))
  ).json()
  expect(cleared.highlight).toMatchObject({ cardId: null, note: null })
  const triaged = await (
    await h.PATCH(call('PATCH', { id: highlight.id, action: 'discard' }))
  ).json()
  expect(triaged).toMatchObject({ ok: true, triaged: 2 })
})
