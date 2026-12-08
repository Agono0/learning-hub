/**
 * The tag registry answers to the install, so no API key reaches it (#5529).
 *
 * `tags` carries no workspace column (`packages/db/src/schema/54-...:225`): one registry serves the
 * whole install, shared by inline `#tag` text, page tag properties and database multi-selects. An
 * API key is pinned to a workspace, so there is no workspace whose seat can answer for a registry
 * row - `requirePrincipal` admitted the key on identity alone and its owner's seat did the rest, so
 * a `page:write` key renamed and merged tags and a `page:read` key listed them, as its owner.
 *
 * The routes now ask `requireSessionOnly`: the session keeps the capability it always asked for, and
 * a key answers 403 `session_required` whatever it was minted for. The biting cases are a
 * `page:write` key on rename and on merge and a `page:read` key on the list, each of which reached
 * the registry before this change; the owner's own session does the same work on the next line, so
 * the refusal is about the key and not about a route that refuses everyone.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-tags-install-')), 'test.db')

const ORIGIN = 'http://localhost:3000'

let LIST: typeof import('@/server/handlers/tags/route')
let ONE: typeof import('@/server/handlers/tags/[id]/route')
let owner: TestOwner
let readKey: RestrictedKey
let writeKey: RestrictedKey

const ctxFor = (id: string) => ({ params: Promise.resolve({ id }) })

/** A request carrying a key's headers, with an optional JSON body. */
const asKey = (key: RestrictedKey, path: string, init: RequestInit = {}) =>
  new Request(`${ORIGIN}${path}`, {
    ...init,
    headers: { ...key.headers, ...(init.headers as Record<string, string>) },
  })

const patch = (body: unknown): RequestInit => ({
  method: 'PATCH',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  LIST = await import('@/server/handlers/tags/route')
  ONE = await import('@/server/handlers/tags/[id]/route')
  readKey = mintRestrictedKey(owner, { scopes: ['page:read'], origin: ORIGIN })
  writeKey = mintRestrictedKey(owner, { scopes: ['page:write'], origin: ORIGIN })
})

/** Create a tag as the owner's session and return its id. */
async function makeTag(name: string): Promise<string> {
  const res = await LIST.POST(owner.request('/api/tags', { method: 'POST', json: { name } }))
  expect(res.status).toBe(201)
  return ((await res.json()) as { tag: { id: string } }).tag.id
}

describe('a key cannot list the registry', () => {
  it('refuses a page:read key on the list with session_required', async () => {
    const res = await LIST.GET(asKey(readKey, '/api/tags'))
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'session_required' })
  })

  it('the owner session lists it, so the refusal is about the key', async () => {
    await makeTag('listed-by-the-owner')
    const res = await LIST.GET(owner.request('/api/tags'))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { tags: { name: string }[] }
    expect(body.tags.map((tag) => tag.name)).toContain('listed-by-the-owner')
  })
})

describe('a key cannot rename or merge registry entries', () => {
  it('refuses a page:write key on rename with session_required', async () => {
    const id = await makeTag('rename-me')
    const res = await ONE.PATCH(
      asKey(writeKey, `/api/tags/${id}`, patch({ rename_to: 'renamed' })),
      ctxFor(id),
    )
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'session_required' })
  })

  it('refuses a page:write key on merge with session_required', async () => {
    const from = await makeTag('merge-from')
    const into = await makeTag('merge-into')
    const res = await ONE.PATCH(
      asKey(writeKey, `/api/tags/${from}`, patch({ merge_into: into })),
      ctxFor(from),
    )
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'session_required' })
  })

  it('the owner session renames the same tag, so the refusal is about the key', async () => {
    const id = await makeTag('renamed-by-the-owner')
    const res = await ONE.PATCH(
      owner.request(`/api/tags/${id}`, { method: 'PATCH', json: { rename_to: 'renamed-ok' } }),
      ctxFor(id),
    )
    expect(res.status).toBe(200)
    expect(((await res.json()) as { tag: { name: string } }).tag.name).toBe('renamed-ok')
  })
})
