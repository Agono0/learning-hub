/**
 * The custom-session builder counts the caller's cards, not the install's.
 *
 * The route read `cards` with no workspace predicate and no join, capped at 5000, so the count a
 * person saw before starting a session included every card in the install, and a deck id in the
 * body selected cards out of another workspace's deck. The read now joins the deck and scopes on
 * its workspace, and a deck the body names goes through `requireDeckInWorkspace`.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-custom-session-scope-')), 'test.db')

const ORIGIN = 'http://localhost:3000'
const OTHER_WS = 'ws-custom-session-other'

type Route = Record<string, (req: Request) => Promise<Response>>

let owner: TestOwner
let deckElsewhere: number
let deckInInstall: number
let cardElsewhere: number
let cardInInstall: number

const body = (extra: Record<string, unknown> = {}) => ({
  state: 'all',
  order: 'scheduled',
  size: 100,
  ...extra,
})

const post = (json: unknown) => owner.request('/api/sessions/custom', { method: 'POST', json })

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  db.initDb({ path: process.env.LEARNING_HUB_DB })
  owner = await makeTestOwner({ origin: ORIGIN })
  db.getDb()
    .insert(db.workspaces)
    .values({
      id: OTHER_WS,
      name: 'Another workspace',
      slug: 'custom-session-other',
      createdBy: owner.actorId,
      createdWith: {},
      createdAt: new Date().toISOString(),
    })
    .run()
  const deck = (values: Record<string, unknown>) =>
    (
      db.getDb()
        .insert(db.decks)
        .values(values as never)
        .returning()
        .all()[0] as { id: number }
    ).id
  const card = (values: Record<string, unknown>) =>
    (
      db.getDb()
        .insert(db.cards)
        .values({
          type: 'basic',
          content: { basic: { front: 'q', back: 'a' } },
          due: new Date().toISOString(),
          ...values,
        } as never)
        .returning()
        .all()[0] as { id: number }
    ).id
  deckElsewhere = deck({ name: 'Deck elsewhere', workspaceId: OTHER_WS })
  deckInInstall = deck({ name: 'Deck in the install' })
  cardElsewhere = card({ deckId: deckElsewhere, workspaceId: OTHER_WS })
  cardInInstall = card({ deckId: deckInInstall })
})

const route = async () => (await import('@/server/handlers/sessions/custom/route')) as unknown as Route

describe('a deck in another workspace', () => {
  it('is refused when the builder names it', async () => {
    const r = await route()
    const res = await r.POST!(post(body({ deckIds: [deckElsewhere] })))
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'deck_not_in_workspace' })
  })

  it('contributes no cards to a session that names no deck', async () => {
    const r = await route()
    const res = await r.POST!(post(body()))
    expect(res.status).toBe(200)
    const data = (await res.json()) as { cardIds: number[] }
    expect(data.cardIds).not.toContain(cardElsewhere)
    expect(data.cardIds).toContain(cardInInstall)
  })
})

describe("the install's own deck", () => {
  it('counts its cards', async () => {
    const r = await route()
    const res = await r.POST!(post(body({ deckIds: [deckInInstall] })))
    expect(res.status).toBe(200)
    const data = (await res.json()) as { cardIds: number[] }
    expect(data.cardIds).toContain(cardInInstall)
  })
})
