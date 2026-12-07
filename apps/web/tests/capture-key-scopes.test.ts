/**
 * The capture surface reads the key's scopes (#5322, #5332).
 *
 * A key minted by the install owner resolves to a principal that *is* the owner (`isOwner`), so it
 * passes the owner gate in `requirePrincipal` and reaches the capability check, where its
 * capabilities are `intersectCapabilities(capabilitiesForScopes(key.scopes), ownerCaps)`
 * (`packages/core/src/auth/principal.ts:222`). The scopes are the only bound.
 *
 * The surface asks three capabilities and they split across two scopes, which is what makes the
 * pairs below worth asserting rather than one blanket case:
 *
 * - `capture.read` comes from `page:read`;
 * - `capture.organize` comes from `page:write`, and a write scope implies its read scope
 *   (`expandScopes`, rule 3), so a `page:write` key carries `capture.read` too;
 * - `capture.rules` comes from no scope at all (`packages/core/src/publicapi/scopes.ts`), so a key
 *   cannot hold it however it was minted and every rules route refuses every key. The test asserts
 *   that over the whole catalog and uses the owner's session as the positive control.
 *
 * Three route files on this surface ask nothing (`capture/queue`, `capture/queue/retry`,
 * `capture/mail/inbound`): they are the shared-secret endpoints, not principal-authenticated ones.
 * They are listed as UNGATED with that reason, and a test fails if one of them grows a capability
 * without moving into the table.
 */
import { mkdtempSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { allScopes, capabilitiesForScopes } from '@learning-hub/core/publicapi'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-capture-scopes-')), 'test.db')

const ORIGIN = 'http://localhost'

type Handler = (req: Request, ctx?: unknown) => Promise<Response>
type Route = Record<string, Handler>
type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE'

type Row = {
  id: string
  load: () => Promise<Route>
  methods: Partial<Record<Method, string>>
  params?: Record<string, string>
}

/** Every capture route file that asks a capability, with the capability each method asks. */
const ROUTES: Row[] = [
  {
    id: 'capture/attachments',
    load: () => import('@/server/handlers/capture/attachments/route'),
    methods: { POST: 'capture.organize', GET: 'capture.read' },
  },
  {
    id: 'capture/auto-tags',
    load: () => import('@/server/handlers/capture/auto-tags/route'),
    methods: {
      GET: 'capture.read',
      POST: 'capture.rules',
      PATCH: 'capture.rules',
      DELETE: 'capture.rules',
    },
  },
  {
    id: 'capture/items/[id]/accept',
    load: () => import('@/server/handlers/capture/items/[id]/accept/route'),
    methods: { POST: 'capture.organize' },
    params: { id: '1' },
  },
  {
    id: 'capture/items/[id]/defer',
    load: () => import('@/server/handlers/capture/items/[id]/defer/route'),
    methods: { POST: 'capture.organize' },
    params: { id: '1' },
  },
  {
    id: 'capture/items/[id]/discard',
    load: () => import('@/server/handlers/capture/items/[id]/discard/route'),
    methods: { POST: 'capture.organize' },
    params: { id: '1' },
  },
  {
    id: 'capture/items/[id]/restore',
    load: () => import('@/server/handlers/capture/items/[id]/restore/route'),
    methods: { POST: 'capture.organize' },
    params: { id: '1' },
  },
  {
    id: 'capture/items/bulk',
    load: () => import('@/server/handlers/capture/items/bulk/route'),
    methods: { POST: 'capture.organize' },
  },
  {
    id: 'capture/items/export',
    load: () => import('@/server/handlers/capture/items/export/route'),
    methods: { GET: 'capture.read' },
  },
  {
    id: 'capture/items',
    load: () => import('@/server/handlers/capture/items/route'),
    methods: { GET: 'capture.read' },
  },
  {
    id: 'capture/link',
    load: () => import('@/server/handlers/capture/link/route'),
    methods: { POST: 'capture.organize' },
  },
  {
    id: 'capture/mail/settings',
    load: () => import('@/server/handlers/capture/mail/settings/route'),
    methods: { GET: 'capture.read', POST: 'capture.rules' },
  },
  {
    id: 'capture/merge-log/undo',
    load: () => import('@/server/handlers/capture/merge-log/undo/route'),
    methods: { POST: 'capture.organize' },
  },
  {
    id: 'capture/organize/archive',
    load: () => import('@/server/handlers/capture/organize/archive/route'),
    methods: { GET: 'capture.organize', POST: 'capture.organize' },
  },
  {
    id: 'capture/organize/bulk',
    load: () => import('@/server/handlers/capture/organize/bulk/route'),
    methods: { POST: 'capture.organize' },
  },
  {
    id: 'capture/organize/bulk/undo',
    load: () => import('@/server/handlers/capture/organize/bulk/undo/route'),
    methods: { POST: 'capture.organize' },
  },
  {
    id: 'capture/organize/digest',
    load: () => import('@/server/handlers/capture/organize/digest/route'),
    methods: { GET: 'capture.organize' },
  },
  {
    id: 'capture/organize/folders',
    load: () => import('@/server/handlers/capture/organize/folders/route'),
    methods: { GET: 'capture.organize', POST: 'capture.organize', PATCH: 'capture.organize' },
  },
  {
    id: 'capture/organize/items',
    load: () => import('@/server/handlers/capture/organize/items/route'),
    methods: { GET: 'capture.organize' },
  },
  {
    id: 'capture/organize/links',
    load: () => import('@/server/handlers/capture/organize/links/route'),
    methods: { POST: 'capture.organize' },
  },
  {
    id: 'capture/organize/merge/preview',
    load: () => import('@/server/handlers/capture/organize/merge/preview/route'),
    methods: { POST: 'capture.organize' },
  },
  {
    id: 'capture/organize/merge',
    load: () => import('@/server/handlers/capture/organize/merge/route'),
    methods: { POST: 'capture.organize' },
  },
  {
    id: 'capture/organize/merges',
    load: () => import('@/server/handlers/capture/organize/merges/route'),
    methods: { GET: 'capture.organize', POST: 'capture.organize' },
  },
  {
    id: 'capture/organize/split/preview',
    load: () => import('@/server/handlers/capture/organize/split/preview/route'),
    methods: { POST: 'capture.organize' },
  },
  {
    id: 'capture/organize/split',
    load: () => import('@/server/handlers/capture/organize/split/route'),
    methods: { POST: 'capture.organize' },
  },
  {
    id: 'capture/organize/stale',
    load: () => import('@/server/handlers/capture/organize/stale/route'),
    methods: { GET: 'capture.organize', POST: 'capture.organize' },
  },
  {
    id: 'capture/organize/tags',
    load: () => import('@/server/handlers/capture/organize/tags/route'),
    methods: { GET: 'capture.read', POST: 'capture.organize' },
  },
  {
    id: 'capture/organize/tags/undo',
    load: () => import('@/server/handlers/capture/organize/tags/undo/route'),
    methods: { POST: 'capture.organize' },
  },
  {
    id: 'capture/remove-tag',
    load: () => import('@/server/handlers/capture/remove-tag/route'),
    methods: { POST: 'capture.organize' },
  },
  {
    id: 'capture/review',
    load: () => import('@/server/handlers/capture/review/route'),
    methods: { GET: 'capture.read' },
  },
  {
    id: 'capture/rules/preview',
    load: () => import('@/server/handlers/capture/rules/preview/route'),
    methods: { GET: 'capture.rules' },
  },
  {
    id: 'capture/rules',
    load: () => import('@/server/handlers/capture/rules/route'),
    methods: {
      GET: 'capture.rules',
      POST: 'capture.rules',
      PATCH: 'capture.rules',
      DELETE: 'capture.rules',
    },
  },
  {
    id: 'capture/rules/undo',
    load: () => import('@/server/handlers/capture/rules/undo/route'),
    methods: { POST: 'capture.rules' },
  },
  {
    id: 'capture/settings/export',
    load: () => import('@/server/handlers/capture/settings/export/route'),
    methods: { GET: 'capture.read' },
  },
  {
    id: 'capture/settings/import',
    load: () => import('@/server/handlers/capture/settings/import/route'),
    methods: { POST: 'capture.rules' },
  },
  {
    id: 'capture/sources/[id]/attach',
    load: () => import('@/server/handlers/capture/sources/[id]/attach/route'),
    methods: { POST: 'capture.rules' },
    params: { id: '1' },
  },
  {
    id: 'capture/sources/[id]',
    load: () => import('@/server/handlers/capture/sources/[id]/route'),
    methods: { PATCH: 'capture.rules', DELETE: 'capture.rules' },
    params: { id: '1' },
  },
  {
    id: 'capture/sources/bibliography',
    load: () => import('@/server/handlers/capture/sources/bibliography/route'),
    methods: { GET: 'capture.read' },
  },
  {
    id: 'capture/sources',
    load: () => import('@/server/handlers/capture/sources/route'),
    methods: { GET: 'capture.read', POST: 'capture.rules' },
  },
  {
    id: 'capture/usage',
    load: () => import('@/server/handlers/capture/usage/route'),
    methods: { GET: 'capture.read' },
  },
]

/** The route files on this surface that ask no capability, and why. */
const UNGATED: Readonly<Record<string, string>> = {
  'capture/queue': 'shared-secret endpoint: not principal-authenticated',
  'capture/queue/retry': 'shared-secret endpoint: not principal-authenticated',
  'capture/mail/inbound': 'shared-secret endpoint: inbound mail provider, not a principal',
}

let owner: TestOwner
/** `page:read`: `content.read` and `capture.read`, nothing for organize or rules. */
let reader: RestrictedKey
/** `page:write`: `content.create`, `content.edit`, `capture.organize`, and `capture.read` by expansion. */
let organizer: RestrictedKey
/** `automation:read`: none of the three capture capabilities. */
let outsider: RestrictedKey
let modules: Map<string, Route>

const call = (row: Row, method: Method, key: RestrictedKey) => {
  const handler = modules.get(row.id)![method] as Handler
  const req = new Request(new URL(`/api/${row.id}`, ORIGIN), {
    method,
    headers: { ...key.headers, 'content-type': 'application/json' },
    ...(method === 'GET' ? {} : { body: '{}' }),
  })
  return row.params ? handler(req, { params: Promise.resolve(row.params) }) : handler(req)
}

async function refusal(res: Response): Promise<void> {
  expect(res.status).toBe(403)
  expect(await res.json()).toMatchObject({ code: 'capability_missing' })
}

const withCapability = (capability: string): [Row, Method][] =>
  ROUTES.flatMap((row) =>
    (Object.entries(row.methods) as [Method, string][])
      .filter(([, asked]) => asked === capability)
      .map(([method]) => [row, method] as [Row, Method]),
  )

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  reader = mintRestrictedKey(owner, { scopes: ['page:read'], origin: ORIGIN })
  organizer = mintRestrictedKey(owner, { scopes: ['page:write'], origin: ORIGIN })
  outsider = mintRestrictedKey(owner, { scopes: ['automation:read'], origin: ORIGIN })
  modules = new Map(
    await Promise.all(ROUTES.map(async (row) => [row.id, await row.load()] as const)),
  )
})

