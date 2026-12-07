/**
 * The one place a key is held to its workspace: `holdKeyToItsWorkspace` in `lib/api.ts`, reached
 * through `readQuery` and `readJson`.
 *
 * Every admin read and write that takes its workspace from the query or the body relies on it, and
 * none of them states the refusal itself. Routes that tie the caller to the workspace by actor id
 * alone (`assertMemberClaim`, `memberIdForActor`) would let an owner's key reach another
 * workspace if this check went, so the refusal is pinned here, on the helper, with a real key.
 *
 * `admin-seat-check-routes.test.ts` drives two GET routes through the same helper. This file adds
 * what that one cannot see from a route: the body path (`readJson`), a key that names no workspace
 * (a schema default is not a workspace the caller named), and a session, which is not pinned.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { z } from 'zod'
import { ApiError, readJson, readQuery } from '@/lib/api'
import { requirePrincipal } from '@/lib/auth'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-key-pin-')), 'api.db')

const ORIGIN = 'http://localhost:3000'
const HELD = 'ws-pin-held'
const NAMED = 'ws-pin-named'

let owner: TestOwner
let key: RestrictedKey

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  db.initDb({ path: process.env.LEARNING_HUB_DB })
  owner = await makeTestOwner({ origin: ORIGIN })
  // Both workspaces exist, so the key resolves (no `principal_removed`) and what is left to refuse
  // it is the pin check itself.
  for (const [id, slug] of [
    [HELD, 'pin-held'],
    [NAMED, 'pin-named'],
  ]) {
    db.getDb()
      .insert(db.workspaces)
      .values({
        id,
        name: slug,
        slug,
        createdBy: owner.actorId,
        createdWith: {},
        createdAt: new Date().toISOString(),
      })
      .run()
  }
  key = mintRestrictedKey(owner, { workspaceId: HELD, label: 'pinned to the held workspace' })
})

const querySchema = z.object({ workspaceId: z.string().default('default') })
const bodySchema = z.object({ workspaceId: z.string().default('default') })

const keyedGet = (query: string) =>
  new Request(`${ORIGIN}/probe${query}`, { headers: key.headers })
const keyedPost = (body: unknown) =>
  new Request(`${ORIGIN}/probe`, {
    method: 'POST',
    headers: { ...key.headers, 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })

function refusal(run: () => unknown): ApiError | null {
  try {
    run()
  } catch (error) {
    if (error instanceof ApiError) return error
    throw error
  }
  return null
}

describe('a key is held to the workspace it is pinned to', () => {
  it('refuses a query that names another workspace', () => {
    const req = keyedGet(`?workspaceId=${NAMED}`)
    requirePrincipal(req)
    const err = refusal(() => readQuery(req, querySchema))
    expect(err?.status).toBe(403)
    expect(err?.code).toBe('wrong_workspace')
  })

  it('refuses a body that names another workspace', async () => {
    const req = keyedPost({ workspaceId: NAMED })
    requirePrincipal(req)
    await expect(readJson(req, bodySchema)).rejects.toMatchObject({
      status: 403,
      code: 'wrong_workspace',
    })
  })

  it('admits the workspace it is pinned to, in the query and in the body', async () => {
    const q = keyedGet(`?workspaceId=${HELD}`)
    requirePrincipal(q)
    expect(readQuery(q, querySchema).workspaceId).toBe(HELD)
    const b = keyedPost({ workspaceId: HELD })
    requirePrincipal(b)
    expect((await readJson(b, bodySchema)).workspaceId).toBe(HELD)
  })

  it('does not refuse a key that names no workspace: a schema default is not a named one', async () => {
    const q = keyedGet('')
    requirePrincipal(q)
    expect(readQuery(q, querySchema).workspaceId).toBe('default')
    const b = keyedPost({})
    requirePrincipal(b)
    expect((await readJson(b, bodySchema)).workspaceId).toBe('default')
  })

  it('does not pin a session: the owner may name any workspace', async () => {
    const q = owner.request(`/probe?workspaceId=${NAMED}`)
    requirePrincipal(q)
    expect(readQuery(q, querySchema).workspaceId).toBe(NAMED)
    const b = owner.request('/probe', { method: 'POST', json: { workspaceId: NAMED } })
    requirePrincipal(b)
    expect((await readJson(b, bodySchema)).workspaceId).toBe(NAMED)
  })
})
