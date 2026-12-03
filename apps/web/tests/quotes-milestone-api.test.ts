/**
 * GET /api/quotes/milestone (lane A16, QTS-503): owner session first, a bad kind is 400, the pick
 * prefers the moment's tags, is stable per kind, skips hidden quotes and survives an empty library.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-quotes-milestone-')), 'a.db')

let route: typeof import('../src/server/handlers/quotes/milestone/route')
let db: typeof import('@learning-hub/db')
let owner: TestOwner

beforeAll(async () => {
  owner = await makeTestOwner()
  route = await import('../src/server/handlers/quotes/milestone/route')
  db = await import('@learning-hub/db')
  // Start from an empty library: the seed is not run by a bare initDb, but be explicit.
  for (const q of db.listQuotes().quotes) db.deleteQuote(q.id)
})

const ctx = { params: Promise.resolve({}) }
const get = (kind: string) => route.GET(owner.request(`/api/quotes/milestone?kind=${kind}`), ctx)
type Body = { quote: { id: number; tags: string[] } | null; kind: string }

describe('credentials', () => {
  it('answers 401 with no credential, even with a decoy actor header', async () => {
    const res = await route.GET(
      new Request('http://localhost:3000/api/quotes/milestone?kind=streak&actorId=local', {
        headers: { host: 'localhost:3000', 'x-actor-id': 'local' },
      }),
      ctx,
    )
    expect(res.status).toBe(401)
  })
})

describe('owner session', () => {
  it('returns quote null for an empty library, not an error', async () => {
    const res = await get('level-up')
    expect(res.status).toBe(200)
    expect(((await res.json()) as Body).quote).toBeNull()
  })

  it('rejects an unknown kind', async () => {
    expect((await get('nonsense')).status).toBe(400)
    const none = await route.GET(owner.request('/api/quotes/milestone'), ctx)
    expect(none.status).toBe(400)
  })

  it('prefers quotes tagged for the moment and is stable per kind', async () => {
    const mastery = db.createQuote({
      text: 'Mastery quote here',
      author: 'A One',
      tags: ['mastery'],
    })
    db.createQuote({ text: 'Humor quote here', author: 'B Two', tags: ['humor'] })
    db.createQuote({ text: 'Other quote here', author: 'C Three', tags: ['focus'] })
    const first = (await (await get('level-up')).json()) as Body
    const again = (await (await get('level-up')).json()) as Body
    expect(first.quote?.id).toBe(mastery.id)
    expect(again.quote?.id).toBe(first.quote?.id)
    expect(first.kind).toBe('level-up')
  })

  it('never offers a hidden quote', async () => {
    const only = db.listQuotes().quotes
    for (const q of only) db.updateQuote(q.id, { hidden: true })
    const res = (await (await get('streak')).json()) as Body
    expect(res.quote).toBeNull()
  })
})
