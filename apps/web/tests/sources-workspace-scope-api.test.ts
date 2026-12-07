/**
 * A reading source is read and written only from the workspace the request acts in.
 *
 * The same rule on both sides: `sourcesWorkspace` (623's exam rule) resolves the workspace once per
 * request, and the db functions take it as a required argument, so there is no call that reads a
 * source without naming the workspace it read it in. A key pinned to one workspace cannot list,
 * open, patch or delete another's source, and what it creates lands in its own. A foreign row is
 * not found, never forbidden: its existence does not leak.
 *
 * The search and the "read but never tested" panel are here too, because both read `sources`, and a
 * search that can return another workspace's source is a cross-workspace read like any other.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-sources-ws-')), 'r.db')

let owner: TestOwner
let HOME: string
let OTHER: string
let homeKey: string
let otherKey: string
let homeSourceId: number
let otherSourceId: number
/** A page workspace no key in this file is pinned to, holding a file only its reader may search. */
let foreignPages: string
let dbm: typeof import('@learning-hub/db')
let READING: typeof import('../src/server/handlers/reading/route')
let SOURCE: typeof import('../src/server/handlers/reading/[id]/route')
let LIBRARY: typeof import('../src/server/handlers/search/library/route')
let UNTESTED: typeof import('../src/server/handlers/insights/untested/route')

const ctx = (id: number) => ({ params: Promise.resolve({ id: String(id) }) })

/** A request carrying one workspace's key. */
function keyRequest(key: string, path: string, init: RequestInit = {}): Request {
  return new Request(`http://localhost:3000${path}`, {
    ...init,
    headers: { ...owner.bearer(key), ...(init.headers as Record<string, string>) },
  })
}

/** The library search route, answering with its status and parsed body. */
const librarySearch = (request: Request) =>
  LIBRARY.GET(request).then(async (res) => ({
    status: res.status,
    body: (await res.json()) as any,
  }))

