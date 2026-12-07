/**
 * Accepting a capture addressed by id is refused to a key pinned to a workspace.
 *
 * The path names the capture and nothing in the request names a workspace, so the key pin has
 * nothing to compare, and the row is read by id alone. The capture inbox has no workspace column at
 * all: it is the install's own inbox, so a key that carries a pin names a workspace that cannot own
 * the row it is accepting, and the note it creates is written at install level.
 *
 * The admitted half is the owner's session, which holds the install's own content.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-capture-accept-')), 'test.db')

const ORIGIN = 'http://localhost:3000'
const KEY_WS = 'ws-key-tenant'

type Route = Record<string, (req: Request, ctx: unknown) => Promise<Response>>

let owner: TestOwner
let pinned: RestrictedKey
let captureId: number
let deckId: number
let installDeckId: number

const call = (id: number, headers: Record<string, string>) =>
  new Request(new URL(`/api/capture/items/${id}/accept`, ORIGIN), {
    method: 'POST',
    headers: {
      host: 'localhost:3000',
      origin: ORIGIN,
      'content-type': 'application/json',
      ...headers,
    },
    body: JSON.stringify({ destination: 'card', deckId, front: 'Q', back: 'A' }),
  })
const ctx = (id: number) => ({ params: Promise.resolve({ id: String(id) }) })

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  db.initDb({ path: process.env.LEARNING_HUB_DB })
  owner = await makeTestOwner({ origin: ORIGIN })
  db.getDb()
    .insert(db.workspaces)
    .values({
      id: KEY_WS,
      name: 'Key workspace',
      slug: 'key-tenant',
      createdBy: owner.actorId,
      createdWith: {},
      createdAt: new Date().toISOString(),
    })
    .run()
  captureId = db.createQuickCapture({ text: 'A capture that belongs to the install' }).id
  deckId = (
    db.getDb().insert(db.decks).values({ name: 'Tenant deck', workspaceId: KEY_WS } as never).returning().all()[0] as { id: number }
  ).id
  installDeckId = db.getDb().insert(db.decks).values({ name: 'Install deck' }).returning().all()[0]!.id
  pinned = mintRestrictedKey(owner, { workspaceId: KEY_WS, label: 'pinned to a tenant' })
})

describe('a capture in the install inbox', () => {
  it('cannot be accepted by a key pinned to a workspace', async () => {
    const route = (await import(
      '@/server/handlers/capture/items/[id]/accept/route'
    )) as unknown as Route
    const res = await route.POST!(call(captureId, pinned.headers), ctx(captureId))
    expect(res.status, await res.clone().text()).toBe(403)
  })
})

describe("the install's own inbox, to a caller who holds it", () => {
  it("is accepted by the owner's session", async () => {
    const route = (await import(
      '@/server/handlers/capture/items/[id]/accept/route'
    )) as unknown as Route
    const req = await owner.request(`/api/capture/items/${captureId}/accept`, {
      method: 'POST',
      json: { destination: 'card', deckId: installDeckId, front: 'Q', back: 'A' },
    })
    const res = await route.POST!(req, ctx(captureId))
    expect(res.status, await res.clone().text()).toBe(200)
  })
})
