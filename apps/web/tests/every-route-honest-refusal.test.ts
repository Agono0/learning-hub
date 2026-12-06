/**
 * Every route answers honestly when it cannot do what was asked.
 *
 * A signed-in owner calls every non-public route, on every method it exports, naming a thing that
 * does not exist (every path parameter is a row nobody created) with an empty body. The honest
 * answers are a refusal or an empty result: 400 for input it cannot read, 404 for a missing thing,
 * 200 for an empty read. A 500 means a fault was reported as an answer, and a 403 on a GET of a
 * missing row would say the row exists. Nothing here reads source text: every check is a request.
 *
 * What a green run proves: every non-public route, on every method it exports, answers a refusal or
 * an empty result rather than a 500 when given a non-existent id and an empty body, and every
 * handler module the sweep imports still resolves. It does not prove that any public route works,
 * that any route behaves for a real id or a valid body, or that a handler module it never imported
 * still resolves. The 31 public routes are the named gap, and they are the same kind of surface - a
 * live route over a stale import - as the one that bit us.
 *
 * Measured on main at 22ffd6c14, of 846 route files: 31 skipped as public (all 31 do have a
 * `@/server/handlers/...` import, so all 31 would be exercised if they were not skipped), 0 skipped
 * for an unresolvable handler import, 815 exercised, 0 route files exporting a method directly, and
 * 0 exporting HEAD or OPTIONS. Every route file imports exactly one module and it is always the
 * handler, so a dead import in the route file itself is caught by this sweep; a dead import in a
 * public route's handler is not.
 */
import { mkdtempSync, readdirSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { isPublicRoute } from '@learning-hub/core/permissions/guard'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-honest-')), 'api.db')

const here = dirname(fileURLToPath(import.meta.url))
const API = resolve(here, '../app/api')
const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] as const
type Handler = (req: Request, ctx?: unknown) => Promise<Response>

function routeFiles(dir = API, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name)
    if (statSync(p).isDirectory()) routeFiles(p, out)
    else if (name === 'route.ts') out.push(p)
  }
  return out
}

const ROUTES = routeFiles()
  .map((f) =>
    relative(resolve(here, '../app'), f)
      .split('\\')
      .join('/')
      .replace(/\/route\.ts$/, ''),
  )
  .sort()

/** Known faults, written down so the list can only shrink (empty: migration 530 fixed the last one). */
const KNOWN_FAULTS: Record<string, string> = {}

