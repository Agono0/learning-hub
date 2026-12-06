/**
 * Routes that decide by the caller's member seat must also hold an API key to its scopes.
 *
 * `access/links` and `admin/audit/retention` asked `loadMemberCapabilities` for the caller's seat. A
 * key's actor is its owner, so a `page:read` key made by an admin passed as the admin: it could create
 * and revoke access links and run an audit retention sweep. `requireKeyHolds` makes the key's own
 * scopes the bound. These were scratch probes first; they are tests now.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { eq } from 'drizzle-orm'
import { beforeAll, describe, expect, it } from 'vitest'
import {
  apiKeysRepo,
  createPageWorkspace,
  createStoredPage,
  createWorkspace,
  getDb,
  workspaceMembers,
} from '@learning-hub/db'
import { requireKeyHolds } from '@/lib/auth'
import type { Principal } from '@learning-hub/core/auth/index'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-key-seat-')), 'db.sqlite')

let PAGE = ''

let owner: TestOwner
let ws: string
let readKey: string
let writeKey: string
let LINKS: typeof import('@/server/handlers/access/links/route')
let RETENTION: typeof import('@/server/handlers/admin/audit/retention/route')

const asKey = (key: string, path: string, init: RequestInit = {}) =>
  new Request(`http://localhost:3000${path}`, {
    ...init,
    headers: { ...owner.bearer(key), ...(init.headers as Record<string, string>) },
  })
const post = (body: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})
const seat = (role: string) =>
  getDb()
    .update(workspaceMembers)
    .set({ actorId: owner.actorId, role })
    .where(eq(workspaceMembers.workspaceId, ws))
    .run()

beforeAll(async () => {
  owner = await makeTestOwner()
  LINKS = await import('@/server/handlers/access/links/route')
  RETENTION = await import('@/server/handlers/admin/audit/retention/route')
  ws = createWorkspace({
    name: 'Key seat',
    slug: `key-seat-${Math.random().toString(36).slice(2, 6)}`,
    creatorId: 'u-key-seat',
    creatorEmail: 'o@key-seat.test',
    creatorLanguage: 'en',
  }).workspaceId as string
  const mint = (label: string, scopes: string[]) =>
    apiKeysRepo.createApiKey({ workspaceId: ws, principalId: owner.actorId, label, scopes }).value
  readKey = mint('reader', ['page:read'])
  writeKey = mint('writer', ['page:write'])
  const pageWorkspace = createPageWorkspace('Key seat pages')
  PAGE = createStoredPage({ workspaceId: pageWorkspace.id, title: 'Shared page', markdown: 'x' }).id
  seat('admin')
})

const refused = async (res: Response) => {
  expect(res.status).toBe(403)
  expect(((await res.json()) as { code?: string }).code).toBe('capability_missing')
}

const PAGE_ROUTE = (key: string, method: 'POST' | 'DELETE' | 'GET', linkId = 'ln_x') =>
  method === 'POST'
    ? asKey(key, '/api/access/links', post({ workspaceId: ws, pageId: PAGE }))
    : method === 'GET'
      ? asKey(key, `/api/access/links?workspaceId=${ws}&pageId=${PAGE}`)
      : asKey(key, `/api/access/links?workspaceId=${ws}&linkId=${linkId}`, { method: 'DELETE' })

describe('share links are bound by the key scopes, not only by the owner seat', () => {
  it('a read-only key may list but never make or revoke a link, even when its owner is an admin', async () => {
    await refused(await LINKS.POST(PAGE_ROUTE(readKey, 'POST')))
    await refused(await LINKS.DELETE(PAGE_ROUTE(readKey, 'DELETE')))
    expect((await LINKS.GET(PAGE_ROUTE(readKey, 'GET'))).status).toBe(200)
  })

  it('a key that may edit pages still makes and revokes links (the control: the check is the scope)', async () => {
    const made = await LINKS.POST(PAGE_ROUTE(writeKey, 'POST'))
    expect(made.status).toBe(200)
    const id = ((await made.json()) as { link: { id: string } }).link.id
    const gone = await LINKS.DELETE(PAGE_ROUTE(writeKey, 'DELETE', id))
    expect(((await gone.json()) as { revoked: boolean }).revoked).toBe(true)
  })

  it('a key owned by a plain member is refused whatever its scopes', async () => {
    seat('member')
    try {
      const res = await LINKS.POST(PAGE_ROUTE(writeKey, 'POST'))
      expect(res.status).toBe(403)
      const gone = await LINKS.DELETE(PAGE_ROUTE(writeKey, 'DELETE'))
      expect(gone.status).toBe(403)
    } finally {
      seat('admin')
    }
  })

  it('a page that does not exist is a 404, and a seat without the capability learns nothing about pages', async () => {
    const missing = asKey(
      writeKey,
      '/api/access/links',
      post({ workspaceId: ws, pageId: '01M94793J59GAB7NC1AQMATDFQ' }),
    )
    expect((await LINKS.POST(missing)).status).toBe(404)
    seat('member')
    try {
      const again = asKey(
        writeKey,
        '/api/access/links',
        post({ workspaceId: ws, pageId: '01M94793J59GAB7NC1AQMATDFQ' }),
      )
      expect((await LINKS.POST(again)).status).toBe(403)
    } finally {
      seat('admin')
    }
  })

  it('an owner session keeps working: the seat is its reach', async () => {
    const res = await LINKS.POST(
      owner.request('/api/access/links', {
        method: 'POST',
        json: { workspaceId: ws, pageId: PAGE },
      }),
    )
    expect(res.status).toBe(200)
  })
})

describe('audit retention is session-only for keys', () => {
  for (const [name, getKey] of [
    ['page:read', () => readKey],
    ['page:write', () => writeKey],
  ] as const) {
    it(`${name} key: GET and POST are refused even when its owner is an admin`, async () => {
      await refused(
        await RETENTION.GET(asKey(getKey(), `/api/admin/audit/retention?workspaceId=${ws}`)),
      )
      await refused(
        await RETENTION.POST(
          asKey(getKey(), '/api/admin/audit/retention', post({ workspaceId: ws })),
        ),
      )
    })
  }

  it('an owner session keeps working (the control: the refusal is the key, not the route)', async () => {
    const res = await RETENTION.GET(owner.request(`/api/admin/audit/retention?workspaceId=${ws}`))
    expect(res.status).toBe(200)
  })
})

describe('requireKeyHolds', () => {
  const principal = (capabilities: string[], via: 'api_key' | 'session'): Principal =>
    ({ actorId: 'a', workspaceId: ws, capabilities, isOwner: true, via }) as Principal

  it('lets a key through that really holds the capability, and refuses one that does not', () => {
    expect(() =>
      requireKeyHolds(principal(['sharing.invite'], 'api_key'), 'sharing.invite'),
    ).not.toThrow()
    expect(() =>
      requireKeyHolds(principal(['content.read'], 'api_key'), 'sharing.invite'),
    ).toThrow()
  })

  it('does not touch a session', () => {
    expect(() => requireKeyHolds(principal([], 'session'), 'sharing.invite')).not.toThrow()
  })
})
