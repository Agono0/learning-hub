/**
 * An undo journal id from the body restores only the caller's own cards (#2421).
 *
 * `/api/cards/bulk-replace/undo` takes `undoId` from the body and replays the journal row: every
 * card the replacement touched is written back to its `before` content. Before this, the id was the
 * only thing that decided which row was replayed, so a caller who named another workspace's journal
 * row restored that workspace's cards. The repository now takes the caller's workspace and answers
 * the same "nothing to undo" a missing row gets, so the route cannot be used to learn which ids
 * exist.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { getDb } from '@learning-hub/db'
import { cardReplaceUndos, cards, decks } from '@learning-hub/db/schema/01-content'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-card-undo-scope-')), 't.db')

const ORIGIN = 'http://localhost:3000'
const OTHER = 'ws-somebody-else'
const BEFORE = { basic: { front: 'before', back: 'a' } }
const AFTER = { basic: { front: 'after', back: 'a' } }

let owner: TestOwner
let ownCard: number
let otherCard: number
let ownUndo: number
let otherUndo: number

const contentOf = (id: number) =>
  getDb().select({ content: cards.content }).from(cards).where(eq(cards.id, id)).get()?.content

const journal = (cardId: number, workspaceId: string | null) =>
  getDb()
    .insert(cardReplaceUndos)
    .values({
      workspaceId,
      field: 'front',
      count: 1,
      logLine: 'replace',
      payload: JSON.stringify([{ cardId, before: BEFORE }]),
      createdAt: new Date().toISOString(),
    })
    .returning()
    .all()[0]!.id

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  const db = getDb()
  const deck = db
    .insert(decks)
    .values({ name: 'Install content', workspaceId: null })
    .returning()
    .all()[0]!.id
  const card = () =>
    db
      .insert(cards)
      .values({
        deckId: deck,
        workspaceId: null,
        type: 'basic',
        content: AFTER as never,
        due: new Date().toISOString(),
      })
      .returning()
      .all()[0]!.id
  ownCard = card()
  otherCard = card()
  ownUndo = journal(ownCard, null)
  otherUndo = journal(otherCard, OTHER)
})

describe('POST /api/cards/bulk-replace/undo', () => {
  it('refuses a journal row from another workspace and restores nothing', async () => {
    const H = await import('@/server/handlers/cards/bulk-replace/undo/route')
    const res = await H.POST(owner.request('/api/cards/bulk-replace/undo', { method: 'POST', json: { undoId: otherUndo } }))
    expect(res.status).toBe(404)
    expect(contentOf(otherCard)).toEqual(AFTER)
  })

  it('replays the caller’s own journal row, which is the control', async () => {
    const H = await import('@/server/handlers/cards/bulk-replace/undo/route')
    const res = await H.POST(owner.request('/api/cards/bulk-replace/undo', { method: 'POST', json: { undoId: ownUndo } }))
    expect(res.status).toBe(200)
    expect(contentOf(ownCard)).toEqual(BEFORE)
  })
})
