/**
 * A highlight becomes a card back only when its source is in the caller's reading workspace.
 *
 * `createCardsFromHighlights` read the highlight by id with no workspace filter, and the highlight's
 * text is the card's default back. So a caller could name another workspace's highlight, get a card
 * whose back was that quote, and read it out of the response. `highlights` has no workspace column
 * of its own: it reaches one through `sourceId`, which is why the join to `sources` is the only way
 * in, and why the check is the source's workspace rather than the deck's.
 *
 * The admitted half is a highlight on a source in the install's own reading workspace, which is
 * `local` for the reading family.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-highlight-card-')), 'test.db')

const ORIGIN = 'http://localhost:3000'
const OTHER_WS = 'ws-highlight-other'

type Route = Record<string, (req: Request) => Promise<Response>>

let owner: TestOwner
let deckId: number
let foreignHighlight: number
let ownHighlight: number

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  db.initDb({ path: process.env.LEARNING_HUB_DB })
  owner = await makeTestOwner({ origin: ORIGIN })
  const conn = db.getDb()
  conn
    .insert(db.workspaces)
    .values({
      id: OTHER_WS,
      name: 'Another workspace',
      slug: 'highlight-other',
      createdBy: owner.actorId,
      createdWith: {},
      createdAt: new Date().toISOString(),
    })
    .run()
  deckId = (
    conn
      .insert(db.decks)
      .values({ name: 'Highlights deck' } as never)
      .returning()
      .all()[0] as { id: number }
  ).id

  const source = (title: string) => db.createSource({ title, content: 'x' }, { db: conn }).id
  // `createSource` files a source in the reading family's install workspace; moving one row to a
  // named workspace is what makes it somebody else's.
  const foreignSource = source('Their book')
  conn.update(db.sources).set({ workspaceId: OTHER_WS }).where(eq(db.sources.id, foreignSource)).run()
  const ownSource = source('My book')

  const highlight = (sourceId: number, text: string) =>
    db.createHighlightCandidates(sourceId, [text], { db: conn })[0]!.id
  foreignHighlight = highlight(foreignSource, 'their private quote')
  ownHighlight = highlight(ownSource, 'my quote')
})

const post = (items: unknown[]) =>
  (async () =>
    (await import('@/server/handlers/highlights/cards/route')) as unknown as Route)().then((route) =>
    route.POST!(
      owner.request('/api/highlights/cards', { method: 'POST', json: { deckId, items } }),
    ),
  )

describe('a highlight in another workspace', () => {
  it('is not readable as a card back', async () => {
    const res = await post([{ highlightId: foreignHighlight, front: 'What does it say?' }])
    expect(res.status).toBe(200)
    const body = (await res.json()) as {
      created: Array<{ cardId: number }>
      skippedInvalid: number[]
    }
    expect(body.created).toEqual([])
    expect(body.skippedInvalid).toEqual([foreignHighlight])
  })
})

describe('a highlight in the install', () => {
  it('becomes a card whose back is the quote', async () => {
    const res = await post([{ highlightId: ownHighlight, front: 'What did I read?' }])
    expect(res.status).toBe(200)
    const body = (await res.json()) as { created: Array<{ cardId: number }> }
    expect(body.created).toHaveLength(1)
    const db = await import('@learning-hub/db')
    const card = db
      .getDb()
      .select()
      .from(db.cards)
      .where(eq(db.cards.id, body.created[0]!.cardId))
      .get() as { content: { basic: { back: string } } }
    expect(card.content.basic.back).toBe('my quote')
  })
})
