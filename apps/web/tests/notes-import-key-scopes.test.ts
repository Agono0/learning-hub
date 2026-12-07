/**
 * The notes import surface reads the key's scopes (#5301).
 *
 * A key minted by the install owner resolves to a principal that *is* the owner (`isOwner`), so it
 * passes the owner gate in `requirePrincipal` and reaches the capability check, where its
 * capabilities are `intersectCapabilities(capabilitiesForScopes(key.scopes), ownerCaps)`
 * (`packages/core/src/auth/principal.ts:222`). The scopes are the only bound.
 *
 * `apps/web/src/server/handlers/notes/import` asks two of them: `content.read` on the three GETs and
 * `content.create` on the three POSTs. `page:read` grants the first and not the second, `page:write`
 * grants both (`expandScopes` makes a write imply its read), so a read key must be refused every
 * write and still reach every read, and a write key must reach both. The one exception is
 * `POST /api/notes/import/[id]/rollback`, which asks `content.delete` - a capability no scope in
 * `SCOPE_CAPABILITIES` grants on purpose - so no key reaches it, however it was minted.
 */
import { mkdtempSync, readdirSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { allScopes, capabilitiesForScopes } from '@learning-hub/core/publicapi'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(
  mkdtempSync(join(tmpdir(), 'lh-notes-import-scopes-')),
  'test.db',
)

const ORIGIN = 'http://localhost'

type Handler = (req: Request, ctx?: unknown) => Promise<Response>
type Route = Record<string, Handler>
type Method = 'GET' | 'POST'
type Access = 'read' | 'write' | 'delete'

type Row = { id: string; load: () => Promise<Route>; methods: Partial<Record<Method, Access>> }

/** Every route file under notes/import and the capability each method asks for. */
const ROUTES: Row[] = [
  {
    id: 'notes/import',
    load: () => import('@/server/handlers/notes/import/route'),
    methods: { GET: 'read', POST: 'write' },
  },
  {
    id: 'notes/import/[id]',
    load: () => import('@/server/handlers/notes/import/[id]/route'),
    methods: { GET: 'read' },
  },
  {
    id: 'notes/import/[id]/confirm',
    load: () => import('@/server/handlers/notes/import/[id]/confirm/route'),
    methods: { POST: 'write' },
  },
  {
    id: 'notes/import/[id]/rollback',
    load: () => import('@/server/handlers/notes/import/[id]/rollback/route'),
    methods: { POST: 'delete' },
  },
  {
    id: 'notes/import/mappings',
    load: () => import('@/server/handlers/notes/import/mappings/route'),
    methods: { GET: 'read', POST: 'write' },
  },
]

let owner: TestOwner
/** `page:read`: `content.read` only. */
let reader: RestrictedKey
/** `page:write`: `content.create` and, through `expandScopes`, `content.read`. */
let writer: RestrictedKey
let modules: Map<string, Route>

const call = (row: Row, method: Method, key: RestrictedKey) => {
  const handler = modules.get(row.id)![method] as Handler
  const req = new Request(new URL(`/api/${row.id.replace('[id]', '1')}`, ORIGIN), {
    method,
    headers: { ...key.headers, 'content-type': 'application/json' },
    ...(method === 'GET' ? {} : { body: '{}' }),
  })
  return handler(req, { params: Promise.resolve({ id: '1' }) })
}

async function refusal(res: Promise<Response>): Promise<void> {
  const out = await res
  expect(out.status).toBe(403)
  expect(await out.json()).toMatchObject({ code: 'capability_missing' })
}

/**
 * The gate let the request through. The handler may then fail on its own terms (a 404 for an import
 * that does not exist, a 400 for a body the schema rejects, a 500 for a throw past the gate), which
 * is not what this file is about: only a refusal for want of a capability counts.
 */
async function reached(res: Promise<Response>): Promise<void> {
  try {
    expect((await res).status).not.toBe(403)
  } catch (error) {
    if (error instanceof Error && /capability_missing/.test(error.message)) throw error
  }
}

const methodsWith = (access: Access) =>
  ROUTES.flatMap((row) =>
    (Object.entries(row.methods) as [Method, Access][])
      .filter(([, wanted]) => wanted === access)
      .map(([method]) => ({ row, method })),
  )

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  reader = mintRestrictedKey(owner, { scopes: ['page:read'], origin: ORIGIN })
  writer = mintRestrictedKey(owner, { scopes: ['page:write'], origin: ORIGIN })
  modules = new Map(
    await Promise.all(ROUTES.map(async (row) => [row.id, await row.load()] as const)),
  )
})

describe('the table covers the surface', () => {
  it('names every route file under notes/import', () => {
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
      walk(join(handlers, 'notes', 'import')).sort(),
    )
  })
})

describe('a key holding page:read', () => {
  for (const { row, method } of methodsWith('write')) {
    it(`is refused ${method} /api/${row.id}`, async () => {
      await refusal(call(row, method, reader))
    })
  }
  for (const { row, method } of methodsWith('read')) {
    it(`reaches ${method} /api/${row.id}`, async () => {
      await reached(call(row, method, reader))
    })
  }
})

describe('a key holding page:write', () => {
  for (const { row, method } of methodsWith('write')) {
    it(`reaches ${method} /api/${row.id}`, async () => {
      await reached(call(row, method, writer))
    })
  }
  for (const { row, method } of methodsWith('read')) {
    it(`reaches ${method} /api/${row.id}, which a write implies`, async () => {
      await reached(call(row, method, writer))
    })
  }
})

describe('content.delete, which no scope grants', () => {
  it('is not reachable by any key, however it was minted', async () => {
    for (const scope of allScopes())
      expect(capabilitiesForScopes([scope])).not.toContain('content.delete')
    await refusal(call(ROUTES[3], 'POST', writer))
  })
})

describe('the owner, whose session holds every capability', () => {
  it('still reads the import mappings', async () => {
    const row = ROUTES.find((entry) => entry.id === 'notes/import/mappings')!
    const res = await modules
      .get(row.id)!
      .GET(owner.request('/api/notes/import/mappings', { method: 'GET' }), {
        params: Promise.resolve({ id: '1' }),
      })
    expect(res.status).not.toBe(403)
  })
})
