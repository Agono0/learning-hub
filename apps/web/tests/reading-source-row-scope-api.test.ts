/**
 * The reading routes resolve which source a caller may act on, not only whether it may act (#2353's
 * class: a handler takes a caller-supplied id and reaches a repo with no ownership resolution).
 *
 * The reachable shape is the owner's own API key: it resolves as the owner, so `requirePrincipal`
 * passes it, and it carries a workspace pin that nothing compared to the row. A session is unpinned
 * and acts on the install's own `'local'` workspace, which is every source a single-workspace
 * install has.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-source-scope-')), 's.db')

let owner: TestOwner
let keyPinnedElsewhere: string
let sourceId = 0

let SOURCE: typeof import('../src/server/handlers/reading/[id]/route')
let READING: typeof import('../src/server/handlers/reading/route')
let TRASH: typeof import('../src/server/handlers/reading/trash/route')

const ctx = (id: number | string) => ({ params: Promise.resolve({ id: String(id) }) })
const asKey = (key: string, path: string, init: RequestInit = {}): Request =>
  new Request(`http://localhost:3000${path}`, {
    ...init,
    headers: { ...owner.bearer(key), ...(init.headers as Record<string, string>) },
  })
const patch = (body: unknown): RequestInit => ({
  method: 'PATCH',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  SOURCE = await import('../src/server/handlers/reading/[id]/route')
  READING = await import('../src/server/handlers/reading/route')
  TRASH = await import('../src/server/handlers/reading/trash/route')
  owner = await makeTestOwner()
  const elsewhere = db.createWorkspace({
    name: 'Elsewhere',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  // `page:read`/`page:write` are the scopes that translate to content.read and content.edit, so this
  // key can read and edit content - and it is pinned to a workspace the source is not in.
  keyPinnedElsewhere = db.apiKeysRepo.createApiKey({
    workspaceId: elsewhere,
    principalId: owner.actorId,
    label: 'pinned elsewhere',
    scopes: ['page:read', 'page:write'],
  }).value
  sourceId = db.createSource({ title: 'A source in the install workspace', content: 'text' }).id
})

describe('the owner session still acts on its own sources', () => {
  it('reads, edits and lists them', async () => {
    const got = await SOURCE.GET(owner.request(`/api/reading/${sourceId}`), ctx(sourceId))
    expect(got.status).toBe(200)
    const edited = await SOURCE.PATCH(
      owner.request(`/api/reading/${sourceId}`, patch({ priority: 60 })),
      ctx(sourceId),
    )
    expect(edited.status).toBe(200)
    const listed = await READING.GET(owner.request('/api/reading'))
    expect(listed.status).toBe(200)
  })
})

describe('a key pinned to another workspace', () => {
  it('cannot read a source by id, and the answer is the same 404 a missing row gets', async () => {
    const res = await SOURCE.GET(
      asKey(keyPinnedElsewhere, `/api/reading/${sourceId}`),
      ctx(sourceId),
    )
    expect(res.status).toBe(404)
    expect(((await res.json()) as { code?: string }).code).toBe('not_found')
  })

  it('cannot edit a source by id', async () => {
    const res = await SOURCE.PATCH(
      asKey(keyPinnedElsewhere, `/api/reading/${sourceId}`, patch({ priority: 90 })),
      ctx(sourceId),
    )
    expect(res.status).toBe(404)
    const db = await import('@learning-hub/db')
    expect(db.getSource(sourceId)?.priority).toBe(60)
  })

  it('cannot delete a source through the query string, which names no capability', async () => {
    const res = await READING.DELETE(asKey(keyPinnedElsewhere, `/api/reading?id=${sourceId}`))
    // The capability gate answers first here: this key cannot delete at all, so it never reaches
    // the row-scope check.
    expect([403, 404]).toContain(res.status)
    const db = await import('@learning-hub/db')
    expect(db.getSource(sourceId)).not.toBeNull()
  })

  it('cannot delete a source through the id path either', async () => {
    const res = await SOURCE.DELETE(
      asKey(keyPinnedElsewhere, `/api/reading/${sourceId}`),
      ctx(sourceId),
    )
    expect([403, 404]).toContain(res.status)
    const db = await import('@learning-hub/db')
    expect(db.getSource(sourceId)).not.toBeNull()
  })
})

describe('the trash', () => {
  it('lists an entry for the owner and hides it from a key pinned elsewhere, and refuses its purge', async () => {
    const db = await import('@learning-hub/db')
    const doomed = db.createSource({ title: 'Doomed', content: 'gone soon' }).id
    await SOURCE.DELETE(owner.request(`/api/reading/${doomed}`, { method: 'DELETE' }), ctx(doomed))

    const mine = await TRASH.GET(owner.request('/api/reading/trash'))
    const mineBody = (await mine.json()) as { sources: { id: number; sourceId: number }[] }
    const entry = mineBody.sources.find((row) => row.sourceId === doomed)
    expect(entry).toBeTruthy()

    const theirs = await TRASH.GET(asKey(keyPinnedElsewhere, '/api/reading/trash'))
    const theirsBody = (await theirs.json()) as { sources: { sourceId: number }[] }
    expect(theirsBody.sources.some((row) => row.sourceId === doomed)).toBe(false)

    const purge = await TRASH.DELETE(
      asKey(keyPinnedElsewhere, `/api/reading/trash?id=${entry!.id}`),
    )
    expect(purge.status).toBe(404)
    const stillMine = (await (await TRASH.GET(owner.request('/api/reading/trash'))).json()) as {
      sources: { id: number }[]
    }
    expect(stillMine.sources.some((row) => row.id === entry!.id)).toBe(true)
  })
})
