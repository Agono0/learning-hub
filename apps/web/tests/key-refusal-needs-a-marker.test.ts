/**
 * A key is admitted only where the route says so, and only for the capability it names.
 *
 * Two routes, one of each kind. The decks read carries the marker and names `content.read`, and its
 * own header says a key is bounded by its scopes there, so a `deck:read` key reads it. The mind-map
 * read names nothing at all, so a key is refused - not for want of a scope, but because the route
 * never said a key could reach it. The owner's session is unaffected on both, which is the half that
 * proves the change is about credentials and not about people.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { restrictedBearerHeaders, restrictedPrincipalLookup } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-key-marker-')), 'api.db')

vi.mock('@learning-hub/db', async (importOriginal) => {
  const real = await importOriginal<typeof import('@learning-hub/db')>()
  return {
    ...real,
    principalLookup: () =>
      restrictedPrincipalLookup(real.principalLookup(), { scopes: ['deck:read'] }),
  }
})

const ORIGIN = 'http://localhost:3000'
const HEADERS = restrictedBearerHeaders(ORIGIN)

const keyed = (path: string) => new Request(new URL(path, ORIGIN), { headers: HEADERS })

let decks: typeof import('@/server/handlers/decks/route')
let mindmaps: typeof import('@/server/handlers/mindmaps/route')
let owner: TestOwner

beforeAll(async () => {
  await import('@learning-hub/db').then((m) => m.initDb({ path: process.env.LEARNING_HUB_DB as string }))
  owner = await makeTestOwner({ origin: ORIGIN })
  decks = await import('@/server/handlers/decks/route')
  mindmaps = await import('@/server/handlers/mindmaps/route')
})

describe('a deck:read key', () => {
  it('reads the route that names its capability and marks itself key-safe', async () => {
    const res = await decks.GET(keyed('/api/decks'))
    expect(res.status).toBe(200)
  })

  it('is refused by a route that never said a key could reach it', async () => {
    const res = await mindmaps.GET(keyed('/api/mindmaps'))
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'session_required' })
  })
})

describe("the owner's own session", () => {
  it('is unaffected on both routes', async () => {
    const a = await decks.GET(owner.request('/api/decks'))
    expect(a.status).toBe(200)
    const b = await mindmaps.GET(owner.request('/api/mindmaps'))
    expect(b.status).not.toBe(403)
  })
})
