/**
 * A deck id in a request names a deck in the caller's workspace, or it names nothing (#6433).
 *
 * Three reads took a deck id from the request and then loaded that deck's cards, so a caller
 * holding `content.read` in one workspace could read another workspace's deck - the capability
 * check passed because the caller really does hold it, just elsewhere:
 *
 * - `GET /api/export?deckId=N` returned the deck as text or JSON.
 * - `POST /api/share/export` returned it as a portable share string. `mayExportDeck` is not this
 *   check: it reads a flag the deck's owner set about their own content.
 * - `GET /api/review?deckId=N` built a review session over its cards.
 *
 * The caller here is the install owner, whose own workspace is `null`, so a deck in
 * `ws-somebody-else` is refused as another workspace's, and the deck with a null workspace is
 * served because the install's own content belongs to every workspace on the install. That second
 * half is the control: the refusal has to come from the workspace and not from the route breaking.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { getDb } from '@learning-hub/db'
import { cards, decks } from '@learning-hub/db/schema/01-content'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-export-scope-')), 't.db')

const OTHER = 'ws-somebody-else'

let owner: TestOwner
let installDeck: number
let otherDeck: number

beforeAll(async () => {
  owner = await makeTestOwner()
  const db = getDb()
  const deck = (values: { name: string; workspaceId: string | null }) =>
    db.insert(decks).values(values).returning().all()[0]!.id
  const addCard = (deckId: number, workspaceId: string | null) =>
    db
      .insert(cards)
      .values({
        deckId,
        workspaceId,
        type: 'basic',
        content: { basic: { front: 'q', back: 'a' } },
        tags: [],
        due: new Date('2026-12-10T00:00:00.000Z').toISOString(),
      })
      .run()

  installDeck = deck({ name: 'Install content', workspaceId: null })
  otherDeck = deck({ name: 'Theirs', workspaceId: OTHER })
  addCard(installDeck, null)
  addCard(otherDeck, OTHER)
})

describe('GET /api/export', () => {
  it('refuses a deck in another workspace', async () => {
    const H = await import('@/server/handlers/export/route')
    const res = await H.GET(owner.request(`/api/export?deckId=${otherDeck}&format=json`))
    expect(res.status).toBe(403)
    const body = (await res.json()) as { code?: string }
    expect(body.code ?? '').toBe('deck_not_in_workspace')
  })

  it('exports the install deck, which is the control', async () => {
    const H = await import('@/server/handlers/export/route')
    const res = await H.GET(owner.request(`/api/export?deckId=${installDeck}&format=json`))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { cards?: unknown[] }
    expect(Array.isArray(body.cards)).toBe(true)
  })
})

describe('POST /api/share/export', () => {
  it('refuses a deck in another workspace', async () => {
    const H = await import('@/server/handlers/share/export/route')
    const res = await H.POST(
      owner.request('/api/share/export', { method: 'POST', json: { type: 'deck', id: otherDeck } }),
    )
    expect(res.status).toBe(403)
    const body = (await res.json()) as { code?: string }
    expect(body.code ?? '').toBe('deck_not_in_workspace')
  })

  it('shares the install deck, which is the control', async () => {
    const H = await import('@/server/handlers/share/export/route')
    const res = await H.POST(
      owner.request('/api/share/export', {
        method: 'POST',
        json: { type: 'deck', id: installDeck },
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { shareString?: unknown }
    expect(typeof body.shareString).toBe('string')
  })
})

describe('GET /api/review', () => {
  it('refuses a session over a deck in another workspace', async () => {
    const H = await import('@/server/handlers/review/route')
    const res = await H.GET(owner.request(`/api/review?deckId=${otherDeck}`))
    expect(res.status).toBe(403)
    const body = (await res.json()) as { code?: string }
    expect(body.code ?? '').toBe('deck_not_in_workspace')
  })

  it('builds the session for the install deck, which is the control', async () => {
    const H = await import('@/server/handlers/review/route')
    const res = await H.GET(owner.request(`/api/review?deckId=${installDeck}`))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { cards?: unknown[] }
    expect(Array.isArray(body.cards)).toBe(true)
  })
})
