/**
 * The habit detail surface reads the key's scopes (#5301).
 *
 * A key minted by the install owner resolves to a principal that *is* the owner (`isOwner`), so it
 * passes the owner gate in `requirePrincipal` and reaches the capability check, where its
 * capabilities are `intersectCapabilities(capabilitiesForScopes(key.scopes), ownerCaps)`
 * (`packages/core/src/auth/principal.ts:222`). The scopes are the only bound.
 *
 * `apps/web/src/server/handlers/habits/[id]` asks `habits.read` on the three GETs and `habits.write`
 * on the three writes (`ROUTE_CAPABILITIES` in `packages/core/src/workspace/capabilities.ts`), and
 * `SCOPE_CAPABILITIES` grants neither: the two public-API scopes carry `content.*` and `capture.*`
 * only. So this surface is refusal-only for keys, and the honest shape is the one the diagnostics
 * file uses - every method refuses every key, and the owner's session is the positive control that
 * shows the refusal is the key's scopes rather than a broken route.
 *
 * A completeness test walks the directory, so a fifth habits/[id] route cannot arrive unguarded.
 */
import { mkdtempSync, readdirSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { allScopes, capabilitiesForScopes } from '@learning-hub/core/publicapi'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-habits-scopes-')), 'test.db')

const ORIGIN = 'http://localhost'

type Handler = (req: Request, ctx?: unknown) => Promise<Response>
type Route = Record<string, Handler>
type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

type Row = { id: string; load: () => Promise<Route>; methods: Method[] }

/** Every route file under habits/[id] and the methods it exports. */
const ROUTES: Row[] = [
  {
    id: 'habits/[id]',
    load: () => import('@/server/handlers/habits/[id]/route'),
    methods: ['PATCH', 'DELETE'],
  },
  {
    id: 'habits/[id]/entries',
    load: () => import('@/server/handlers/habits/[id]/entries/route'),
    methods: ['POST'],
  },
  {
    id: 'habits/[id]/insights',
    load: () => import('@/server/handlers/habits/[id]/insights/route'),
    methods: ['GET'],
  },
  {
    id: 'habits/[id]/plan',
    load: () => import('@/server/handlers/habits/[id]/plan/route'),
    methods: ['GET', 'PUT'],
  },
]

let owner: TestOwner
/** `page:read`: `content.read` and `capture.read`, no habits capability. */
let reader: RestrictedKey
/** `page:write`: the content writes, and still no habits capability. */
let writer: RestrictedKey
let modules: Map<string, Route>

const call = (row: Row, method: Method, key: RestrictedKey) => {
  const handler = modules.get(row.id)![method] as Handler
  const req = new Request(new URL(`/api/${row.id.replace('[id]', '1')}`, ORIGIN), {
    method,
    headers: { ...key.headers, 'content-type': 'application/json' },
    ...(method === 'GET' || method === 'DELETE' ? {} : { body: '{}' }),
  })
  return handler(req, { params: Promise.resolve({ id: '1' }) })
}

async function refusal(res: Promise<Response>): Promise<void> {
  const out = await res
  expect(out.status).toBe(403)
  expect(await out.json()).toMatchObject({ code: 'capability_missing' })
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
  it('names every route file under habits/[id]', () => {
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
    expect(ROUTES.map((row) => row.id).sort()).toEqual(
      walk(join(handlers, 'habits', '[id]')).sort(),
    )
  })
})

describe('habits.read and habits.write, which no scope grants', () => {
  it('are not reachable by any key, however it was minted', () => {
    for (const scope of allScopes()) {
      expect(capabilitiesForScopes([scope])).not.toContain('habits.read')
      expect(capabilitiesForScopes([scope])).not.toContain('habits.write')
    }
  })
})

for (const [label, key] of [
  ['a key holding page:read', () => reader] as const,
  ['a key holding page:write', () => writer] as const,
]) {
  describe(label, () => {
    for (const row of ROUTES) {
      for (const method of row.methods) {
        it(`is refused ${method} /api/${row.id}`, async () => {
          await refusal(call(row, method, key()))
        })
      }
    }
  })
}

describe('the owner, whose session holds every capability', () => {
  it('still reads the habit insights', async () => {
    const res = await modules
      .get('habits/[id]/insights')!
      .GET(owner.request('/api/habits/1/insights', { method: 'GET' }), {
        params: Promise.resolve({ id: '1' }),
      })
    expect(res.status).not.toBe(403)
  })
})
