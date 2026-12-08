/**
 * A bullet id from the body is read inside the caller's workspace (#2421).
 *
 * `/api/cards/bullet` takes `bulletId`, `noteId` and `deckId` from the body and turns the bullet's
 * text into a card, then links the bullet to it. Before this, the bullet was selected by its id
 * alone: a caller could name another workspace's bullet, have its text read back through the
 * generated card, and have the bullet's card pointer rewritten. Both ids now carry a check - the
 * deck through `requireDeckInWorkspace`, the bullet through the workspace predicate on its own row.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { getDb } from '@learning-hub/db'
import { decks, noteBullets, notes } from '@learning-hub/db/schema/01-content'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-card-bullet-scope-')), 't.db')

const ORIGIN = 'http://localhost:3000'
const OTHER = 'ws-somebody-else'

let owner: TestOwner
let deckId: number
let otherNote: number
let otherBullet: number
let ownNote: number
let ownBullet: number

const bulletCard = (id: number) =>
  getDb().select({ cardId: noteBullets.cardId }).from(noteBullets).where(eq(noteBullets.id, id)).get()
    ?.cardId

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  const db = getDb()
  deckId = db
    .insert(decks)
    .values({ name: 'Install content', workspaceId: null })
    .returning()
    .all()[0]!.id
  const note = (workspaceId: string | null) =>
    db
      .insert(notes)
      .values({ workspaceId, title: 'n', content: 'c', createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
      .returning()
      .all()[0]!.id
  const bullet = (noteId: number, workspaceId: string | null) =>
    db
      .insert(noteBullets)
      .values({ noteId, workspaceId, content: 'front :: back', position: 0, updatedAt: new Date().toISOString() })
      .returning()
      .all()[0]!.id
  otherNote = note(OTHER)
  otherBullet = bullet(otherNote, OTHER)
  ownNote = note(null)
  ownBullet = bullet(ownNote, null)
})

describe('POST /api/cards/bullet', () => {
  it('refuses a bullet from another workspace and links nothing', async () => {
    const H = await import('@/server/handlers/cards/bullet/route')
    const res = await H.POST(
      owner.request('/api/cards/bullet', {
        method: 'POST',
        json: { noteId: otherNote, bulletId: otherBullet, deckId, content: 'front :: back' },
      }),
    )
    expect(res.status).toBe(404)
    expect(bulletCard(otherBullet) ?? null).toBe(null)
  })

  it('turns the caller’s own bullet into a card, which is the control', async () => {
    const H = await import('@/server/handlers/cards/bullet/route')
    const res = await H.POST(
      owner.request('/api/cards/bullet', {
        method: 'POST',
        json: { noteId: ownNote, bulletId: ownBullet, deckId, content: 'front :: back' },
      }),
    )
    expect(res.status).toBe(200)
    expect(bulletCard(ownBullet)).toBeGreaterThan(0)
  })
})