describe('every route answers honestly for a thing that does not exist', () => {
  let owner: Awaited<ReturnType<typeof import('./helpers/principal').makeTestOwner>>
  beforeAll(async () => {
    owner = await (await import('./helpers/principal')).makeTestOwner()
  })

  it('never reports a fault for a missing thing', async () => {
    const faults: string[] = []
    // What the sweep did not cover, counted so a green run says how much it skipped.
    const uncovered: string[] = []
    const noMethod: string[] = []
    let publicSkipped = 0
    let probedRoutes = 0
    for (const path of ROUTES) {
      if (isPublicRoute(path)) {
        publicSkipped += 1
        continue
      }
      const url =
        '/' +
        path.replace(/\[\.\.\.([A-Za-z]+)\]/g, 'nothing/here').replace(/\[([A-Za-z]+)\]/g, '999999')
      const source = (await import('node:fs')).readFileSync(
        join(API, '..', path, 'route.ts'),
        'utf8',
      )
      const target = /from '(@\/server\/handlers\/[^']+)'/.exec(source)?.[1]
      if (!target) {
        uncovered.push(path)
        continue
      }
      const mod = (await import(/* @vite-ignore */ target)) as Record<string, Handler | undefined>
      let probed = false
      for (const method of METHODS) {
        const fn = mod[method]
        if (typeof fn !== 'function') continue
        probed = true
        const req = owner.request(url, {
          method,
          ...(method === 'GET' || method === 'DELETE' ? {} : { json: {} }),
        })
        let status = 0
        try {
          status = (
            await fn(req, {
              params: Promise.resolve(
                Object.fromEntries(
                  [...path.matchAll(/\[(?:\.\.\.)?([A-Za-z]+)\]/g)].map((m) => [m[1], '999999']),
                ),
              ),
            })
          ).status
        } catch {
          status = 500
        }
        // 503 is an honest "this is switched off or upstream is away"; only 500 is a bare fault.
        if (status === 500) faults.push(`${method} ${path} -> ${status}`)
      }
      if (probed) probedRoutes += 1
      else noMethod.push(path)
    }
    const list = (names: string[]) => (names.length ? `:\n  ${names.join('\n  ')}` : '')
    console.log(
      `honest-refusal coverage: ${ROUTES.length} routes, ${probedRoutes} probed, ${publicSkipped} public (skipped on purpose), ` +
        `${uncovered.length} with no resolvable handler import${list(uncovered)}; ` +
        `${noMethod.length} whose handler exports no HTTP method${list(noMethod)}`,
    )
    expect(uncovered, 'routes the sweep cannot reach: no handler import it can resolve').toEqual([])
    // A floor, so a sweep that walked nothing cannot pass: with no routes every list above is empty.
    // Measured on main f3c48bfd3 (2026-12-06): 1054 routes, 1017 probed, 37 public. The floor sits
    // below the probed count by about 7% so deleting a few routes does not trip it and losing the
    // route tree does.
    expect(
      probedRoutes,
      `probed ${probedRoutes} of ${ROUTES.length} routes`,
    ).toBeGreaterThanOrEqual(950)
    // Known faults, written down so the list can only shrink. A route listed here that now
    // answers honestly must be removed from it (the next assertion says so).
    const known = Object.keys(KNOWN_FAULTS)
    expect(
      faults.filter((f) => !known.includes(f)),
      'new routes that answer 500 for a missing thing',
    ).toEqual([])
    expect(
      known.filter((k) => !faults.includes(k)),
      'fixed: delete these from KNOWN_FAULTS',
    ).toEqual([])
  }, 110_000)

  it('answers a query it cannot read with 400, not a fault', async () => {
    const date = await import('@/server/handlers/automations/date-sources/route')
    const res = await date.GET(owner.request('/api/automations/date-sources'))
    expect(res.status).toBe(400)
    const up = await import('@/server/handlers/automations/[id]/upcoming/route')
    const res2 = await up.GET(owner.request('/api/automations/x/upcoming'), {
      params: Promise.resolve({ id: 'x' }),
    })
    expect(res2.status).toBe(400)
  })

  it('treats the invite list viewerId as a claim: 401 anonymous, 403 for another member, 200 for oneself', async () => {
    const { GET } = await import('@/server/handlers/workspaces/invites/route')
    const db = await import('@learning-hub/db')
    const created = db.createWorkspace({
      name: 'Invites',
      slug: `inv-${Math.random().toString(36).slice(2, 7)}`,
      creatorId: owner.actorId,
      creatorEmail: 'o@invites.test',
      creatorLanguage: 'en',
    })
    const ws = created.workspaceId
    // One live invite, so "the ghost gets no rows" is about data that exists rather than an empty
    // list that would read the same whether the ghost was refused or simply had nothing to see.
    db.getDb()
      .insert(db.workspaceInvites)
      .values({
        id: 'inv-ghost-fixture',
        workspaceId: ws,
        email: 'pending@invites.test',
        role: 'editor',
        tokenHash: 'fixture-hash-not-a-token',
        invitedBy: 'fixture',
        expiresAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
      })
      .run()
    const url = (viewer: string) => `/api/workspaces/invites?workspaceId=${ws}&viewerId=${viewer}`
    const anon = await GET(
      new Request(`http://localhost${url('anyone')}`, { headers: { origin: 'http://localhost' } }),
    )
    expect(anon.status).toBe(401)
    // A member row that exists but is not the caller's cannot be assumed: 403.
    db.getDb()
      .insert(db.workspaceMembers)
      .values({
        id: 'm-not-mine',
        workspaceId: ws,
        email: 'u@invites.test',
        displayName: 'U',
        role: 'editor',
        state: 'active',
      })
      .run()
    const forged = await GET(owner.request(url('m-not-mine')))
    expect(forged.status).toBe(403)
    // A viewer that names no member is the claim check's refusal, not the service's: the same 403
    // the forged row above gets. #3244 refuses an id that resolves to no row rather than letting it
    // pass, because an id that names nobody has nothing it could match. The 400 this used to pin
    // was the service's own "no member X in workspace Y", which the claim check now answers first.
    // 400-versus-403 on a ghost would be an existence oracle - a 400 tells the caller that member
    // id does not exist, a 403 does not - so one answer for both cases is the honest one. The
    // doctrine at the top of this file (a 403 on a GET of a missing row would say the row exists)
    // is about the row the route is asked for; this 403 is about the claim the caller sent.
    const ghost = await GET(owner.request(url('nobody-here')))
    expect(ghost.status).toBe(403)
    const ghostBody = (await ghost.json()) as {
      code?: string
      pending?: unknown
      expired?: unknown
    }
    expect(ghostBody.code).toBe('actor_mismatch')
    // Teeth: the live invite above exists, and the ghost's answer carries none of it.
    expect(ghostBody.pending).toBeUndefined()
    expect(ghostBody.expired).toBeUndefined()
    const ownerRow = db.listMembers(ws).find((m) => m.role === 'owner')!
    const own = await GET(owner.request(url(ownerRow.id)))
    expect(own.status).toBe(200)
    // The row the ghost did not get: the owner's own view carries it.
    const ownBody = (await own.json()) as { pending: { id: string }[] }
    expect(ownBody.pending.map((r) => r.id)).toContain('inv-ghost-fixture')
  })
})
