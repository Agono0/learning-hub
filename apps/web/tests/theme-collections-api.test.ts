/**
 * Theme collections (MKT-1400) through the handler: the count bounds, a price refused by name, a nested
 * collection refused, the manual order kept, and installing one theme at a time from what the collection
 * actually lists.
 */
import { beforeAll, describe, expect, it, vi } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-col-')), 'r.db')

vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))

let R: typeof import('../src/server/handlers/themes/collections/route')
let install: typeof import('../src/server/handlers/themes/collections/[id]/install/route')

const post = (url: string, body: unknown) =>
  new Request(`http://x${url}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

const create = (body: Record<string, unknown>) =>
  R.POST(post('/api/themes/collections', { ownerKind: 'user', ...body }))

const items = (n: number) => Array.from({ length: n }, (_, i) => ({ themeId: `theme-${i + 1}` }))

beforeAll(async () => {
  R = await import('../src/server/handlers/themes/collections/route')
  install = await import('../src/server/handlers/themes/collections/[id]/install/route')
  const db = await import('@learning-hub/db')
  db.getDb().delete(db.themeCollections).run()
})

describe('creating a collection', () => {
  it('keeps the manual order it was given', async () => {
    const res = await create({
      title: 'Quiet studio',
      items: [{ themeId: 'calm' }, { themeId: 'paper' }, { themeId: 'ink' }],
    })
    expect(res.status).toBe(201)
    const body = (await res.json()) as {
      collection: { items: { themeId: string }[]; owner: { id: string } }
    }
    expect(body.collection.items.map((item) => item.themeId)).toEqual(['calm', 'paper', 'ink'])
    expect(body.collection.owner.id).toBeTruthy()
  })

  it('refuses one item with the minimum named', async () => {
    const res = await create({ title: 'Too small', items: items(1) })
    expect(res.status).toBe(422)
    const body = (await res.json()) as { error: string; detail: { min: number } }
    expect(body.error).toBe('too_few_items')
    expect(body.detail.min).toBe(2)
  })

  it('refuses twenty-one items with the maximum named', async () => {
    const res = await create({ title: 'Too big', items: items(21) })
    const body = (await res.json()) as { error: string; detail: { max: number } }
    expect(body.error).toBe('too_many_items')
    expect(body.detail.max).toBe(20)
  })

  it('refuses a price by name rather than storing it', async () => {
    const res = await create({ title: 'Paid', items: items(2), price: 900 })
    const body = (await res.json()) as { error: string; detail: { field: string } }
    expect(body.error).toBe('price_not_allowed')
    expect(body.detail.field).toBe('price')
  })

  it('refuses a collection nested inside one', async () => {
    const res = await create({
      title: 'Nested',
      items: [{ themeId: 'a' }, { themeId: 'b', items: [{ themeId: 'c' }] }],
    })
    expect(((await res.json()) as { error: string }).error).toBe('nested_collection')
  })
})

describe('installing from a collection', () => {
  it('installs one theme the collection lists and counts it', async () => {
    const created = await create({ title: 'Pick one', items: items(3) })
    const { collection } = (await created.json()) as { collection: { id: string } }
    const res = await install.POST(
      post(`/api/themes/collections/${collection.id}/install`, { themeId: 'theme-2' }),
      { params: Promise.resolve({ id: collection.id }) },
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { installed: boolean; themeId: string; installs: number }
    expect(body).toMatchObject({ installed: true, themeId: 'theme-2', installs: 1 })
  })

  it('refuses a theme the collection does not list', async () => {
    const created = await create({ title: 'Not listed', items: items(2) })
    const { collection } = (await created.json()) as { collection: { id: string } }
    const res = await install.POST(
      post(`/api/themes/collections/${collection.id}/install`, { themeId: 'other' }),
      { params: Promise.resolve({ id: collection.id }) },
    )
    expect(res.status).toBe(422)
    expect(((await res.json()) as { error: string }).error).toBe('not_a_theme')
  })

  it('answers 404 for a collection nobody made', async () => {
    const res = await install.POST(
      post('/api/themes/collections/col_missing/install', { themeId: 'x' }),
      {
        params: Promise.resolve({ id: 'col_missing' }),
      },
    )
    expect(res.status).toBe(404)
  })

  it('lists what was created with its item count', async () => {
    const res = await R.GET(new Request('http://x/api/themes/collections'))
    const body = (await res.json()) as {
      collections: { id: string; title: string; itemCount: number }[]
    }
    expect(body.collections.length).toBeGreaterThan(0)
    expect(body.collections[0]?.itemCount).toBeGreaterThanOrEqual(2)
  })
})
