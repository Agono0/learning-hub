/**
 * /api/search operator surface (spec 04.02 PGS-041): the route returns typed
 * errors with character ranges, applied filters, the unsupported line, and
 * the operator support lists the help sheet is built from. Plain queries keep
 * their original answer shape.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'
const authed = (url: string, init?: RequestInit) =>
  new Request(url, { ...init, headers: { ...ownerHeaders(), ...(init?.headers ?? {}) } })

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'searchops-')), 'db.sqlite')

let GET: (typeof import('@/server/handlers/search/route'))['GET']

const get = (q: string, extra = '') =>
  GET(authed(`http://localhost/api/search?q=${encodeURIComponent(q)}${extra}`))

beforeAll(async () => {
  GET = (await import('@/server/handlers/search/route')).GET
  const { db, notes } = await import('@/lib/db').then(async () => {
    const dbmod = await import('@learning-hub/db')
    return { db: dbmod.getDb(), notes: dbmod.notes }
  })
  db.insert(notes)
    .values([
      { title: 'Spaced repetition deck plan', content: 'Arabic verbs and retrieval practice' },
      { title: 'Arabic verbs drill', content: 'Daily ten minutes' },
    ])
    .run()
})

it('returns structured errors with character ranges for a bad operator value', async () => {
  const body = await (await get('kind:cats')).json()
  expect(body.ok).toBe(true)
  expect(body.errors).toHaveLength(1)
  expect(body.errors[0]).toMatchObject({ code: 'invalid-operator-value', start: 0, end: 9 })
  // The invalid value is dropped, not searched as text (QRY-002).
  expect(body.problems ?? []).toEqual([])
})

it('applies kind: and reports filters the index cannot answer', async () => {
  const body = await (await get('arabic kind:note tag:bio')).json()
  expect(body.ok).toBe(true)
  // The chip row shows every recognized filter; the index answered only kind:.
  expect(body.filters).toEqual([
    { key: 'kind', value: 'note' },
    { key: 'tag', value: 'bio' },
  ])
  expect(body.unsupported).toContain('tag:bio')
  expect(body.unsupported).not.toContain('kind:note')
  expect(body.hits.every((h: { kind: string }) => h.kind === 'note')).toBe(true)
})

it('excludes with a leading minus', async () => {
  const body = await (await get('arabic -drill')).json()
  expect(body.hits.map((h: { title: string }) => h.title)).toEqual(['Spaced repetition deck plan'])
})

it('advertises only what the executor applies', async () => {
  const body = await (await get('arabic')).json()
  expect(body.operatorSupport.supported).toEqual([
    'kind',
    'tag',
    'source',
    'before',
    'after',
    'has',
    'title',
    'due',
    'created',
  ])
  // Recognized by the grammar but with no real column yet: disclosed, not applied.
  expect(body.operatorSupport.recognized).toContain('path')
  expect(body.operatorSupport.recognized).toContain('in')
})

it('keeps the plain path unchanged for a query without operators', async () => {
  const body = await (await get('arabic verbs')).json()
  expect(body.ok).toBe(true)
  expect(body.errors).toEqual([])
  expect(body.filters).toEqual([])
  expect(body.unsupported).toEqual([])
  expect(body.hits.length).toBeGreaterThan(0)
})

it('reports an unbalanced quote with its range and still answers', async () => {
  const body = await (await get('verbs "unfinished')).json()
  expect(body.errors[0]).toMatchObject({ code: 'unbalanced-quote', start: 6 })
  expect(body.ok).toBe(true)
})