const json = (body: unknown): RequestInit => ({
  method: 'PATCH',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

beforeAll(async () => {
  dbm = await import('@learning-hub/db')
  owner = await makeTestOwner()

  const tenant = (name: string) =>
    dbm.createWorkspace({
      name,
      creatorId: owner.actorId,
      creatorEmail: 'owner@example.test',
      creatorLanguage: 'en',
    }).workspaceId
  HOME = tenant('Home')
  OTHER = tenant('Other')

  const key = (workspaceId: string, label: string) =>
    dbm.apiKeysRepo.createApiKey({
      workspaceId,
      principalId: owner.actorId,
      label,
      scopes: ['page:write'],
    }).value
  homeKey = key(HOME, 'home')
  otherKey = key(OTHER, 'other')

  homeSourceId = dbm.createSource({
    title: 'Alpha notes',
    content: 'the quick brown fox',
    workspaceId: HOME,
  }).id
  // A different body: the other workspace's own source must not be what the foreign search finds.
  otherSourceId = dbm.createSource({
    title: 'Beta notes',
    content: 'gamma delta epsilon',
    workspaceId: OTHER,
  }).id
  dbm.createManualHighlight(
    { sourceId: homeSourceId, text: 'brown fox highlight' },
    { workspaceId: HOME },
  )

  READING = await import('../src/server/handlers/reading/route')
  SOURCE = await import('../src/server/handlers/reading/[id]/route')
  // A page workspace with an attachment in its index: the library search reads that index, so a
  // foreign id named there is a cross-workspace read unless the seat is checked.
  foreignPages = dbm.createPageWorkspace('Foreign pages').id
  const { embedMarkdown } = await import('@learning-hub/core/vault/embeds')
  const file = dbm.storeWorkspaceFile(foreignPages, {
    name: 'handout.txt',
    bytes: new TextEncoder().encode('The mitochondrion is the powerhouse of the cell.'),
  })
  const page = dbm.createStoredPage({
    workspaceId: foreignPages,
    title: 'Foreign reading',
    markdown: `Reading notes.\n\n${embedMarkdown(file.id, 'handout')}`,
  })
  dbm.reindexPage({ pageId: page.id, workspaceId: foreignPages, nowMs: 1 })

  // Handwriting on a note, opted in and recognized: the install's ink, with no workspace of its own.
  dbm.inkRepo.savePage({
    ownerType: 'note',
    ownerId: 'note-with-ink',
    pageNo: 0,
    width: 10,
    height: 10,
    authorId: owner.actorId,
  })
  dbm.inkSearchRepo.setInkSearchOptIn({
    ownerType: 'note',
    ownerId: 'note-with-ink',
    enabled: true,
  })
  dbm.inkSearchRepo.saveRecognizedPage({
    ownerType: 'note',
    ownerId: 'note-with-ink',
    pageNo: 0,
    text: 'the integral of sine',
    confidence: 0.95,
    modelVersion: 'm1',
  })

  LIBRARY = await import('../src/server/handlers/search/library/route')
  UNTESTED = await import('../src/server/handlers/insights/untested/route')
})

describe('a source read', () => {
  it('opens its own workspace source and not another workspace one', async () => {
    const mine = await SOURCE.GET(
      keyRequest(homeKey, `/api/reading/${homeSourceId}`),
      ctx(homeSourceId),
    )
    expect(mine.status).toBe(200)
    const foreign = await SOURCE.GET(
      keyRequest(otherKey, `/api/reading/${homeSourceId}`),
      ctx(homeSourceId),
    )
    expect(foreign.status).toBe(404)
  })

  it('lists only the sources of the workspace it acts in', async () => {
    const home = (await (await READING.GET(keyRequest(homeKey, '/api/reading'))).json()) as {
      sources: { id: number }[]
    }
    expect(home.sources.map((s) => s.id)).toEqual([homeSourceId])

    const other = (await (await READING.GET(keyRequest(otherKey, '/api/reading'))).json()) as {
      sources: { id: number }[]
    }
    expect(other.sources.map((s) => s.id)).toEqual([otherSourceId])
  })

  it('gives the unpinned install owner the install own sources and no tenant rows', async () => {
    const own = (await (await READING.GET(owner.request('/api/reading'))).json()) as {
      sources: { id: number }[]
    }
    expect(own.sources).toEqual([])
  })
})

describe('a source written', () => {
  it('patches only its own workspace source', async () => {
    const refused = await SOURCE.PATCH(
      keyRequest(otherKey, `/api/reading/${homeSourceId}`, json({ position: 90 })),
      ctx(homeSourceId),
    )
    expect(refused.status).toBe(404)
    expect(dbm.getSource(homeSourceId, { workspaceId: HOME })?.position).toBe(0)

    const saved = await SOURCE.PATCH(
      keyRequest(homeKey, `/api/reading/${homeSourceId}`, json({ position: 42 })),
      ctx(homeSourceId),
    )
    expect(saved.status).toBe(200)
    expect(dbm.getSource(homeSourceId, { workspaceId: HOME })?.position).toBe(42)
  })

  it('creates a source in the workspace the key is pinned to', async () => {
    const res = await READING.POST(
      keyRequest(otherKey, '/api/reading', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ title: 'Pasted by the other key', content: 'body text' }),
      }),
    )
    expect(res.status).toBe(200)
    const created = (await res.json()) as { source: { id: number } }
    expect(dbm.getSource(created.source.id, { workspaceId: OTHER })?.title).toBe(
      'Pasted by the other key',
    )
    expect(dbm.getSource(created.source.id, { workspaceId: HOME })).toBeNull()
  })

  it('deletes only its own workspace source', async () => {
    // The caller has to be one that genuinely cannot act in the row's workspace. The owner's own
    // session is not such a caller: HOME is created with the owner's id as its creator, so the
    // owner is a member of it and deleting a source there is their right, not a cross-workspace
    // write. A key pinned to OTHER has no seat in HOME, and the answer is the same 404 a missing
    // row gets, so the refusal cannot be used to learn that the row exists.
    const foreign = await SOURCE.DELETE(
      keyRequest(otherKey, `/api/reading/${homeSourceId}`, { method: 'DELETE' }),
      ctx(homeSourceId),
    )
    expect(foreign.status).toBe(404)
    expect(dbm.getSource(homeSourceId, { workspaceId: HOME })).not.toBeNull()

    const local = dbm.createSource({ title: 'Local note', content: 'the install own row' })
    const own = await SOURCE.DELETE(
      owner.request(`/api/reading/${local.id}`, { method: 'DELETE' }),
      ctx(local.id),
    )
    expect(own.status).toBe(200)
    expect(dbm.getSource(local.id, { workspaceId: 'local' })).toBeNull()
  })
})

