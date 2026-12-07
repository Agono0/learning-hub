/**
 * A key that reaches the end of a request with nothing reading its scopes is refused there (#5718).
 *
 * The refusal used to sit inside `requirePrincipal`, which runs before a route knows what it needs,
 * so it saw "no capability named yet" on every request and refused every key on every page route.
 * This pins the guarantee to the place that can keep it: `withRoute` asks whether anything on the
 * way read the key's authority, and the three handlers below are the three cases - a route that
 * names nothing, a route that names a capability, and a route whose helper reads the key's scopes.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { withRoute } from '@/lib/api'
import { requireKeyHolds, requirePrincipal } from '@/lib/auth'
import { makeTestOwner, ownerHeaders, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-key-ungated-')), 'k.db')

let owner: TestOwner
let readKey: string

/** Names no capability: a key that comes back from this has read nothing of its own authority. */
const namesNothing = withRoute(async (req: Request) => {
  requirePrincipal(req)
  return Response.json({ ok: true })
})

/** Names the capability it needs, the way a page route does. */
const namesCapability = withRoute(async (req: Request) => {
  requirePrincipal(req, { capability: 'content.read' })
  return Response.json({ ok: true })
})

/** Names nothing at the top, and reads the key's scopes in a helper that only holds the principal. */
const checksScopes = withRoute(async (req: Request) => {
  const principal = requirePrincipal(req, { allowMember: true })
  requireKeyHolds(principal, 'content.read')
  return Response.json({ ok: true })
})

const asKey = (path: string, key: string) =>
  new Request(`http://localhost:3000${path}`, { headers: owner.bearer(key) })
const asOwner = (path: string) =>
  new Request(`http://localhost:3000${path}`, { headers: ownerHeaders() })

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  owner = await makeTestOwner()
  const { workspaceId } = db.createWorkspace({
    name: 'Ungated',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  })
  readKey = db.apiKeysRepo.createApiKey({
    workspaceId,
    principalId: owner.actorId,
    label: 'page reader',
    scopes: ['page:read'],
  }).value
})

describe('a route that names nothing', () => {
  it('refuses a key that read nothing of its own authority', async () => {
    const res = await namesNothing(asKey('/api/anything', readKey), undefined)
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('key_route_ungated')
  })

  it('leaves the owner session alone', async () => {
    const res = await namesNothing(asOwner('/api/anything'), undefined)
    expect(res.status).toBe(200)
  })
})

describe('a route that reads the key', () => {
  it('admits the key when the route names the capability', async () => {
    const res = await namesCapability(asKey('/api/anything', readKey), undefined)
    expect(res.status).toBe(200)
  })

  it('admits the key when a helper reads its scopes', async () => {
    const res = await checksScopes(asKey('/api/anything', readKey), undefined)
    expect(res.status).toBe(200)
  })

  it('refuses a key whose scopes do not carry the capability the helper asks for', async () => {
    const db = await import('@learning-hub/db')
    const narrow = db.apiKeysRepo.createApiKey({
      workspaceId: db.memberWorkspaces(owner.actorId)[0]!.workspaceId,
      principalId: owner.actorId,
      label: 'automations only',
      scopes: ['automation:read'],
    }).value
    const res = await checksScopes(asKey('/api/anything', narrow), undefined)
    expect(res.status).toBe(403)
    expect(((await res.json()) as { code?: string }).code).toBe('capability_missing')
  })
})
