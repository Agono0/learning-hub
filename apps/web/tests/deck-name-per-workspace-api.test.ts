/**
 * A deck name is unique inside a workspace, not across the install (#2421).
 *
 * The old unique index was on `name` alone, so the first workspace to take a name stopped every other
 * workspace from using it, and the 409 handed the caller the conflicting row - another workspace's
 * deck, name and description. Now two workspaces may each hold "Biology", a conflict can only be the
 * caller's own deck, and the refusal carries the name and nothing read from the table.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { decks, getDb } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-deck-name-')), 't.db')

const ORIGIN = 'http://localhost:3000'
const OTHER = 'ws-somebody-else'

let owner: TestOwner
let H: typeof import('@/server/handlers/decks/route')

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  H = await import('@/server/handlers/decks/route')
  // Another workspace already has a deck called Biology.
  getDb().insert(decks).values({ name: 'Biology', workspaceId: OTHER }).run()
})

const create = (name: string) => H.POST(owner.request('/api/decks', { method: 'POST', json: { name } }))

describe('POST /api/decks', () => {
  it('lets the caller use a name another workspace already holds', async () => {
    const res = await create('Biology')
    expect(res.status).toBe(201)
    const body = (await res.json()) as { deck: { id: number; name: string; workspaceId: string | null } }
    expect(body.deck.name).toBe('Biology')
    // The create writes the caller's workspace, which is the install's own here.
    expect(body.deck.workspaceId).toBeNull()
  })

  it('refuses a second deck with the same name in the same workspace, and returns no row', async () => {
    const res = await create('Biology')
    expect(res.status).toBe(409)
    const body = (await res.json()) as { error: string; name: string; deck?: unknown }
    expect(body.name).toBe('Biology')
    expect(body.deck).toBeUndefined()
  })

  it('keeps the two workspaces independent', () => {
    const rows = getDb().select().from(decks).all().filter((row) => row.name === 'Biology')
    expect(rows).toHaveLength(2)
    expect(new Set(rows.map((row) => row.workspaceId))).toEqual(new Set([null, OTHER]))
  })
})
