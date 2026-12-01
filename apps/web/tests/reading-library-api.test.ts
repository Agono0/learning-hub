import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { OwnerRequest as Request, ownerHeaders } from './helpers/principal'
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
    // A session request records last-seen, so every authenticated call writes a little. Measure
    // that cost on a trivial GET, then require the filtered GET to cost exactly the same: the
    // route itself must add no writes.
    const changes = () =>
      (db.getRawDb().prepare('SELECT total_changes() AS n').get() as { n: number }).n
    ownerHeaders()
    await route.GET(request('?limit=1'))
    const c0 = changes()
    await route.GET(request('?limit=1'))
    const sessionCost = changes() - c0
    const before = changes()
    const response = await route.GET(request('?kind=pdf&status=done&q=100%25_&limit=1&offset=0'))
    expect(response.status).toBe(200)
    const body = await response.json()
    expect(body.sources).toHaveLength(1)
    expect(body.hasMore).toBe(false)
    expect(body.nextOffset).toBeNull()
    expect(changes() - before).toBe(sessionCost)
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