describe('a search over sources', () => {
  const search = async (key: string) =>
    (await (await LIBRARY.GET(keyRequest(key, '/api/search/library?q=brown'))).json()) as {
      groups: { kind: string }[]
    }

  it('finds the source and its highlight in their own workspace', async () => {
    const mine = await search(homeKey)
    expect(mine.groups.map((g) => g.kind)).toContain('document')
    expect(mine.groups.map((g) => g.kind)).toContain('highlight')
  })

  it('finds nothing from another workspace', async () => {
    const foreign = await search(otherKey)
    expect(foreign.groups).toEqual([])
  })
})

describe('the read but never tested panel', () => {
  it('lists the source only in its own workspace', async () => {
    const mine = (await (
      await UNTESTED.GET(keyRequest(homeKey, '/api/insights/untested'))
    ).json()) as { items: { kind: string; id: number }[]; notesExcluded: boolean }
    expect(mine.items.filter((i) => i.kind === 'source').map((i) => i.id)).toContain(homeSourceId)
    // Notes have no workspace of their own, so no tenant key sees the notes half, and the
    // response says so instead of looking complete. The install owner path is in
    // insights-untested.test.ts.
    expect(mine.notesExcluded).toBe(true)
    expect(mine.items.filter((i) => i.kind === 'note')).toEqual([])

    const foreign = (await (
      await UNTESTED.GET(keyRequest(otherKey, '/api/insights/untested'))
    ).json()) as { items: { kind: string; id: number }[]; notesExcluded: boolean }
    expect(foreign.items.filter((i) => i.kind === 'source').map((i) => i.id)).not.toContain(
      homeSourceId,
    )
    // A tenant workspace gets no notes, and the response says so rather than looking complete.
    expect(foreign.notesExcluded).toBe(true)
    expect(foreign.items.filter((i) => i.kind === 'note')).toEqual([])
  })
})

describe('the library search over a page workspace', () => {
  it('refuses a page workspace a key is not pinned to, and returns nothing of it', async () => {
    const foreign = await librarySearch(
      keyRequest(
        homeKey,
        `/api/search/library?q=mitochondrion&kind=attachment&workspaceId=${foreignPages}`,
      ),
    )
    // 403 `wrong_workspace`, the answer every other route that takes a workspace id gives
    // (`requireWorkspaceMember`, auth.ts:222-233). A 404 here would hide that the id exists, and
    // that trade was made repo-wide rather than by this route.
    expect(foreign.status).toBe(403)
    expect(JSON.stringify(foreign.body)).toContain('wrong_workspace')
    // Nothing of the foreign workspace's index comes back with the refusal.
    expect(JSON.stringify(foreign.body)).not.toContain('mitochondrion')
  })

  it('still searches that workspace for a reader who has a seat in it', async () => {
    const own = await librarySearch(
      owner.request(
        `/api/search/library?q=mitochondrion&kind=attachment&workspaceId=${foreignPages}`,
      ),
    )
    expect(own.status).toBe(200)
    const attachments = own.body.groups.filter((g: any) => g.kind === 'attachment')
    expect(attachments).toHaveLength(1)
    expect(attachments[0].hits.length).toBeGreaterThan(0)
  })

  it('answers an id that names no page workspace the same way', async () => {
    const missing = await librarySearch(
      keyRequest(homeKey, '/api/search/library?q=mitochondrion&workspaceId=no-such-workspace'),
    )
    expect(missing.status).toBe(404)
  })
})

describe('handwriting in the library search', () => {
  it('is searched for the install owner and named as not searched for a key', async () => {
    const own = await librarySearch(owner.request('/api/search/library?q=integral&kind=ink'))
    expect(own.status).toBe(200)
    expect(own.body.groups.map((g: any) => g.kind)).toContain('ink')

    const keyed = await librarySearch(
      keyRequest(homeKey, '/api/search/library?q=integral&kind=ink'),
    )
    expect(keyed.status).toBe(200)
    // Not another tenant's handwriting, and not a silent empty answer either.
    expect(keyed.body.groups.map((g: any) => g.kind)).not.toContain('ink')
    expect(keyed.body.skippedKinds).toContain('ink')
    expect(JSON.stringify(keyed.body)).not.toContain('integral of sine')
  })
})
