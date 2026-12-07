/**
 * The nearby access seam (spec 26-local-sync): every nearby route goes through
 * `handlers/nearby/access.ts`, the local mode is explicit, and a caller that arrives with
 * credentials this build cannot verify is refused instead of being treated as the local owner.
 *
 * The seam used to take one parameter and build its own result, so every `{ capability }` a nearby
 * call site passed was dropped and no nearby route had a capability gate at all. A test that only
 * asserted the guard was called could not see that: the call was there, and its argument was gone.
 * The tests below therefore drive the routes with a real owner-minted key, so dropping the argument
 * again fails on the status a caller gets rather than on a line of source.
 *
 * The same seam then turned out to have the defect one layer up: the guard was called
 * `requireOwnerPrincipal` and performed no owner check at all, so the surface answered an
 * owner-minted key, with any scope, as the owner. A version of this file that drove the routes with
 * a key and expected it to pass was written for the first defect and hid the second. Every route is
 * now driven three ways - an owner session, a member session and a key - so a guard that stops
 * refusing any one of them fails here instead of shipping as a call that is present.
 */
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'
import type { TestOwner } from './helpers/principal'

const NEARBY_DIR = join(__dirname, '../src/server/handlers/nearby')

/** Every nearby route module (access.ts is the seam itself, not a route). */
function routeFiles(): string[] {
  return readdirSync(NEARBY_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => join(NEARBY_DIR, entry.name, 'route.ts'))
    .filter((path) => {
      try {
        readFileSync(path)
        return true
      } catch {
        return false
      }
    })
}

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-nearby-access-')), 't.db')

const ORIGIN = 'http://localhost:3000'

const code = async (res: Response) => ((await res.clone().json()) as { code?: string }).code

/** A request carrying a real minted key, the way an agent calls the API. */
const asKey = (
  headers: Record<string, string>,
  path: string,
  init: { method?: string; body?: unknown } = {},
) =>
  new Request(new URL(path, ORIGIN), {
    method: init.method ?? 'GET',
    headers: { ...headers, 'content-type': 'application/json' },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  })

type Handler = (req: Request) => Promise<Response>

/** One owner, one member and one key for the whole file: the three credentials, built once. */
let fixtures: { owner: TestOwner; member: TestOwner; key: { headers: Record<string, string> } } | null =
  null

async function three(): Promise<NonNullable<typeof fixtures>> {
  if (fixtures) return fixtures
  const { makeTestOwner } = await import('./helpers/principal')
  const { makeTestMember } = await import('./helpers/member-session')
  const { mintRestrictedKey } = await import('./helpers/restricted-principal')
  const owner = await makeTestOwner()
  // `page:write` carries the content capabilities, so a refusal below is the owner-session rule and
  // not a capability the key happens to lack.
  const key = mintRestrictedKey(owner, { scopes: ['page:write'], origin: ORIGIN })
  const member = await makeTestMember()
  fixtures = { owner, member, key }
  return fixtures
}

/** Every nearby route and the methods it exports, so a new route cannot skip the three cases. */
const NEARBY_ROUTES: ReadonlyArray<{ dir: string; methods: ReadonlyArray<string> }> = [
  { dir: 'conflicts', methods: ['GET', 'POST'] },
  { dir: 'discovery', methods: ['GET', 'POST'] },
  { dir: 'events', methods: ['GET', 'POST'] },
  { dir: 'history', methods: ['GET', 'POST'] },
  { dir: 'history/search', methods: ['GET'] },
  { dir: 'pairing', methods: ['GET', 'POST'] },
  { dir: 'peers', methods: ['GET', 'PATCH', 'DELETE'] },
  { dir: 'preview', methods: ['GET', 'POST'] },
  { dir: 'session', methods: ['GET', 'POST'] },
]

