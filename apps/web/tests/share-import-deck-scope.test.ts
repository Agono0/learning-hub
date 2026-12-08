/**
 * A share imported into a deck the body names checks that deck against the caller.
 *
 * `targetDeckId` went straight into the transaction and the cards were written into it. The cards
 * carry the deck's workspace, so an import named at another workspace's deck landed inside that
 * workspace as ordinary rows, which is why the unscoped-insert ratchet could not see it.
 *
 * The admitted half is a deck in the install's own content, which is where a single-device install
 * imports to.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-share-import-scope-')), 'test.db')

const ORIGIN = 'http://localhost:3000'
const OTHER_WS = 'ws-share-import-other'

type Route = Record<string, (req: Request) => Promise<Response>>

let owner: TestOwner
let deckElsewhere: number
let deckInInstall: number
let shareString: string

const post = (path: string, json: unknown) => owner.request(path, { method: 'POST', json })

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  db.initDb({ path: process.env.LEARNING_HUB_DB })
  owner = await makeTestOwner({ origin: ORIGIN })
  db.getDb()
    .insert(db.workspaces)
    .values({
      id: OTHER_WS,
      name: 'Another workspace',
      slug: 'share-import-other',
      createdBy: owner.actorId,
      createdWith: {},
      createdAt: new Date().toISOString(),
    })
    .run()
  const deck = (name: string, workspaceId?: string) =>
    (
      db.getDb()
        .insert(db.decks)
        .values({ name, ...(workspaceId ? { workspaceId } : {}) } as never)
        .returning()
        .all()[0] as { id: number }
    ).id
  deckElsewhere = deck('Deck elsewhere', OTHER_WS)
  deckInInstall = deck('Deck in the install')
  db.getDb()
    .insert(db.cards)
    .values({
      deckId: deckInInstall,
      type: 'basic',
      content: { basic: { front: 'q', back: 'a' } },
      due: new Date().toISOString(),
    } as never)
    .run()

  const exportRoute = (await import('@/server/handlers/share/export/route')) as unknown as Route
  const exported = await exportRoute.POST!(
    post('/api/share/export', { type: 'deck', id: deckInInstall }),
  )
  shareString = ((await exported.json()) as { shareString: string }).shareString
})

const importRoute = async () =>
  (await import('@/server/handlers/share/import/route')) as unknown as Route

describe('a share imported into a deck in another workspace', () => {
  it('is refused', async () => {
    const r = await importRoute()
    const res = await r.POST!(
      post('/api/share/import', { payload: shareString, targetDeckId: deckElsewhere }),
    )
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'deck_not_in_workspace' })
  })
})

describe("a share imported into the install's own deck", () => {
  it('lands', async () => {
    const r = await importRoute()
    const res = await r.POST!(
      post('/api/share/import', { payload: shareString, targetDeckId: deckInInstall }),
    )
    expect(res.status).toBe(200)
  })
})
