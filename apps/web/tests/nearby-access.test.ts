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
 */
import { mkdtempSync, readdirSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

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

describe('nearby access seam', () => {
  it('has at least the pairing and peers routes', () => {
    const names = routeFiles().map((path) => path.split('/').at(-2))
    expect(names).toContain('pairing')
    expect(names).toContain('peers')
  })

  it('refuses a page:read key on a nearby write and allows it on the same family read', async () => {
    const { makeTestOwner } = await import('./helpers/principal')
    const { mintRestrictedKey } = await import('./helpers/restricted-principal')
    const owner = await makeTestOwner()
    // `page:read` carries `content.read` and nothing else, so the read below is a real grant and the
    // write is a real refusal. Before the seam forwarded its options both answered 200.
    const key = mintRestrictedKey(owner, { scopes: ['page:read'], origin: ORIGIN })
    const peers = await import('@/server/handlers/nearby/peers/route')

    const read = await peers.GET(asKey(key.headers, '/api/nearby/peers'))
    expect(read.status, 'GET /api/nearby/peers with a page:read key').toBe(200)

    const write = await peers.PATCH(
      asKey(key.headers, '/api/nearby/peers', {
        method: 'PATCH',
        body: { pairId: 'pair_not_real', alias: 'kitchen' },
      }),
    )
    expect(write.status, 'PATCH /api/nearby/peers with a page:read key').toBe(403)
    expect(await code(write)).toBe('capability_missing')
  })

  it('refuses a key where the caller has to be a person: pairing, session start, account row', async () => {
    const { makeTestOwner } = await import('./helpers/principal')
    const { mintRestrictedKey } = await import('./helpers/restricted-principal')
    const owner = await makeTestOwner()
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
    const { makeTestOwner } = await import('./helpers/principal')
    const { mintRestrictedKey } = await import('./helpers/restricted-principal')
    const owner = await makeTestOwner()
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
    const { requireOwnerActorId } = await import('@/server/handlers/nearby/access')
    const { ownerHeaders } = await import('./helpers/principal')
    const got = requireOwnerActorId(
      new Request(`${ORIGIN}/api/nearby/peers`, { headers: ownerHeaders() }),
    )
    expect(got.length).toBeGreaterThan(0)
    expect(got).not.toBe('local')
  })
})