describe('nearby access seam', () => {
  it('has at least the pairing and peers routes', () => {
    const names = routeFiles().map((path) => path.split('/').at(-2))
    expect(names).toContain('pairing')
    expect(names).toContain('peers')
  })

  it('covers every nearby route in the three-credential table', () => {
    // Every directory under `nearby/` has to appear in the table, and every entry in the table has
    // to be a route module on disk: a new route, or a renamed one, fails here instead of skipping
    // the three cases.
    const dirs = readdirSync(NEARBY_DIR, { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name)
      .sort()
    const tops = [...new Set(NEARBY_ROUTES.map((route) => route.dir.split('/')[0]))].sort()
    expect(tops).toEqual(dirs)
    for (const route of NEARBY_ROUTES) {
      expect(() => readFileSync(join(NEARBY_DIR, route.dir, 'route.ts')), route.dir).not.toThrow()
    }
  })

  it.each(NEARBY_ROUTES)(
    '$dir: the owner session passes, a member session is refused, a key is refused',
    async ({ dir, methods }) => {
      const { owner, member, key } = await three()
      const mod = (await import(`@/server/handlers/nearby/${dir}/route`)) as Record<string, Handler>
      for (const method of methods) {
        const handler = mod[method]
        expect(handler, `${method} ${dir} is exported`).toBeTypeOf('function')
        const path = `/api/nearby/${dir}`
        const init =
          method === 'GET'
            ? {}
            : { method, body: '{}', headers: { 'content-type': 'application/json' } }

        const asOwner = await handler!(owner.request(path, init))
        // Past the guard is enough: a write with an empty body answers 400 at its schema, which is
        // after the check this test is about.
        expect([401, 403], `${method} ${path} as the owner`).not.toContain(asOwner.status)

        const asMember = await handler!(member.request(path, init))
        expect(asMember.status, `${method} ${path} as a member`).toBe(403)

        const asApiKey = await handler!(
          asKey(key.headers, path, method === 'GET' ? {} : { method, body: {} }),
        )
        expect(asApiKey.status, `${method} ${path} as a key`).toBe(403)
        expect(await code(asApiKey), `${method} ${path} as a key`).toBe('session_required')
      }
    },
  )

  it('refuses a page:read key on the family read as well as on the write', async () => {
    const { owner } = await three()
    const { mintRestrictedKey } = await import('./helpers/restricted-principal')
    // `page:read` carries `content.read` and nothing else, so this key could read peers on
    // capability. It is refused because it is a key, which is the check the name promised.
    const key = mintRestrictedKey(owner, { scopes: ['page:read'], origin: ORIGIN })
    const peers = (await import('@/server/handlers/nearby/peers/route')) as Record<string, Handler>

    const read = await peers.GET!(asKey(key.headers, '/api/nearby/peers'))
    expect(read.status, 'GET /api/nearby/peers with a page:read key').toBe(403)
    expect(await code(read)).toBe('session_required')

    const write = await peers.PATCH!(
      asKey(key.headers, '/api/nearby/peers', {
        method: 'PATCH',
        body: { pairId: 'pair_not_real', alias: 'kitchen' },
      }),
    )
    expect(write.status, 'PATCH /api/nearby/peers with a page:read key').toBe(403)
    // Before the guard did its job this answered `capability_missing`: the refusal depended on the
    // key's scope. It no longer does.
    expect(await code(write)).toBe('session_required')
  })

  it('refuses a key where the caller has to be a person: pairing, session start, account row', async () => {
    const { owner } = await three()
    const { mintRestrictedKey } = await import('./helpers/restricted-principal')
    // `page:write` carries the content capabilities, so each gate below passes on capability and the
    // session-only rule is what answers. A refusal on capability alone would not prove the rule.
    const key = mintRestrictedKey(owner, { scopes: ['page:write'], origin: ORIGIN })
    const pairing = await import('@/server/handlers/nearby/pairing/route')
    const session = await import('@/server/handlers/nearby/session/route')
    const me = await import('@/server/handlers/me/route')

    const started = await pairing.POST(
      asKey(key.headers, '/api/nearby/pairing', { method: 'POST', body: { action: 'start' } }),
    )
    expect(started.status, 'POST /api/nearby/pairing start').toBe(403)
    expect(await code(started)).toBe('session_required')

    const synced = await session.POST(
      asKey(key.headers, '/api/nearby/session', {
        method: 'POST',
        body: { action: 'start', pairId: 'pair_not_real' },
      }),
    )
    expect(synced.status, 'POST /api/nearby/session start').toBe(403)
    expect(await code(synced)).toBe('session_required')

    const edited = await me.PATCH(
      asKey(key.headers, '/api/me', {
        method: 'PATCH',
        body: { workspaceId: key.workspaceId, handle: 'ahmed' },
      }),
    )
    expect(edited.status, 'PATCH /api/me').toBe(403)
    // `me/route.ts` now refuses a key through `requireSessionOnly`, which answers the same 403 with
    // the specific code rather than the generic ungated one (#5718).
    expect(await code(edited)).toBe('session_required')
  })

  it('keeps sync history clear and prune session-only', async () => {
    const { owner } = await three()
    const { mintRestrictedKey } = await import('./helpers/restricted-principal')
    const key = mintRestrictedKey(owner, { scopes: ['page:write'], origin: ORIGIN })
    const history = await import('@/server/handlers/nearby/history/route')
    for (const action of ['clear', 'prune']) {
      const res = await history.POST(
        asKey(key.headers, '/api/nearby/history', { method: 'POST', body: { action } }),
      )
      expect(res.status, `POST /api/nearby/history ${action}`).toBe(403)
      expect(await code(res)).toBe('session_required')
    }
  })

  it('refuses a caller with no principal, whichever nearby route it asks', async () => {
    for (const name of ['pairing', 'peers', 'session', 'events']) {
      const mod = (await import(`@/server/handlers/nearby/${name}/route`)) as {
        GET: (req: Request) => Promise<Response>
      }
      const res = await mod.GET(new Request(`${ORIGIN}/api/nearby/${name}`))
      expect(res.status, `GET /api/nearby/${name} anonymous`).toBe(401)
    }
  })

  it('refuses a bearer key it does not know', async () => {
    const peers = await import('@/server/handlers/nearby/peers/route')
    const res = await peers.GET(
      new Request(`${ORIGIN}/api/nearby/peers`, {
        headers: { authorization: 'Bearer something' },
      }),
    )
    expect(res.status).toBe(401)
  })

  it('answers the owner with their own actor id', async () => {
    const { requireOwnerActorId, requireOwnerPrincipal } = await import(
      '@/server/handlers/nearby/access'
    )
    const { ownerHeaders } = await import('./helpers/principal')
    const req = () =>
      new Request(`${ORIGIN}/api/nearby/peers`, { headers: ownerHeaders() })
    const got = requireOwnerActorId(req())
    expect(got.length).toBeGreaterThan(0)
    expect(got).not.toBe('local')
    // The id the actor-id helper returns is the one the principal guard resolved: one check, read
    // two ways.
    expect(requireOwnerPrincipal(req()).actorId).toBe(got)
  })
})
