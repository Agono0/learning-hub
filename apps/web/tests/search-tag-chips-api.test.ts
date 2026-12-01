/**
 * Tag chips on /api/search and /api/saved-searches (spec 04.02 PGS-041 rule 6):
 * a live tag resolves to a live chip, a deleted tag becomes a dead chip, the
 * rest of the query still runs, and unauthenticated calls are refused.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { resolveTagChips, tagFiltersOf } from '@learning-hub/core/search/tag-chips'
import { ownerHeaders } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'tagchips-')), 'db.sqlite')

const authed = (url: string) => new Request(url, { headers: ownerHeaders() })
let search: typeof import('@/server/handlers/search/route')
let saved: typeof import('@/server/handlers/saved-searches/route')
let db: typeof import('@learning-hub/db')

beforeAll(async () => {
  search = await import('@/server/handlers/search/route')
  saved = await import('@/server/handlers/saved-searches/route')
  db = await import('@learning-hub/db')
  db.tagsRepo.createTag({ name: 'bio/cells' })
  const chem = db.tagsRepo.createTag({ name: 'Chemistry', color: '#3b82f6' })
  expect(chem.ok).toBe(true)
  const gone = db.tagsRepo.createTag({ name: 'old-topic' })
  if (gone.ok) db.tagsRepo.deleteTag(gone.tag.id, { force: true })
})

const get = async (q: string) =>
  (await search.GET(authed(`http://localhost/api/search?q=${encodeURIComponent(q)}`))).json()

it('resolves a live tag, a parent path and a deleted tag to chips', async () => {
  const body = await get('tag:chemistry tag:bio tag:old-topic')
  expect(body.ok).toBe(true)
  expect(body.tagChips.map((c: { status: string }) => c.status)).toEqual(['live', 'live', 'dead'])
  expect(body.tagChips[0]).toMatchObject({ name: 'Chemistry', color: '#3b82f6' })
  expect(body.tagChips[2]).toMatchObject({ status: 'dead', value: 'old-topic' })
  // The query still ran: the applied filters list keeps every tag operator.
  expect(body.filters).toHaveLength(3)
})

it('plain queries carry no chips and negated tags get none', async () => {
  expect((await get('verbs')).tagChips).toEqual([])
  expect((await get('verbs -tag:old-topic')).tagChips).toEqual([])
})

it('saved searches carry per-search chips, dead ones flagged', async () => {
  const { POST } = saved
  await POST(
    new Request('http://localhost/api/saved-searches', {
      method: 'POST',
      headers: { ...ownerHeaders(), 'content-type': 'application/json' },
      body: JSON.stringify({ name: 'Stale', query: 'tag:old-topic kind:note' }),
    }),
  )
  const body = await (await saved.GET(authed('http://localhost/api/saved-searches'))).json()
  const stale = body.searches.find((s: { name: string }) => s.name === 'Stale')
  expect(stale.tagChips).toEqual([{ status: 'dead', value: 'old-topic' }])
})

it('refuses requests without a principal', async () => {
  const res = await search.GET(new Request('http://localhost/api/search?q=tag:x'))
  expect([401, 403]).toContain(res.status)
})

it('resolver folds case, Arabic letter variants and the leading hash', () => {
  const registry = [{ id: 't1', name: 'أحياء', color: null }]
  const chips = resolveTagChips([{ key: 'tag', value: '#احياء' }], registry)
  expect(chips[0]).toMatchObject({ status: 'live', tagId: 't1' })
  expect(resolveTagChips([{ key: 'tag', value: 'x' }], [])).toEqual([
    { status: 'dead', value: 'x' },
  ])
  expect(tagFiltersOf('a tag:"my tag" -tag:b')).toEqual([
    { key: 'tag', value: 'my tag', negated: false },
    { key: 'tag', value: 'b', negated: true },
  ])
})
