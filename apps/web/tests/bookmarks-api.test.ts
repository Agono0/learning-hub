/**
 * Bookmarks API (spec 04.02 PGS-051): the /api/bookmarks surface.
 *
 * Covers the happy paths (add page and URL, group create, drag reorder,
 * keep-or-delete group flow, remove) and the refusal contract: unknown kinds
 * (block, graph-view; tag is verified against the registry) are 400 and never stored, a
 * missing or trashed page and a non-URL target are 400, and a trashed page's
 * bookmark reads broken then revives on restore with no action.
 */
import { eq } from 'drizzle-orm'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { ownerHeaders } from './helpers/principal'

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-bookmarks-api-')), 'bookmarks.db')
process.env.LEARNING_HUB_DB = tempDbFile

const WS = '01ARZ3NDEKTSV4RRFFQ69G5FAV'
const q = `?workspaceId=${WS}`

type Modules = {
  bookmarks: typeof import('../src/server/handlers/bookmarks/route')
  bookmark: typeof import('../src/server/handlers/bookmarks/[id]/route')
  groups: typeof import('../src/server/handlers/bookmarks/groups/route')
  group: typeof import('../src/server/handlers/bookmarks/groups/[id]/route')
  db: typeof import('@learning-hub/db')
  migration197: typeof import('../../../packages/db/src/migrations/197-bookmarks')
}

let M: Modules

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  const [bookmarks, bookmark, groups, group] = await Promise.all([
    import('../src/server/handlers/bookmarks/route'),
    import('../src/server/handlers/bookmarks/[id]/route'),
    import('../src/server/handlers/bookmarks/groups/route'),
    import('../src/server/handlers/bookmarks/groups/[id]/route'),
  ])
  const migration197 = await import('../../../packages/db/src/migrations/197-bookmarks')
  M = { bookmarks, bookmark, groups, group, db, migration197 }

  // Migration 197 is registered; running it again here is idempotent and keeps
  // this suite independent of how the test database was initialised.
  const runner = await import('../../../packages/db/src/migrations/runner')
  migration197.bookmarksMigration.up(runner.createMigrationContext(M.db.getRawDb()))

  const now = Date.now()
  M.db.db.insert(M.db.pageWorkspaces).values({ id: WS, name: 'API Test', createdAt: now }).run()
  M.db.db
    .insert(M.db.workspacePages)
    .values({
      id: 'page_one',
      workspaceId: WS,
      kind: 'doc',
      title: 'Page One',
      properties: {},
      position: 'a0',
      createdAt: now,
      updatedAt: now,
    })
    .run()
})

