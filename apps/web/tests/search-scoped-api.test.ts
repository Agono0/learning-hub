import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'
const authed = (url: string, init?: RequestInit) =>
  new Request(url, { ...init, headers: { ...ownerHeaders(), ...(init?.headers ?? {}) } })
process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-scoped-api-')), 'db.sqlite')
let GET: typeof import('../src/server/handlers/search/route').GET
beforeAll(async () => {
  const db = await import('@learning-hub/db')
  GET = (await import('../src/server/handlers/search/route')).GET
  for (let i = 0; i < 32; i++)
    db.db
      .insert(db.notes)
      .values({ title: `apiscopetoken note ${i}`, content: 'body' })
      .run()
  for (let i = 0; i < 29; i++)
    db.db
      .insert(db.quotes)
      .values({ text: `apiscopetoken quote ${i}`, author: 'Fixture' })
      .run()
  for (let i = 0; i < 12; i++) db.createTaskItem({ title: `apiscopetoken task ${i}` })
})
async function get(query: string) {
  const res = await GET(authed(`http://localhost/api/search?${query}`))
  return { status: res.status, body: await res.json() }
}
describe('scoped search handler', () => {
  it('preserves the old no-options envelope and task precedence', async () => {
    const { body } = await get('q=apiscopetoken')
    // PGS-041 widened the envelope with operator metadata and tag chips; the old keys remain.
    expect(Object.keys(body).sort()).toEqual(
      [
        'errors',
        'filters',
        'hits',
        'mode',
        'ok',
        'operatorSupport',
        'tagChips',
        'unsupported',
      ].sort(),
    )
    expect(body.hits[0].kind).toBe('task')
    expect(body.hits.filter((h: { kind: string }) => h.kind === 'task')).toHaveLength(8)
  })
  it('retrieves complete bounded pages within a later knowledge kind without tasks', async () => {
    const first = (await get('q=apiscopetoken&kind=quote')).body
    expect(first.hits).toHaveLength(24)
    expect(first.hits.every((h: { kind: string }) => h.kind === 'quote')).toBe(true)
    expect(first.nextOffset).toBe(24)
    expect(first.hasMore).toBe(true)
    const last = (await get('q=apiscopetoken&kind=quote&offset=24')).body
    expect(last.hits).toHaveLength(5)
    expect(last.hasMore).toBe(false)
    expect(last.nextOffset).toBeNull()
  })
  it('keeps task search capped and explicitly describes overview limits', async () => {
    const tasks = (await get('q=apiscopetoken&kind=task')).body
    expect(tasks.hits).toHaveLength(8)
    expect(tasks.hits.every((h: { kind: string }) => h.kind === 'task')).toBe(true)
    expect(tasks.hasMore).toBe(false)
    expect(tasks.taskCap).toBe(8)
    expect((await get('q=apiscopetoken&kind=all')).body.limitedOverview).toBe(true)
  })
  it.each([
    'kind=nope',
    'kind=notes%3BDROP',
    'kind=note&limit=0',
    'kind=note&limit=51',
    'kind=note&offset=5001',
    'kind=note&offset=-1',
    'kind=task&offset=1',
    'kind=all&offset=24',
    'kind=note&limit=NaN',
    'kind=note&limit=',
    'kind=note&offset=1.5',
  ])('rejects invalid scope/bounds %s', async (query) =>
    expect((await get('q=x&' + query)).status).toBe(400),
  )
  it('empty and injection-shaped queries are data, not writes', async () => {
    expect((await get('q=&kind=quote')).body.hits).toEqual([])
    expect((await get('q=%27%3BDROP%20TABLE%20notes%3B--&kind=note')).status).toBe(200)
    expect((await get('q=apiscopetoken&kind=note')).body.hits).toHaveLength(24)
  })
})