describe('the table covers the surface', () => {
  const handlers = join(dirname(fileURLToPath(import.meta.url)), '..', 'src', 'server', 'handlers')

  const discovered = (): string[] => {
    const walk = (dir: string): string[] =>
      readdirSync(dir).flatMap((entry) => {
        const full = join(dir, entry)
        if (statSync(full).isDirectory()) return walk(full)
        if (entry !== 'route.ts') return []
        return [relative(handlers, dirname(full)).split(sep).join('/')]
      })
    return walk(join(handlers, 'capture')).sort()
  }

  it('names every route file under capture/, gated or not', () => {
    const named = [...ROUTES.map((row) => row.id), ...Object.keys(UNGATED)].sort()
    expect(named).toEqual(discovered())
  })

  it('the ungated three really ask nothing', () => {
    for (const id of Object.keys(UNGATED))
      expect(readFileSync(join(handlers, id, 'route.ts'), 'utf8')).not.toMatch(/capability:/)
  })
})

describe('a key holding none of the capture capabilities', () => {
  for (const row of ROUTES) {
    for (const method of Object.keys(row.methods) as Method[]) {
      it(`is refused by ${method} /api/${row.id}`, async () => {
        await refusal(await call(row, method, outsider))
      })
    }
  }
})

describe('a key holding page:read, which carries capture.read', () => {
  for (const [row, method] of withCapability('capture.read')) {
    it(`passes the gate on ${method} /api/${row.id}`, async () => {
      expect((await call(row, method, reader)).status).not.toBe(403)
    })
  }

  for (const capability of ['capture.organize', 'capture.rules']) {
    for (const [row, method] of withCapability(capability)) {
      it(`is refused ${method} /api/${row.id}, which asks ${capability}`, async () => {
        await refusal(await call(row, method, reader))
      })
    }
  }
})

describe('a key holding page:write, which carries capture.organize and, by expansion, capture.read', () => {
  for (const capability of ['capture.read', 'capture.organize']) {
    for (const [row, method] of withCapability(capability)) {
      it(`passes the gate on ${method} /api/${row.id}`, async () => {
        expect((await call(row, method, organizer)).status).not.toBe(403)
      })
    }
  }

  for (const [row, method] of withCapability('capture.rules')) {
    it(`is refused ${method} /api/${row.id}, which asks capture.rules`, async () => {
      await refusal(await call(row, method, organizer))
    })
  }
})

describe('capture.rules, which no scope grants', () => {
  it('is not reachable by any key, however it was minted', () => {
    for (const scope of allScopes())
      expect(capabilitiesForScopes([scope])).not.toContain('capture.rules')
  })

  it('is reached by the owner session, so the refusals above are about the key', async () => {
    const res = await modules
      .get('capture/rules/preview')!
      .GET(owner.request('/api/capture/rules/preview', { method: 'GET' }))
    expect(res.status).not.toBe(403)
  })
})

describe('the reads and the organize writes answer 200 for the key that holds the capability', () => {
  it('lists the captured items for a page:read key', async () => {
    const res = await modules
      .get('capture/items')!
      .GET(new Request(new URL('/api/capture/items', ORIGIN), { headers: reader.headers }))
    expect(res.status).toBe(200)
  })

  it('lists the folders for a page:write key', async () => {
    const res = await modules.get('capture/organize/folders')!.GET(
      new Request(new URL('/api/capture/organize/folders', ORIGIN), {
        headers: organizer.headers,
      }),
    )
    expect(res.status).toBe(200)
  })
})
