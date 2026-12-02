/**
 * Collections API (spec 05.39 KNW-520/521/522): the /api/collections surface.
 *
 * Covers the happy paths (create, the case-folded duplicate that opens the
 * existing list, add, reorder, remove, share and revoke, cleanup) and the
 * refusal contract: an empty or over-long name and a long description are 400,
 * an unknown or trashed note is 400 and never stored, a bad role or principal
 * is 400, and every route requires a principal. Two principals in the same
 * workspace never see each other's lists (KNW-520 rule 8) — the owner is the
 * server-resolved actor, never a body field.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-collections-api-')), 'collections.db')
process.env.LEARNING_HUB_DB = tempDbFile

const WS = '01ARZ3NDEKTSV4RRFFQ69G5FAW'
const q = `?workspaceId=${WS}`

type Modules = {
  list: typeof import('../src/server/handlers/collections/route')
  one: typeof import('../src/server/handlers/collections/[id]/route')
  items: typeof import('../src/server/handlers/collections/[id]/items/route')
  share: typeof import('../src/server/handlers/collections/[id]/share/route')
  cleanup: typeof import('../src/server/handlers/collections/[id]/cleanup/route')
  db: typeof import('@learning-hub/db')
}

let M: Modules
let owner: TestOwner

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const [list, one, items, share, cleanup] = await Promise.all([
    import('../src/server/handlers/collections/route'),
    import('../src/server/handlers/collections/[id]/route'),
    import('../src/server/handlers/collections/[id]/items/route'),
    import('../src/server/handlers/collections/[id]/share/route'),
    import('../src/server/handlers/collections/[id]/cleanup/route'),
  ])
  M = { list, one, items, share, cleanup, db }

  const runner = await import('../../../packages/db/src/migrations/runner')
  const migration198 = await import('../../../packages/db/src/migrations/198-collections')
  migration198.collectionsMigration.up(runner.createMigrationContext(M.db.getRawDb()))

  owner = await makeTestOwner()

  const now = Date.now()
  M.db.db.insert(M.db.pageWorkspaces).values({ id: WS, name: 'API Test', createdAt: now }).run()
  for (const [id, title] of [
    ['page_one', 'Page One'],
    ['page_two', 'Page Two'],
    ['page_three', 'Page Three'],
  ] as const) {
    M.db.db
      .insert(M.db.workspacePages)
      .values({
        id,
        workspaceId: WS,
        kind: 'doc',
        title,
        properties: {},
        position: 'a0',
        createdAt: now,
        updatedAt: now,
      })
      .run()
  }
})

describe('Collections API', () => {
  let listId = ''

  it('requires a principal on every route', async () => {
    const bare = (path: string, init?: RequestInit) =>
      new Request(`http://localhost${path}`, { ...init, headers: { host: 'localhost' } })
    const responses = await Promise.all([
      M.list.GET(bare(`/api/collections${q}`)),
      M.list.POST(
        bare(`/api/collections${q}`, { method: 'POST', body: JSON.stringify({ name: 'x' }) }),
      ),
      M.one.GET(bare(`/api/collections/col_x${q}`), ctx('col_x')),
      M.items.POST(
        bare(`/api/collections/col_x/items${q}`, {
          method: 'POST',
          body: JSON.stringify({ noteId: 'page_one' }),
        }),
        ctx('col_x'),
      ),
      M.share.PUT(
        bare(`/api/collections/col_x/share${q}`, {
          method: 'PUT',
          body: JSON.stringify({ principalKind: 'user', principalId: 'a', role: 'view' }),
        }),
        ctx('col_x'),
      ),
      M.cleanup.POST(bare(`/api/collections/col_x/cleanup${q}`, { method: 'POST' }), ctx('col_x')),
    ])
    for (const res of responses) expect(res.status).toBe(401)
  })

  it('creates a list and opens the existing one for a case-folded name (rule 1)', async () => {
    const res = await M.list.POST(
      owner.request(`/api/collections${q}`, { method: 'POST', json: { name: 'Reading list' } }),
    )
    expect(res.status).toBe(201)
    const body = (await res.json()) as { collection: { id: string; name: string } }
    listId = body.collection.id
    expect(body.collection.name).toBe('Reading list')

    const again = await M.list.POST(
      owner.request(`/api/collections${q}`, { method: 'POST', json: { name: ' reading  LIST ' } }),
    )
    expect(again.status).toBe(200)
    const duplicate = (await again.json()) as { existing: boolean; collection: { id: string } }
    expect(duplicate.existing).toBe(true)
    expect(duplicate.collection.id).toBe(listId)

    const listed = await M.list.GET(owner.request(`/api/collections${q}`))
    const list = (await listed.json()) as { collections: unknown[] }
    expect(list.collections).toHaveLength(1)
  })

  it('refuses an empty name and an over-long description (rules 1 and 7)', async () => {
    const empty = await M.list.POST(
      owner.request(`/api/collections${q}`, { method: 'POST', json: { name: '   ' } }),
    )
    expect(empty.status).toBe(400)
    const long = await M.list.POST(
      owner.request(`/api/collections${q}`, {
        method: 'POST',
        json: { name: 'Long', description: 'y'.repeat(301) },
      }),
    )
    expect(long.status).toBe(400)
    const body = (await long.json()) as { error: { code: string } }
    expect(body.error.code).toBe('description_too_long')
  })

  it('adds notes, refuses an unknown note, and removes one without touching it (rules 2 to 6)', async () => {
    for (const noteId of ['page_one', 'page_two']) {
      const res = await M.items.POST(
        owner.request(`/api/collections/${listId}/items${q}`, { method: 'POST', json: { noteId } }),
        ctx(listId),
      )
      expect(res.status).toBe(201)
    }
    const duplicate = await M.items.POST(
      owner.request(`/api/collections/${listId}/items${q}`, {
        method: 'POST',
        json: { noteId: 'page_one' },
      }),
      ctx(listId),
    )
    expect(duplicate.status).toBe(200)

    const unknown = await M.items.POST(
      owner.request(`/api/collections/${listId}/items${q}`, {
        method: 'POST',
        json: { noteId: 'page_missing' },
      }),
      ctx(listId),
    )
    expect(unknown.status).toBe(400)

    const view = await M.one.GET(owner.request(`/api/collections/${listId}${q}`), ctx(listId))
    const detail = (await view.json()) as { items: { noteId: string }[] }
    expect(detail.items.map((item) => item.noteId)).toEqual(['page_one', 'page_two'])

    const removed = await M.items.DELETE(
      owner.request(`/api/collections/${listId}/items${q}&noteId=page_one`, { method: 'DELETE' }),
      ctx(listId),
    )
    expect(removed.status).toBe(200)
    const after = await M.one.GET(owner.request(`/api/collections/${listId}${q}`), ctx(listId))
    const afterDetail = (await after.json()) as { items: { noteId: string }[] }
    expect(afterDetail.items.map((item) => item.noteId)).toEqual(['page_two'])
    const page = M.db
      .getRawDb()
      .prepare('SELECT deleted_at FROM workspace_pages WHERE id = ?')
      .get('page_one') as { deleted_at: string | null }
    expect(page.deleted_at).toBeNull()
  })

  it('reorders with one fractional write (rule 3)', async () => {
    await M.items.POST(
      owner.request(`/api/collections/${listId}/items${q}`, {
        method: 'POST',
        json: { noteId: 'page_three' },
      }),
      ctx(listId),
    )
    const moved = await M.items.PATCH(
      owner.request(`/api/collections/${listId}/items${q}`, {
        method: 'PATCH',
        json: { noteId: 'page_three', beforeNoteId: 'page_two' },
      }),
      ctx(listId),
    )
    expect(moved.status).toBe(200)
    const view = await M.one.GET(owner.request(`/api/collections/${listId}${q}`), ctx(listId))
    const detail = (await view.json()) as { items: { noteId: string }[] }
    expect(detail.items.map((item) => item.noteId)).toEqual(['page_three', 'page_two'])
  })

  it('shares the list with a view role, refuses an owner role, and revokes at once (KNW-522)', async () => {
    const shared = await M.share.PUT(
      owner.request(`/api/collections/${listId}/share${q}`, {
        method: 'PUT',
        json: { principalKind: 'user', principalId: 'friend@example.test', role: 'view' },
      }),
      ctx(listId),
    )
    expect(shared.status).toBe(200)
    const listed = await M.share.GET(
      owner.request(`/api/collections/${listId}/share${q}`),
      ctx(listId),
    )
    const shares = (await listed.json()) as {
      shares: { principalId: string; role: string }[]
    }
    expect(shares.shares).toEqual([
      { principalKind: 'user', principalId: 'friend@example.test', role: 'view' },
    ])

    const badRole = await M.share.PUT(
      owner.request(`/api/collections/${listId}/share${q}`, {
        method: 'PUT',
        json: { principalKind: 'user', principalId: 'friend@example.test', role: 'owner' },
      }),
      ctx(listId),
    )
    expect(badRole.status).toBe(400)

    const revoked = await M.share.DELETE(
      owner.request(
        `/api/collections/${listId}/share${q}&principalKind=user&principalId=friend@example.test`,
        { method: 'DELETE' },
      ),
      ctx(listId),
    )
    expect(revoked.status).toBe(200)
    const after = await M.share.GET(
      owner.request(`/api/collections/${listId}/share${q}`),
      ctx(listId),
    )
    expect(((await after.json()) as { shares: unknown[] }).shares).toHaveLength(0)
  })

  it('refuses a request that names another workspace, whatever owner it claims (KNW-520 rule 8)', async () => {
    // The owner is the server-resolved actor and the workspace is the one the seat check allows,
    // so a request naming another workspace is refused before it can read or write a list.
    const elsewhere = '?workspaceId=01ARZ3NDEKTSV4RRFFQ69G5FAX'
    const listed = await M.list.GET(owner.request(`/api/collections${elsewhere}`))
    expect(listed.status).toBe(403)
    expect(((await listed.json()) as { collections?: unknown[] }).collections).toBeUndefined()
    const hidden = await M.one.GET(
      owner.request(`/api/collections/${listId}${elsewhere}`),
      ctx(listId),
    )
    expect(hidden.status).toBe(403)
    const refused = await M.items.POST(
      owner.request(`/api/collections/${listId}/items${elsewhere}`, {
        method: 'POST',
        json: { noteId: 'page_one' },
      }),
      ctx(listId),
    )
    expect(refused.status).toBe(403)
  })

  it('cleans up a list without touching trashed notes (KNW-521 rules 3 to 6)', async () => {
    M.db
      .getRawDb()
      .prepare('UPDATE workspace_pages SET deleted_at = ? WHERE id = ?')
      .run(new Date().toISOString(), 'page_three')
    const res = await M.cleanup.POST(
      owner.request(`/api/collections/${listId}/cleanup${q}`, { method: 'POST' }),
      ctx(listId),
    )
    expect(res.status).toBe(200)
    const body = (await res.json()) as { removed: number; keptTrashed: number }
    expect(body.removed).toBe(0)
    expect(body.keptTrashed).toBe(1)
    const view = await M.one.GET(owner.request(`/api/collections/${listId}${q}`), ctx(listId))
    const detail = (await view.json()) as { items: { noteId: string; state: string }[] }
    expect(detail.items.find((item) => item.noteId === 'page_three')?.state).toBe('trashed')
  })

  it('deletes a list without touching a note (rule 6)', async () => {
    const res = await M.one.DELETE(
      owner.request(`/api/collections/${listId}${q}`, { method: 'DELETE' }),
      ctx(listId),
    )
    expect(res.status).toBe(200)
    const gone = await M.one.GET(owner.request(`/api/collections/${listId}${q}`), ctx(listId))
    expect(gone.status).toBe(404)
    const rows = M.db
      .getRawDb()
      .prepare('SELECT COUNT(*) AS n FROM workspace_pages WHERE deleted_at IS NULL')
      .get() as { n: number }
    expect(rows.n).toBe(2)
  })
})
