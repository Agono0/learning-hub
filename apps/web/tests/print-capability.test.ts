/**
 * The print surface asks whether the caller may take the object out of the app.
 *
 * Before this, `/print` checked nothing: it is a page that renders a client component, so there was
 * no route behind it for a credential check to attach to, and the file is assembled in the browser
 * from content the browser had already been given. Reading a page and taking a file of it are two
 * powers; this proves the second one is asked about, and that it is asked about the printed object's
 * own workspace rather than one named in the query.
 *
 * Three answers are asserted, because a route that refuses everyone passes two of them: the owner's
 * session is allowed, a key that cannot export is refused with the code the page reads, and an id
 * that names no row gets the same 404 an unreadable one does.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { decks, getDb } from '@learning-hub/db'
import { makeTestOwner, ownerHeaders, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-print-cap-')), 'test.db')

const ORIGIN = 'http://localhost'

let capability: typeof import('@/server/handlers/print/capability/route')
let pages: typeof import('@/server/handlers/pages/route')
let workspaces: typeof import('@/server/handlers/workspaces/route')
let owner: TestOwner
let key: RestrictedKey
let workspaceId = ''
let pageId = ''

const asOwner = (path: string, method = 'GET', body?: unknown) =>
  new Request(new URL(path, ORIGIN), {
    method,
    headers: {
      ...ownerHeaders(),
      ...(body === undefined ? {} : { 'content-type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

const asKey = (path: string) =>
  new Request(new URL(path, ORIGIN), { method: 'GET', headers: { ...key.headers } })

beforeAll(async () => {
  capability = await import('@/server/handlers/print/capability/route')
  pages = await import('@/server/handlers/pages/route')
  workspaces = await import('@/server/handlers/workspaces/route')
  owner = await makeTestOwner({ origin: ORIGIN })
  const { workspace } = await (
    await workspaces.POST(asOwner('/api/workspaces', 'POST', { action: 'create', name: 'Print' }))
  ).json()
  workspaceId = workspace.id
  const { page } = await (
    await pages.POST(
      asOwner(`/api/pages?workspaceId=${workspaceId}`, 'POST', {
        title: 'Sheet',
        markdown: '# Sheet\n\nbody',
      }),
    )
  ).json()
  pageId = page.id
  // A key that may read the page and nothing more: no scope translates to `content.export`, so this
  // is the caller the refusal exists for.
  key = mintRestrictedKey(owner, { scopes: ['page:read'], workspaceId, label: 'print capability' })
})

describe('the print surface asks for content.export', () => {
  it('allows the owner, and names the capability it asked about', async () => {
    const res = await capability.GET(asOwner(`/api/print/capability?pageId=${pageId}`))
    expect(res.status).toBe(200)
    const body = (await res.json()) as { allowed: boolean; capability: string }
    expect(body.allowed).toBe(true)
    expect(body.capability).toBe('content.export')
  })

  it('refuses a key that cannot export, with the code the page reads as off', async () => {
    const res = await capability.GET(asKey(`/api/print/capability?pageId=${pageId}`))
    expect(res.status).toBe(403)
    const body = (await res.json()) as { code?: string }
    expect(body.code).toBe('capability_missing')
  })

  it('answers 404 for an id that names no row, so an id cannot be probed', async () => {
    const res = await capability.GET(asOwner('/api/print/capability?pageId=no-such-page'))
    expect(res.status).toBe(404)
  })

  it('answers a page in another workspace exactly as it answers a missing page', async () => {
    // The key is pinned to the first workspace. A page in a second one is a row it may not reach:
    // if that answer differs from the missing one by a status, a code or a field, then walking the
    // ids tells a caller which ones exist somewhere they cannot enter.
    const { workspace: elsewhere } = await (
      await workspaces.POST(
        asOwner('/api/workspaces', 'POST', { action: 'create', name: 'Elsewhere' }),
      )
    ).json()
    const { page: unreachable } = await (
      await pages.POST(
        asOwner(`/api/pages?workspaceId=${elsewhere.id}`, 'POST', {
          title: 'Unreachable',
          markdown: '# Unreachable',
        }),
      )
    ).json()
    const unreachableRes = await capability.GET(
      asKey(`/api/print/capability?pageId=${unreachable.id}`),
    )
    const missingRes = await capability.GET(asKey('/api/print/capability?pageId=no-such-page'))
    expect(unreachableRes.status).toBe(404)
    expect(missingRes.status).toBe(404)
    expect(await unreachableRes.json()).toEqual(await missingRes.json())
  })

  it('answers for a deck in the workspace that owns it, the same two ways', async () => {
    // The print surface prints a deck as well as a page, and a deck id is an integer, so the same
    // question has to be asked of it. The deck is in the first workspace, which is the one the key
    // is pinned to: it may read there and may not export, so the answer is the refusal.
    const deckId = getDb()
      .insert(decks)
      .values({ name: 'Sheet deck', workspaceId })
      .returning()
      .all()[0]!.id
    const allowed = await capability.GET(asOwner(`/api/print/capability?deckId=${deckId}`))
    expect(allowed.status).toBe(200)
    expect(((await allowed.json()) as { allowed: boolean }).allowed).toBe(true)
    const refused = await capability.GET(asKey(`/api/print/capability?deckId=${deckId}`))
    expect(refused.status).toBe(403)
    expect(((await refused.json()) as { code?: string }).code).toBe('capability_missing')
  })

  it('refuses a request that names neither a page nor a deck', async () => {
    const res = await capability.GET(asOwner('/api/print/capability'))
    expect(res.status).toBe(400)
  })
})
