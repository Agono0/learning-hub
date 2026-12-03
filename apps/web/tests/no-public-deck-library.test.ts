/**
 * Decks are shared by link only (spec 10.102 NDL-001), and this proves it at the door rather than
 * in the source text.
 *
 * The earlier version of this check walked app/api for a path matching a name pattern and grepped
 * the decks handler for one of four identifier names. That proved the shape of a refactor: a
 * listing at an innocent path passed it, a handler that named `requirePrincipal` and still answered
 * a stranger passed it, and a correctly gated handler using another name failed it. So this drives
 * the real route instead: no principal gets a refusal and no deck rows, the owner gets rows.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-deck-reach-')), 'decks.db')

const DECK_NAME = 'Reach contract deck'
const url = (path: string) => `http://localhost${path}`
const stranger = (path: string) => new Request(url(path))
const owner = (path: string) => new Request(url(path), { headers: ownerHeaders() })

let store: typeof import('@learning-hub/db')
let decksRoute: typeof import('@/server/handlers/decks/route')

beforeAll(async () => {
  store = await import('@learning-hub/db')
  decksRoute = await import('@/server/handlers/decks/route')
  await store.db.insert(store.decks).values({ name: DECK_NAME })
})

describe('a deck listing answers only its owner (NDL-001.3, NDL-001.7)', () => {
  it('refuses a request with no principal, and returns no deck rows with the refusal', async () => {
    const response = await decksRoute.GET(stranger('/api/decks'))
    expect([401, 403]).toContain(response.status)
    const body = await response.text()
    expect(body).not.toContain(DECK_NAME)
    expect(body).not.toMatch(/"decks"\s*:\s*\[\s*\{/)
  })

  it('answers the owner with the deck rows', async () => {
    const response = await decksRoute.GET(owner('/api/decks'))
    expect(response.status).toBe(200)
    const body = (await response.json()) as { decks: { name: string }[] }
    expect(Array.isArray(body.decks)).toBe(true)
    expect(body.decks.map((deck) => deck.name)).toContain(DECK_NAME)
  })
})
