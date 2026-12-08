/**
 * A card id in the request names a card in the caller's workspace, or it names nothing (#6433).
 *
 * `GET /api/cards/[id]/versions`, `GET /api/cards/[id]/history`, `GET /api/arena/card/[id]`,
 * `GET /api/cards/browser` and `POST /api/cards/bulk` all take a card id from the request and, before
 * this, loaded the row by that id alone. The capability check passed because the caller really does
 * hold `content.read` - just in a different workspace. The tenancy column made the write look
 * legitimate: the row was correctly labelled with the other workspace.
 *
 * The caller here is the install owner, whose own workspace is `null`. That is what makes the case
 * sharp: the card in `ws-somebody-else` is refused because it is another workspace's, and the card
 * with a null workspace is served because it is the install's own content.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { getDb } from '@learning-hub/db'
import { cards, decks } from '@learning-hub/db/schema/01-content'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-card-id-scope-')), 't.db')

const OTHER = 'ws-somebody-else'

let owner: TestOwner
let installCard: number
let otherCard: number

const card = { type: 'basic', content: { basic: { front: 'q', back: 'a' } } }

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
        ...card,
        tags: [],
        suspended: false,
        state: 0,
        due: new Date('2026-12-10T00:00:00.000Z').toISOString(),
      })
      .returning()
      .all()[0]!.id

  const installDeck = deck({ name: 'Install content', workspaceId: null })
  const otherDeck = deck({ name: 'Theirs', workspaceId: OTHER })
  installCard = addCard(installDeck, null)
  otherCard = addCard(otherDeck, OTHER)
})

const code = async (res: Response) => ((await res.json()) as { code?: string }).code ?? ''

describe('GET /api/cards/[id]/versions', () => {
  it('refuses a card in another workspace', async () => {
    const H = await import('@/server/handlers/cards/[id]/versions/route')
    const res = await H.GET(owner.request(`/api/cards/${otherCard}/versions`))
    expect(res.status).toBe(404)
    expect(await code(res)).toBe('card_not_found')
  })

  it('answers for the install card, which is the control', async () => {
    const H = await import('@/server/handlers/cards/[id]/versions/route')
    const res = await H.GET(owner.request(`/api/cards/${installCard}/versions`))
    expect(res.status).toBe(200)
  })
})

describe('GET /api/cards/[id]/history', () => {
  it('refuses a card in another workspace', async () => {
    const H = await import('@/server/handlers/cards/[id]/history/route')
    const res = await H.GET(owner.request(`/api/cards/${otherCard}/history`))
    expect(res.status).toBe(404)
    expect(await code(res)).toBe('card_not_found')
  })

  it('answers for the install card, which is the control', async () => {
    const H = await import('@/server/handlers/cards/[id]/history/route')
    const res = await H.GET(owner.request(`/api/cards/${installCard}/history`))
    expect(res.status).toBe(200)
  })
})

describe('GET /api/arena/card/[id]', () => {
  it('refuses a card in another workspace before it looks for arena history', async () => {
    const H = await import('@/server/handlers/arena/card/[id]/route')
    const res = await H.GET(owner.request(`/api/arena/card/${otherCard}`))
    expect(res.status).toBe(404)
    expect(await code(res)).toBe('card_not_found')
  })
})

describe('GET /api/cards/browser', () => {
  it('lists the caller workspace and never another one', async () => {
    const H = await import('@/server/handlers/cards/browser/route')
    const res = await H.GET(owner.request('/api/cards/browser?state=0'))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { cards: { id: number }[] }
    const ids = body.cards.map((row) => row.id)
    expect(ids).toContain(installCard)
    expect(ids).not.toContain(otherCard)
  })
})

describe('POST /api/cards/bulk', () => {
  it('writes nothing to a card in another workspace and reports it missing', async () => {
    const H = await import('@/server/handlers/cards/bulk/route')
    const res = await H.POST(
      owner.request('/api/cards/bulk', {
        method: 'POST',
        json: { mode: 'apply', ids: [otherCard], action: { action: 'suspend' } },
      }),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { applied: number; missing: number[] }
    expect(body.applied).toBe(0)
    expect(body.missing).toEqual([otherCard])
    const row = getDb().select().from(cards).all().find((r) => r.id === otherCard)!
    expect(row.suspended).toBe(false)
  })
})