describe('Bookmarks API', () => {
  it('POST rejects unknown kinds with 400 and stores nothing', async () => {
    for (const kind of ['block', 'graph-view']) {
      const res = await M.bookmarks.POST(
        new Request(`http://localhost/api/bookmarks${q}`, {
          headers: ownerHeaders(),
          method: 'POST',
          body: JSON.stringify({ kind, target: 'anything' }),
        }),
      )
      expect(res.status).toBe(400)
      const body = (await res.json()) as { error: { code: string } }
      expect(body.error.code).toBe('unknown_kind')
    }
    const rows = M.db.getRawDb().prepare('SELECT COUNT(*) AS n FROM bookmarks').get() as {
      n: number
    }
    expect(rows.n).toBe(0)
  })

  it('POST rejects a missing page and a non-http(s) URL with 400', async () => {
    const missing = await M.bookmarks.POST(
      new Request(`http://localhost/api/bookmarks${q}`, {
        headers: ownerHeaders(),
        method: 'POST',
        body: JSON.stringify({ kind: 'page', target: 'page_nope' }),
      }),
    )
    expect(missing.status).toBe(400)
    const scheme = await M.bookmarks.POST(
      new Request(`http://localhost/api/bookmarks${q}`, {
        headers: ownerHeaders(),
        method: 'POST',
        body: JSON.stringify({ kind: 'url', target: 'file:///etc/passwd' }),
      }),
    )
    expect(scheme.status).toBe(400)
  })

  it('POST adds a page and a URL bookmark, and a repeat opens the existing row', async () => {
    const page = await M.bookmarks.POST(
      new Request(`http://localhost/api/bookmarks${q}`, {
        headers: ownerHeaders(),
        method: 'POST',
        body: JSON.stringify({ kind: 'page', target: 'page_one' }),
      }),
    )
    expect(page.status).toBe(201)
    const pageBody = (await page.json()) as { bookmark: { title: string; broken: boolean } }
    expect(pageBody.bookmark.title).toBe('Page One')
    expect(pageBody.bookmark.broken).toBe(false)

    const url = await M.bookmarks.POST(
      new Request(`http://localhost/api/bookmarks${q}`, {
        headers: ownerHeaders(),
        method: 'POST',
        body: JSON.stringify({
          kind: 'url',
          target: 'https://example.com/article',
          title: 'An article',
        }),
      }),
    )
    expect(url.status).toBe(201)

    const repeat = await M.bookmarks.POST(
      new Request(`http://localhost/api/bookmarks${q}`, {
        headers: ownerHeaders(),
        method: 'POST',
        body: JSON.stringify({ kind: 'page', target: 'page_one' }),
      }),
    )
    expect(repeat.status).toBe(200)
    expect(((await repeat.json()) as { existing: boolean }).existing).toBe(true)
  })

  it('GET lists the section and a trashed page reads broken until restored', async () => {
    const before = (await (
      await M.bookmarks.GET(
        new Request(`http://localhost/api/bookmarks${q}`, { headers: ownerHeaders() }),
      )
    ).json()) as { ungrouped: { target: string; broken: boolean }[] }
    expect(before.ungrouped.find((b) => b.target === 'page_one')?.broken).toBe(false)

    M.db.db
      .update(M.db.workspacePages)
      .set({ deletedAt: Date.now(), updatedAt: Date.now() })
      .where(eq(M.db.workspacePages.id, 'page_one'))
      .run()
    const trashed = (await (
      await M.bookmarks.GET(
        new Request(`http://localhost/api/bookmarks${q}`, { headers: ownerHeaders() }),
      )
    ).json()) as { ungrouped: { target: string; broken: boolean }[] }
    expect(trashed.ungrouped.find((b) => b.target === 'page_one')?.broken).toBe(true)

    M.db.db
      .update(M.db.workspacePages)
      .set({ deletedAt: null, updatedAt: Date.now() })
      .where(eq(M.db.workspacePages.id, 'page_one'))
      .run()
    const restored = (await (
      await M.bookmarks.GET(
        new Request(`http://localhost/api/bookmarks${q}`, { headers: ownerHeaders() }),
      )
    ).json()) as { ungrouped: { target: string; broken: boolean }[] }
    expect(restored.ungrouped.find((b) => b.target === 'page_one')?.broken).toBe(false)
  })

  it('group create, reorder into it, keep-or-delete, and duplicate name refusal', async () => {
    const groupRes = await M.groups.POST(
      new Request(`http://localhost/api/bookmarks/groups${q}`, {
        headers: ownerHeaders(),
        method: 'POST',
        body: JSON.stringify({ name: 'later' }),
      }),
    )
    expect(groupRes.status).toBe(201)
    const group = ((await groupRes.json()) as { group: { id: string } }).group

    const dup = await M.groups.POST(
      new Request(`http://localhost/api/bookmarks/groups${q}`, {
        headers: ownerHeaders(),
        method: 'POST',
        body: JSON.stringify({ name: 'later' }),
      }),
    )
    expect(dup.status).toBe(400)

    const list = (await (
      await M.bookmarks.GET(
        new Request(`http://localhost/api/bookmarks${q}`, { headers: ownerHeaders() }),
      )
    ).json()) as { ungrouped: { id: string; target: string }[] }
    const moving = list.ungrouped.find((b) => b.target === 'https://example.com/article')!

    const moved = await M.bookmark.PATCH(
      new Request(`http://localhost/api/bookmarks/${moving.id}${q}`, {
        headers: ownerHeaders(),
        method: 'PATCH',
        body: JSON.stringify({ groupId: group.id }),
      }),
      ctx(moving.id),
    )
    expect(moved.status).toBe(200)
    const movedBody = (await moved.json()) as { bookmark: { groupId: string } }
    expect(movedBody.bookmark.groupId).toBe(group.id)

    const removed = await M.group.DELETE(
      new Request(`http://localhost/api/bookmarks/groups/${group.id}${q}&keep=1`, {
        headers: ownerHeaders(),
        method: 'DELETE',
      }),
      ctx(group.id),
    )
    expect(removed.status).toBe(200)
    const after = (await (
      await M.bookmarks.GET(
        new Request(`http://localhost/api/bookmarks${q}`, { headers: ownerHeaders() }),
      )
    ).json()) as { groups: unknown[]; ungrouped: { target: string; groupId: string | null }[] }
    expect(after.groups).toHaveLength(0)
    expect(
      after.ungrouped.find((b) => b.target === 'https://example.com/article')?.groupId,
    ).toBeNull()
  })

  it('DELETE removes a bookmark and 404s on a repeat', async () => {
    const list = (await (
      await M.bookmarks.GET(
        new Request(`http://localhost/api/bookmarks${q}`, { headers: ownerHeaders() }),
      )
    ).json()) as { ungrouped: { id: string; target: string }[] }
    const target = list.ungrouped.find((b) => b.target === 'page_one')!
    const res = await M.bookmark.DELETE(
      new Request(`http://localhost/api/bookmarks/${target.id}${q}`, {
        headers: ownerHeaders(),
        method: 'DELETE',
      }),
      ctx(target.id),
    )
    expect(res.status).toBe(200)
    const again = await M.bookmark.DELETE(
      new Request(`http://localhost/api/bookmarks/${target.id}${q}`, {
        headers: ownerHeaders(),
        method: 'DELETE',
      }),
      ctx(target.id),
    )
    expect(again.status).toBe(404)
  })

  it('POST adds a tag bookmark by registry id, shows the live name, and refuses unknown ids', async () => {
    const made = M.db.tagsRepo.createTag({ name: 'Chemistry' })
    expect(made.ok).toBe(true)
    if (!made.ok) return
    const post = (target: string) =>
      M.bookmarks.POST(
        new Request(`http://localhost/api/bookmarks${q}`, {
          headers: ownerHeaders(),
          method: 'POST',
          body: JSON.stringify({ kind: 'tag', target }),
        }),
      )
    const ok = await post(made.tag.id)
    expect(ok.status).toBe(201)
    const body = (await ok.json()) as { bookmark: { title: string; broken: boolean } }
    expect(body.bookmark).toMatchObject({ title: 'Chemistry', broken: false })
    expect((await post('tag_missing')).status).toBe(400)
    const renamed = M.db.tagsRepo.renameTag(made.tag.id, 'Organic chemistry')
    expect(renamed.ok).toBe(true)
    const list = (await (
      await M.bookmarks.GET(
        new Request(`http://localhost/api/bookmarks${q}`, { headers: ownerHeaders() }),
      )
    ).json()) as { ungrouped: Array<{ kind: string; title: string }> }
    expect(list.ungrouped.find((b) => b.kind === 'tag')?.title).toBe('Organic chemistry')
  })
})
