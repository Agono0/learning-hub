/**
 * The focus surface reads the key's scopes (#5338).
 *
 * A key minted by the install owner resolves to a principal that *is* the owner (`isOwner`), so it
 * passes the owner gate in `requirePrincipal` and reaches the capability check, where its
 * capabilities are `intersectCapabilities(capabilitiesForScopes(key.scopes), ownerCaps)`
 * (`packages/core/src/auth/principal.ts:222`). The scopes are the only bound: before this change the
 * focus routes asked for the principal and nothing else, so a key holding only `page:read` read the
 * session list, replaced the blocklist and started a session as its owner.
 *
 * The surface splits in two. The reads ask `content.read` (`page:read` carries it); the writes ask
 * `study.state`, which no scope in `SCOPE_CAPABILITIES` grants on purpose
 * (`packages/core/src/publicapi/scopes.ts:75`) because a session is a learner's own state and a
 * standing credential must not move it while nobody is present. So:
 *
 * - a key holding no content capability is refused by every route, read or write;
 * - a key holding `content.read` passes the gate on the seven reads (and is still refused every
 *   write, because it cannot hold `study.state`);
 * - the owner's session reaches both, which is what shows the refusal is the key's scopes and not a
 *   broken route.
 */
import { mkdtempSync, readdirSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-focus-scopes-')), 'test.db')

const ORIGIN = 'http://localhost'

type Handler = (req: Request, ctx?: unknown) => Promise<Response>
type Route = Record<string, Handler>
type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'

type Row = {
  id: string
  load: () => Promise<Route>
  /** Methods the file exports. A dynamic route takes its id from the path parameters. */
  methods: Method[]
  params?: Record<string, string>
}

/** Every route file on the focus surface, with the handlers it exports. */
const ROUTES: Row[] = [
  { id: 'focus', load: () => import('@/server/handlers/focus/route'), methods: ['GET', 'POST'] },
  {
    id: 'focus/[id]',
    load: () => import('@/server/handlers/focus/[id]/route'),
    methods: ['PATCH'],
    params: { id: '1' },
  },
  {
    id: 'focus/allowlists',
    load: () => import('@/server/handlers/focus/allowlists/route'),
    methods: ['GET', 'POST'],
  },
  {
    id: 'focus/allowlists/[id]',
    load: () => import('@/server/handlers/focus/allowlists/[id]/route'),
    methods: ['PUT', 'DELETE'],
    params: { id: '1' },
  },
  {
    id: 'focus/blocklist',
    load: () => import('@/server/handlers/focus/blocklist/route'),
    methods: ['GET', 'POST', 'PUT'],
  },
  {
    id: 'focus/blocklist/[id]',
    load: () => import('@/server/handlers/focus/blocklist/[id]/route'),
    methods: ['PATCH', 'DELETE'],
    params: { id: '1' },
  },
  {
    id: 'focus/blocklist/check',
    load: () => import('@/server/handlers/focus/blocklist/check/route'),
    methods: ['POST'],
  },
  {
    id: 'focus/bridge',
    load: () => import('@/server/handlers/focus/bridge/route'),
    methods: ['GET', 'POST'],
  },
  { id: 'focus/goal', load: () => import('@/server/handlers/focus/goal/route'), methods: ['GET'] },
  {
    id: 'focus/max',
    load: () => import('@/server/handlers/focus/max/route'),
    methods: ['GET', 'POST'],
  },
  {
    id: 'focus/max/exit',
    load: () => import('@/server/handlers/focus/max/exit/route'),
    methods: ['POST'],
  },
  {
    id: 'focus/max/extend',
    load: () => import('@/server/handlers/focus/max/extend/route'),
    methods: ['POST'],
  },
  {
    id: 'focus/max/history',
    load: () => import('@/server/handlers/focus/max/history/route'),
    methods: ['GET'],
  },
]

/** The reads: `content.read`. The writes ask `study.state`, which no scope grants. */
const READS = ROUTES.filter((row) => row.methods.includes('GET'))

let owner: TestOwner
/** `page:read` carries `content.read`; it carries nothing for `study.state`. */
let reader: RestrictedKey
/** `automation:read` carries `automation.read` and no content capability at all. */
let outsider: RestrictedKey
let modules: Map<string, Route>

const call = (row: Row, method: Method, key: RestrictedKey | null, body?: unknown) => {
  const mod = modules.get(row.id)!
  const handler = mod[method] as Handler
  const init: RequestInit & { headers: Record<string, string> } = {
    method,
    headers: { 'content-type': 'application/json', ...(key ? key.headers : {}) },
  }
  if (method !== 'GET') init.body = JSON.stringify(body ?? {})
  const req = new Request(new URL(`/api/${row.id}`, ORIGIN), init)
  return row.params ? handler(req, { params: Promise.resolve(row.params) }) : handler(req)
}

async function refusal(res: Response): Promise<void> {
  expect(res.status).toBe(403)
  expect(await res.json()).toMatchObject({ code: 'capability_missing' })
}

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  reader = mintRestrictedKey(owner, { scopes: ['page:read'], origin: ORIGIN })
  outsider = mintRestrictedKey(owner, { scopes: ['automation:read'], origin: ORIGIN })
  modules = new Map(
    await Promise.all(ROUTES.map(async (row) => [row.id, await row.load()] as const)),
  )
})

