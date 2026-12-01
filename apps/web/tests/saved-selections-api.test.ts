/**
 * Saved custom selections (spec 10.111 FDK-001, FDK-002): the owner header is required, a selection
 * saves its query under a name, the description is generated from that query, opening it recomputes
 * membership without moving a card, a zero-match selection says so and offers no session, and delete
 * is ordinary.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { cards, decks, getDb } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-selections-')), 't.db')

const ORIGIN = 'http://localhost:3000'

let S: typeof import('@/server/handlers/selections/route')
let D: typeof import('@/server/handlers/selections/[id]/route')
let R: typeof import('@/server/handlers/selections/[id]/run/route')
let owner: TestOwner
let deckId: number

const create = (name: string, query: Record<string, string>) =>
  S.POST(owner.request('/api/selections', { method: 'POST', json: { name, query } }))
const list = () => S.GET(owner.request('/api/selections', { method: 'GET' }))
const run = (id: number) => R.POST(owner.request(`/api/selections/${id}/run`, { method: 'POST' }))
const remove = (id: number) =>
  D.DELETE(owner.request(`/api/selections/${id}`, { method: 'DELETE' }))

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  S = await import('@/server/handlers/selections/route')
  D = await import('@/server/handlers/selections/[id]/route')
  R = await import('@/server/handlers/selections/[id]/run/route')
  const db = getDb()
  deckId = db.insert(decks).values({ name: 'Selection drill' }).returning().all()[0]!.id
  for (let i = 0; i < 3; i += 1) {
    db.insert(cards)
      .values({
        deckId,
        type: 'basic',
        due: '2020-01-01T00:00:00.000Z',
        tags: ['verb'],
        content: { basic: { front: `q${i}`, back: 'a' } } as never,
      })
      .run()
  }
})

describe('/api/selections', () => {
  it('requires the owner header', async () => {
    const res = await S.GET(new Request('http://localhost:3000/api/selections', { method: 'GET' }))
    expect(res.status).toBe(401)
  })

  it('saves a query under a name and generates its description (FDK-002.1)', async () => {
    const res = await create('Verbs', { tags: 'verb', limit: '20', sort: 'most-overdue' })
    expect(res.status).toBe(201)
    const body = (await res.json()) as {
      selection: { id: number; name: string; description: { key: string }[] }
    }
    expect(body.selection.name).toBe('Verbs')
    expect(body.selection.description.map((part) => part.key)).toContain(
      'l11b.selection.part.tags',
    )

    const listed = (await (await list()).json()) as { selections: { name: string }[] }
    expect(listed.selections.map((row) => row.name)).toContain('Verbs')
  })

  it('refuses a duplicate name', async () => {
    const res = await create('Verbs', { tags: 'noun' })
    expect(res.status).toBe(400)
  })

  it('recomputes membership at open and never moves a card (FDK-001.1, .2)', async () => {
    const created = (await (await create('All verbs', { tags: 'verb' })).json()) as {
      selection: { id: number }
    }
    const before = getDb()
      .select()
      .from(cards)
      .all()
      .filter((card) => card.deckId === deckId)
      .map((card) => ({ id: card.id, due: card.due, state: card.state }))

    const opened = (await (await run(created.selection.id)).json()) as {
      matched: number
      startHref: string | null
    }
    expect(opened.matched).toBe(3)
    expect(opened.startHref).toBeTruthy()

    const after = getDb()
      .select()
      .from(cards)
      .all()
      .filter((card) => card.deckId === deckId)
      .map((card) => ({ id: card.id, due: card.due, state: card.state }))
    expect(after).toEqual(before)
  })

  it('says so when nothing matches and offers no session (FDK-001.3)', async () => {
    const created = (await (await create('Nothing', { tags: 'no-such-tag' })).json()) as {
      selection: { id: number }
    }
    const opened = (await (await run(created.selection.id)).json()) as {
      matched: number
      startHref: string | null
    }
    expect(opened.matched).toBe(0)
    expect(opened.startHref).toBeNull()
  })

  it('deletes a selection (FDK-001.6)', async () => {
    const created = (await (await create('Temporary', { tags: 'verb' })).json()) as {
      selection: { id: number }
    }
    expect((await remove(created.selection.id)).status).toBe(200)
    const listed = (await (await list()).json()) as { selections: { name: string }[] }
    expect(listed.selections.map((row) => row.name)).not.toContain('Temporary')
  })
})
