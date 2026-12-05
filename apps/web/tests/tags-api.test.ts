/**
 * Tags API handler integration tests (spec 04.02 PGS-050, migration 196):
 * create-and-reopen by normalized name, contrast refusal with the measured
 * ratio, tree and counts, transactional rename and merge through PATCH,
 * parent-delete confirmation through DELETE, and the paginated tag view.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { ownerHeaders } from './helpers/principal'
const authed = (url: string, init?: RequestInit) =>
  new Request(url, { ...init, headers: { ...ownerHeaders(), ...(init?.headers ?? {}) } })

const tempDbFile = join(mkdtempSync(join(tmpdir(), 'lh-tags-api-')), 'tags.db')
process.env.LEARNING_HUB_DB = tempDbFile

type Modules = {
  tags: typeof import('../src/server/handlers/tags/route')
  tagId: typeof import('../src/server/handlers/tags/[id]/route')
  db: typeof import('@learning-hub/db')
}

let M: Modules

const ctx = (id: string) => ({ params: Promise.resolve({ id }) })

beforeAll(async () => {
  const dbMod = await import('@learning-hub/db')
  const tagsMod = await import('../src/server/handlers/tags/route')
  const tagIdMod = await import('../src/server/handlers/tags/[id]/route')
  M = { tags: tagsMod, tagId: tagIdMod, db: dbMod }
  // ensureSchema derives the natural-key indexes from the drizzle schema as
  // FULL unique indexes (it drops WHERE clauses); migration 196 replaces them
  // with the partial ones the tombstone design needs. The migration is
  // unregistered until the integrator lands it, so apply the same replacement
  // here exactly as the migration does.
  const raw = M.db.getRawDb()
  raw.exec('DROP INDEX IF EXISTS "tags_name_normalized_uq";')
  raw.exec(
    'CREATE UNIQUE INDEX IF NOT EXISTS "tags_name_normalized_uq" ON "tags" ("name_normalized") WHERE "deleted_at" IS NULL;',
  )
  raw.exec('DROP INDEX IF EXISTS "tag_links_natural_uq";')
  raw.exec(
    'CREATE UNIQUE INDEX IF NOT EXISTS "tag_links_natural_uq" ON "tag_links" ("tag_id", "target_kind", "target_id") WHERE "deleted_at" IS NULL;',
  )
})

const post = (body: unknown) =>
  M.tags.POST(authed('http://local/api/tags', { method: 'POST', body: JSON.stringify(body) }))
const patch = (id: string, body: unknown) =>
  M.tagId.PATCH(
    authed(`http://local/api/tags/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
    ctx(id),
  )

describe('tags API', () => {
  it('creates, reopens by normalized name, and refuses bad colors with the measured ratio', async () => {
    const created = await (await post({ name: 'Biology', color: '#6366f1' })).json()
    expect(created).toMatchObject({ ok: true, existing: false })
    expect(created.tag.id).toMatch(/^tag_/)

    const reopened = await (await post({ name: 'BIOLOGY' })).json()
    expect(reopened).toMatchObject({ ok: true, existing: true })
    expect(reopened.tag.id).toBe(created.tag.id)

    const refused = await post({ name: 'pale', color: '#fefefe' })
    expect(refused.status).toBe(400)
    const body = await refused.json()
    expect(body.error.code).toBe('contrast')
    expect(body.error.ratio).toBeLessThan(body.error.minimum)

    const arabic = await (await post({ name: 'علم الأحياء' })).json()
    expect(arabic.tag.name).toBe('علم الأحياء')
  })

  it('lists with counts and nests children in the tree', async () => {
    const parent = await (await post({ name: 'science' })).json()
    const child = await (await post({ name: 'cells', parentId: parent.tag.id })).json()
    expect(child.ok).toBe(true)

    const missingParent = await post({ name: 'orphan', parentId: 'tag_nope' })
    expect(missingParent.status).toBe(400)
    expect((await missingParent.json()).error.code).toBe('parent_missing')

    const tree = await (await M.tags.GET(authed('http://local/api/tags?tree=1'))).json()
    const science = tree.tree.find((node: { name: string }) => node.name === 'science')
    expect(science.children.map((c: { name: string }) => c.name)).toEqual(['cells'])

    const list = await (await M.tags.GET(authed('http://local/api/tags?counts=1'))).json()
    expect(list.tags.find((t: { name: string }) => t.name === 'science').count).toBe(0)
  })

  it('renames and merges through PATCH, tombstone-plus-relink, and emits events', async () => {
    const a = await (await post({ name: 'api-merge-a' })).json()
    const b = await (await post({ name: 'api-merge-b' })).json()

    const renamed = await (await patch(a.tag.id, { rename_to: 'api-renamed' })).json()
    expect(renamed).toMatchObject({ ok: true })
    expect(renamed.tag.name).toBe('api-renamed')
    expect(renamed.tag.id).not.toBe(a.tag.id)

    const merged = await (await patch(renamed.tag.id, { merge_into: b.tag.id })).json()
    expect(merged).toMatchObject({ ok: true })
    expect(merged.tag.name).toBe('api-merge-b')

    const gone = await M.tagId.GET(authed('http://local/api/tags/x'), ctx(a.tag.id))
    expect(gone.status).toBe(404)

    const events = M.db.db
      .select()
      .from(M.db.hubEvents)
      .all()
      .map((row) => row.type)
    expect(events).toContain('tag.renamed')
    expect(events).toContain('tag.merged')
  })

  it('asks before deleting a parent, then rehomes children with force', async () => {
    const parent = await (await post({ name: 'api-parent' })).json()
    const child = await (await post({ name: 'api-child', parentId: parent.tag.id })).json()

    const refused = await M.tagId.DELETE(
      authed(`http://local/api/tags/${parent.tag.id}`, { method: 'DELETE' }),
      ctx(parent.tag.id),
    )
    expect(refused.status).toBe(409)
    const body = await refused.json()
    expect(body.error.code).toBe('has_children')
    expect(body.error.children.map((c: { name: string }) => c.name)).toEqual(['api-child'])

    const deleted = await (
      await M.tagId.DELETE(
        authed(`http://local/api/tags/${parent.tag.id}?force=1`, { method: 'DELETE' }),
        ctx(parent.tag.id),
      )
    ).json()
    expect(deleted.ok).toBe(true)
    const after = await (
      await M.tagId.GET(authed('http://local/api/tags/x'), ctx(child.tag.id))
    ).json()
    expect(after.tag.parentId).toBeNull()
  })

  it('serves the paginated view with a COUNT total', async () => {
    const created = await (await post({ name: 'api-viewed' })).json()
    const raw = M.db.getRawDb()
    const insert = raw.prepare(
      'INSERT INTO tag_links (id, tag_id, target_kind, target_id, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?)',
    )
    for (let i = 0; i < 75; i += 1)
      insert.run(`tgl_api_${i}`, created.tag.id, 'quote', `api-${i}`, 'now', 'now')

    const page = await (
      await M.tagId.GET(
        authed(`http://local/api/tags/${created.tag.id}?limit=50&offset=50`),
        ctx(created.tag.id),
      )
    ).json()
    expect(page.view.total).toBe(75)
    expect(page.view.items).toHaveLength(25)
  })
})
