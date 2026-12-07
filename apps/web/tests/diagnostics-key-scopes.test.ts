/**
 * The diagnostics surface reads the key's scopes (#5301).
 *
 * A key minted by the install owner resolves to a principal that *is* the owner (`isOwner`), so it
 * passes the owner gate in `requirePrincipal` and reaches the capability check, where its
 * capabilities are `intersectCapabilities(capabilitiesForScopes(key.scopes), ownerCaps)`
 * (`packages/core/src/auth/principal.ts:222`). The scopes are the only bound.
 *
 * Every route on this surface asks `settings.workspace`, and no scope in `SCOPE_CAPABILITIES` grants
 * it: the diagnostics read the workspace's own configuration and its stored rows, which is a
 * settings read, and settings are a person's session (`packages/core/src/publicapi/scopes.ts`).
 * So there is no positive key case to write on this surface, and the honest shape is the opposite
 * of the other surfaces' files: every method of every route refuses every key, and the owner's
 * session is the positive control that shows the refusal is the key's scopes rather than a broken
 * route.
 *
 * A completeness test walks the directory, so a tenth diagnostics route cannot arrive unguarded.
 */
import { mkdtempSync, readdirSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { allScopes, capabilitiesForScopes } from '@learning-hub/core/publicapi'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-diagnostics-scopes-')), 'test.db')

const ORIGIN = 'http://localhost'

type Handler = (req: Request, ctx?: unknown) => Promise<Response>
type Route = Record<string, Handler>
type Method = 'GET' | 'POST'

type Row = { id: string; load: () => Promise<Route>; methods: Method[] }

/** Every diagnostics route file and the methods it exports. All of them ask settings.workspace. */
const ROUTES: Row[] = [
  {
    id: 'diagnostics/capacity',
    load: () => import('@/server/handlers/diagnostics/capacity/route'),
    methods: ['GET'],
  },
  {
    id: 'diagnostics/data-integrity',
    load: () => import('@/server/handlers/diagnostics/data-integrity/route'),
    methods: ['GET', 'POST'],
  },
  {
    id: 'diagnostics/duplicates',
    load: () => import('@/server/handlers/diagnostics/duplicates/route'),
    methods: ['GET'],
  },
  {
    id: 'diagnostics/note-card-links',
    load: () => import('@/server/handlers/diagnostics/note-card-links/route'),
    methods: ['GET', 'POST'],
  },
  {
    id: 'diagnostics/outbound',
    load: () => import('@/server/handlers/diagnostics/outbound/route'),
    methods: ['GET'],
  },
  {
    id: 'diagnostics/platform-edges',
    load: () => import('@/server/handlers/diagnostics/platform-edges/route'),
    methods: ['GET'],
  },
  {
    id: 'diagnostics/platform-server',
    load: () => import('@/server/handlers/diagnostics/platform-server/route'),
    methods: ['GET'],
  },
  {
    id: 'diagnostics/spec-honesty',
    load: () => import('@/server/handlers/diagnostics/spec-honesty/route'),
    methods: ['GET'],
  },
  {
    id: 'diagnostics/verify',
    load: () => import('@/server/handlers/diagnostics/verify/route'),
    methods: ['GET'],
  },
]

let owner: TestOwner
/** `page:read`: `content.read` and `capture.read`, no settings capability. */
let reader: RestrictedKey
/** `page:write`: the content writes, and still no settings capability. */
let writer: RestrictedKey
let modules: Map<string, Route>

const call = (row: Row, method: Method, key: RestrictedKey) => {
  const handler = modules.get(row.id)![method] as Handler
  const req = new Request(new URL(`/api/${row.id}`, ORIGIN), {
    method,
    headers: { ...key.headers, 'content-type': 'application/json' },
    ...(method === 'GET' ? {} : { body: '{}' }),
  })
  return handler(req)
}

async function refusal(res: Response): Promise<void> {
  expect(res.status).toBe(403)
  expect(await res.json()).toMatchObject({ code: 'capability_missing' })
}

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  reader = mintRestrictedKey(owner, { scopes: ['page:read'], origin: ORIGIN })
  writer = mintRestrictedKey(owner, { scopes: ['page:write'], origin: ORIGIN })
  modules = new Map(
    await Promise.all(ROUTES.map(async (row) => [row.id, await row.load()] as const)),
  )
})

describe('the table covers the surface', () => {
  it('names every route file under diagnostics/', () => {
    const handlers = join(
      dirname(fileURLToPath(import.meta.url)),
      '..',
      'src',
      'server',
      'handlers',
    )
    const walk = (dir: string): string[] =>
      readdirSync(dir).flatMap((entry) => {
        const full = join(dir, entry)
        if (statSync(full).isDirectory()) return walk(full)
        if (entry !== 'route.ts') return []
        return [relative(handlers, dirname(full)).split(sep).join('/')]
      })
    expect(ROUTES.map((row) => row.id).sort()).toEqual(walk(join(handlers, 'diagnostics')).sort())
  })
})

describe('settings.workspace, which no scope grants', () => {
  it('is not reachable by any key, however it was minted', () => {
    for (const scope of allScopes())
      expect(capabilitiesForScopes([scope])).not.toContain('settings.workspace')
  })
})

for (const [label, key] of [
  ['a key holding page:read', () => reader] as const,
  ['a key holding page:write', () => writer] as const,
]) {
  describe(label, () => {
    for (const row of ROUTES) {
      for (const method of row.methods) {
        it(`is refused by ${method} /api/${row.id}`, async () => {
          await refusal(await call(row, method, key()))
        })
      }
    }
  })
}

describe('the owner, whose session holds every capability', () => {
  it('still reads the capacity console', async () => {
    const res = await modules
      .get('diagnostics/capacity')!
      .GET(owner.request('/api/diagnostics/capacity', { method: 'GET' }))
    expect(res.status).not.toBe(403)
  })
})
