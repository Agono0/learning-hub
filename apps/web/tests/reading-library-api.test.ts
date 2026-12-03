import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { OwnerRequest as Request } from './helpers/principal'
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-reading-library-')), 'test.db')
let db: typeof import('@learning-hub/db')
let route: typeof import('../src/server/handlers/reading/route')
beforeAll(async () => {
  db = await import('@learning-hub/db')
  route = await import('../src/server/handlers/reading/route')
  for (let i = 0; i < 205; i++)
    db.createSource({
      title: `Fixture ${i}`,
      content: 'content only',
      kind: 'article',
      priority: 90,
    })
  db.createSource({
    title: 'Rare 100%_title',
    content: 'private row content',
    kind: 'pdf',
    status: 'done',
    priority: 1,
  })
})
const request = (query = '') => new Request(`http://localhost/api/reading${query}`)
describe('Reading library GET compatibility and scope', () => {
  it('keeps queryless clients compatible', async () => {
    const response = await route.GET(request())
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(Object.keys(body)).toEqual(['sources'])
    expect(body.sources).toHaveLength(200)
  })
  it('filters before cap, returns metadata and makes no writes', async () => {
    // The library is what this route must not write. `total_changes()` is the wrong instrument
    // now that the route requires a principal: resolving a session updates its own row, which is
    // bookkeeping, not a library write.
    // Scoped to this file's own fixtures: vitest shares the database across suites in a run, so a
    // whole-table count measures other suites as well as this route.
    const libState = () =>
      db
        .getRawDb()
        .prepare(
          "SELECT count(*) AS n, max(added_at) AS m FROM sources WHERE title LIKE 'Fixture %' OR title LIKE 'Rare%'",
        )
        .get()
    const before = libState()
    const response = await route.GET(request('?kind=pdf&status=done&q=100%25_&limit=1&offset=0'))
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body.sources).toHaveLength(1)
    expect(body.hasMore).toBe(false)
    expect(body.nextOffset).toBeNull()
    expect(libState()).toEqual(before)
  })
  it('provides deterministic continuation and title-only empty results', async () => {
    const a = await (await route.GET(request('?kind=article&limit=2'))).json()
    const b = await (
      await route.GET(request(`?kind=article&limit=2&offset=${a.nextOffset}`))
    ).json()
    expect(a.hasMore).toBe(true)
    expect(a.sources[1].id).toBeGreaterThan(b.sources[0].id)
    const empty = await (await route.GET(request('?q=private%20row%20content'))).json()
    expect(empty.sources).toEqual([])
  })
  it.each([
    '?kind=unknown',
    '?status=unknown',
    '?limit=-1',
    '?limit=101',
    '?offset=1.5',
    '?offset=100001',
    '?offset=NaN',
    `?q=${'x'.repeat(201)}`,
  ])('rejects invalid scope %s', async (query) => {
    expect((await route.GET(request(query))).status).toBe(400)
  })
})