describe('the table covers the surface', () => {
  it('names every route file under focus/', () => {
    const here = dirname(fileURLToPath(import.meta.url))
    const root = join(here, '..', 'src', 'server', 'handlers')
    const walk = (dir: string): string[] =>
      readdirSync(dir).flatMap((entry) => {
        const full = join(dir, entry)
        if (statSync(full).isDirectory()) return walk(full)
        if (entry !== 'route.ts') return []
        return [relative(root, dirname(full)).split(sep).join('/')]
      })
    expect(ROUTES.map((row) => row.id).sort()).toEqual(walk(join(root, 'focus')).sort())
  })
})

describe('a key whose scopes carry no content capability', () => {
  for (const row of ROUTES) {
    for (const method of row.methods) {
      it(`is refused by ${method} /api/${row.id}`, async () => {
        await refusal(await call(row, method, outsider))
      })
    }
  }
})

describe('a key holding content.read', () => {
  for (const row of READS) {
    it(`passes the gate on GET /api/${row.id}`, async () => {
      const res = await call(row, 'GET', reader)
      // The gate let the key through: whatever the route then answers about its own query or rows
      // (a 400 for a missing filter, a 404 for the id), it is not the capability refusal.
      expect(res.status).not.toBe(403)
    })
  }

  it('reads the session list', async () => {
    const res = await call(ROUTES[0], 'GET', reader)
    expect(res.status).toBe(200)
    // The gate let the key through and the route answered its own shape. What the rows are is the
    // subject of the session tests, not of this one.
    expect(await res.json()).toMatchObject({ sessions: expect.any(Array) })
  })

  for (const row of ROUTES) {
    for (const method of row.methods.filter((m) => m !== 'GET')) {
      it(`is still refused ${method} /api/${row.id}, which no scope grants`, async () => {
        await refusal(await call(row, method, reader))
      })
    }
  }
})

describe('the owner, whose session holds every capability', () => {
  it('reads the session list', async () => {
    const res = await modules.get('focus')!.GET(owner.request('/api/focus', { method: 'GET' }))
    expect(res.status).toBe(200)
  })

  it('starts a session, so the write refusal above is about the key', async () => {
    const res = await modules
      .get('focus')!
      .POST(
        owner.request('/api/focus', { method: 'POST', json: { plannedMinutes: 25, task: 'Read' } }),
      )
    expect(res.status).toBe(201)
  })
})
