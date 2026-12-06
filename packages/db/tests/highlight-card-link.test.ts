import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import {
  cards,
  createManualHighlight,
  createSource,
  decks,
  initDb,
  listHighlights,
  setDb,
  updateHighlightLink,
  type LearningHubDB,
} from '../src/index'

/** The install's own workspace: every row these tests write is 'local' (716's default). */
const WS = 'local'

let db: LearningHubDB
beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-hlink-')), 'h.db') })
  setDb(db)
})

it('adds a manual highlight with a note, links and unlinks a card, and refuses unknown ids', () => {
  const source = createSource({ title: 'Book', content: 'Body.' }, { db })
  const [deck] = db.insert(decks).values({ name: 'Link deck' }).returning().all()
  const [card] = db
    .insert(cards)
    .values({
      deckId: deck!.id,
      type: 'basic',
      content: { front: 'Q', back: 'A' },
      due: new Date().toISOString(),
    } as never)
    .returning()
    .all()

  expect(createManualHighlight({ sourceId: 9999, text: 'x' }, { workspaceId: WS, db })).toBeNull()
  expect(
    createManualHighlight({ sourceId: source.id, text: '   ' }, { workspaceId: WS, db }),
  ).toBeNull()
  expect(
    createManualHighlight(
      { sourceId: source.id, text: 'x', cardId: 9999 },
      { workspaceId: WS, db },
    ),
  ).toBeNull()

  const h = createManualHighlight(
    { sourceId: source.id, text: ' Spacing beats cramming. ', note: ' my note ' },
    { workspaceId: WS, db },
  )!
  expect(h).toMatchObject({
    text: 'Spacing beats cramming.',
    note: 'my note',
    cardId: null,
    triaged: 1,
  })

  const linked = updateHighlightLink(h.id, { cardId: card!.id }, { db })
  expect(linked).toMatchObject({ cardId: card!.id, note: 'my note' })
  expect(updateHighlightLink(h.id, { cardId: 9999 }, { db })).toBe('no-card')
  expect(updateHighlightLink(12345, { cardId: null }, { db })).toBe('not-found')
  expect(updateHighlightLink(h.id, { note: null }, { db })).toMatchObject({
    note: null,
    cardId: card!.id,
  })
  expect(updateHighlightLink(h.id, { cardId: null }, { db })).toMatchObject({ cardId: null })
  expect(listHighlights({ sourceId: source.id, db })).toHaveLength(1)
})
