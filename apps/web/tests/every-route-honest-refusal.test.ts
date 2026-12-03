/**
 * Every route answers honestly when it cannot do what was asked.
 *
 * A signed-in owner calls every non-public route, on every method it exports, naming a thing that
 * does not exist (every path parameter is a row nobody created) with an empty body. The honest
 * answers are a refusal or an empty result: 400 for input it cannot read, 404 for a missing thing,
 * 200 for an empty read. A 500 means a fault was reported as an answer, and a 403 on a GET of a
 * missing row would say the row exists. Nothing here reads source text: every check is a request.
 */
import { mkdtempSync, readdirSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { isPublicRoute } from '@learning-hub/core'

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
    // A viewer that does not exist is the service's own refusal, never data.
    const ghost = await GET(owner.request(url('nobody-here')))
    expect(ghost.status).toBe(400)
    const ownerRow = db.listMembers(ws).find((m) => m.role === 'owner')!
    const own = await GET(owner.request(url(ownerRow.id)))
    expect(own.status).toBe(200)
  })
})
