/**
 * The template install surface reads the key's scopes (#5301).
 *
 * A key minted by the install owner resolves to a principal that *is* the owner (`isOwner`), so it
 * passes the owner gate in `requirePrincipal` and reaches the capability check, where its
 * capabilities are `intersectCapabilities(capabilitiesForScopes(key.scopes), ownerCaps)`
 * (`packages/core/src/auth/principal.ts:222`). The scopes are the only bound.
 *
 * `apps/web/src/server/handlers/templates/installs` asks three of them: `content.read` on the three
 * GETs, `content.edit` on the three writes, and `content.delete` on the one DELETE. `page:read`
 * grants the first only, `page:write` grants read and edit (`expandScopes` makes a write imply its
 * read), and no scope grants `content.delete` at all - so a read key is refused every write, a write
 * key reaches the writes but still not the DELETE, and the owner's session is the control.
 *
 * The rollback is the exception among the writes: it asks `content.edit` and then refuses every key
 * outright with `session_required`. Restoring a snapshot rewrites the copy, pins its version and
 * marks an update undone, so the caller is the owner's session and no scope reaches it. A read key
 * never gets that far - it fails the `content.edit` check first, with `capability_missing`.
 */
import { mkdtempSync, readdirSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { allScopes, capabilitiesForScopes } from '@learning-hub/core/publicapi'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-installs-scopes-')), 'test.db')

const ORIGIN = 'http://localhost'

type Handler = (req: Request, ctx?: unknown) => Promise<Response>
type Route = Record<string, Handler>
type Method = 'GET' | 'POST' | 'PATCH' | 'DELETE'
type Access = 'read' | 'write' | 'delete' | 'session'

type Row = { id: string; load: () => Promise<Route>; methods: Partial<Record<Method, Access>> }

/** Every route file under templates/installs and the capability each method asks for. */
const ROUTES: Row[] = [
  {
    id: 'templates/installs',
    load: () => import('@/server/handlers/templates/installs/route'),
    methods: { GET: 'read', POST: 'write', DELETE: 'delete' },
  },
  {
    id: 'templates/installs/[id]',
    load: () => import('@/server/handlers/templates/installs/[id]/route'),
    methods: { GET: 'read', PATCH: 'write' },
  },
  {
    id: 'templates/installs/[id]/rollback',
    load: () => import('@/server/handlers/templates/installs/[id]/rollback/route'),
    methods: { POST: 'session' },
  },
  {
    id: 'templates/installs/apply',
    load: () => import('@/server/handlers/templates/installs/apply/route'),
    methods: { POST: 'write' },
  },
  {
    id: 'templates/installs/updates',
    load: () => import('@/server/handlers/templates/installs/updates/route'),
    methods: { GET: 'read' },
  },
]

let owner: TestOwner
/** `page:read`: `content.read` only. */
let reader: RestrictedKey
/** `page:write`: `content.create` and `content.edit`, plus `content.read` through `expandScopes`. */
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

async function refusal(res: Promise<Response>, code = 'capability_missing'): Promise<void> {
  const out = await res
  expect(out.status).toBe(403)
  expect(await out.json()).toMatchObject({ code })
}

/**
 * The gate let the request through. The handler may then fail on its own terms (a 404 for an install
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
  it('names every route file under templates/installs', () => {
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
      walk(join(handlers, 'templates', 'installs')).sort(),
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

describe('the rollback, which no key reaches at all', () => {
  const rollback = () => ROUTES.find((entry) => entry.id === 'templates/installs/[id]/rollback')!

  it('refuses a page:write key with session_required, not a capability', async () => {
    await refusal(call(rollback(), 'POST', writer), 'session_required')
  })

  it('refuses a page:read key before the session check, for want of content.edit', async () => {
    await refusal(call(rollback(), 'POST', reader))
  })
})

describe('content.delete, which no scope grants', () => {
  it('is not reachable by any key, however it was minted', async () => {
    for (const scope of allScopes())
      expect(capabilitiesForScopes([scope])).not.toContain('content.delete')
    await refusal(call(ROUTES[0], 'DELETE', writer))
  })
})

describe('the owner, whose session holds every capability', () => {
  it('still reads the install list', async () => {
    const res = await modules
      .get('templates/installs')!
      .GET(owner.request('/api/templates/installs', { method: 'GET' }))
    expect(res.status).not.toBe(403)
  })
})
