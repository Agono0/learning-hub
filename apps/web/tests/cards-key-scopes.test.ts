/**
 * The cards surface reads the key's scopes (#4961).
 *
 * A key minted by the install owner resolves to a principal that *is* the owner (`isOwner`), so it
 * passes the owner gate in `requirePrincipal` and reaches the capability check, where its
 * capabilities are `intersectCapabilities(capabilitiesForScopes(key.scopes), ownerCaps)`
 * (`packages/core/src/auth/principal.ts:222`). The scopes are the only bound: before #4961 these
 * routes asked for the principal and nothing else, so a key holding only `automation:read` read and
 * rewrote the owner's cards as its owner.
 *
 * The surface asks five capabilities and two of them are special:
 *
 * - `content.read` comes from `page:read`;
 * - `content.create` and `content.edit` come from `page:write`, which also carries `content.read`
 *   because a write scope implies its read scope (`expandScopes`, rule 3);
 * - `content.delete` and `study.state` come from no scope at all
 *   (`packages/core/src/publicapi/scopes.ts`), so a key can never delete a card and can never move a
 *   card's schedule, however it was minted. The test asserts that over the whole catalog and uses
 *   the owner's session as the positive control for the delete.
 */
import { mkdtempSync, readdirSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { allScopes, capabilitiesForScopes } from '@learning-hub/core/publicapi'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-cards-scopes-')), 'test.db')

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

/** Every cards route file, with the capability each method asks. */
const ROUTES: Row[] = [
  {
    id: 'cards/[id]/explanation',
    load: () => import('@/server/handlers/cards/[id]/explanation/route'),
    methods: { GET: 'content.read' },
    params: { id: '1' },
  },
  {
    id: 'cards/[id]/forget',
    load: () => import('@/server/handlers/cards/[id]/forget/route'),
    methods: { POST: 'study.state' },
    params: { id: '1' },
  },
  {
    id: 'cards/[id]/history',
    load: () => import('@/server/handlers/cards/[id]/history/route'),
    methods: { GET: 'content.read' },
  },
  {
    id: 'cards/[id]/note',
    load: () => import('@/server/handlers/cards/[id]/note/route'),
    methods: { GET: 'content.read', PUT: 'content.edit' },
    params: { id: '1' },
  },
  {
    id: 'cards/[id]/restore-version',
    load: () => import('@/server/handlers/cards/[id]/restore-version/route'),
    methods: { POST: 'content.edit' },
  },
  {
    id: 'cards/[id]',
    load: () => import('@/server/handlers/cards/[id]/route'),
    methods: { GET: 'content.read', PATCH: 'content.edit', DELETE: 'content.delete' },
    params: { id: '1' },
  },
  {
    id: 'cards/[id]/schedule-undo',
    load: () => import('@/server/handlers/cards/[id]/schedule-undo/route'),
    methods: { POST: 'study.state' },
    params: { id: '1' },
  },
  {
    id: 'cards/[id]/set-due',
    load: () => import('@/server/handlers/cards/[id]/set-due/route'),
    methods: { POST: 'study.state' },
    params: { id: '1' },
  },
  {
    id: 'cards/[id]/versions',
    load: () => import('@/server/handlers/cards/[id]/versions/route'),
    methods: { GET: 'content.read' },
  },
  {
    id: 'cards/browser',
    load: () => import('@/server/handlers/cards/browser/route'),
    methods: { GET: 'content.read' },
  },
  {
    id: 'cards/bulk-replace',
    load: () => import('@/server/handlers/cards/bulk-replace/route'),
    methods: { POST: 'content.edit' },
  },
  {
    id: 'cards/bulk-replace/undo',
    load: () => import('@/server/handlers/cards/bulk-replace/undo/route'),
    methods: { POST: 'content.edit' },
  },
  {
    id: 'cards/bulk',
    load: () => import('@/server/handlers/cards/bulk/route'),
    methods: { POST: 'content.edit' },
  },
  {
    id: 'cards/bullet',
    load: () => import('@/server/handlers/cards/bullet/route'),
    methods: { POST: 'content.create' },
  },
  {
    id: 'cards/from-note',
    load: () => import('@/server/handlers/cards/from-note/route'),
    methods: { POST: 'content.edit' },
  },
  {
    id: 'cards/from-text',
    load: () => import('@/server/handlers/cards/from-text/route'),
    methods: { POST: 'content.create' },
  },
  {
    id: 'cards/occlusion',
    load: () => import('@/server/handlers/cards/occlusion/route'),
    methods: { POST: 'content.create' },
  },
  {
    id: 'cards',
    load: () => import('@/server/handlers/cards/route'),
    methods: {
      GET: 'content.read',
      POST: 'content.create',
      PUT: 'content.edit',
      DELETE: 'content.delete',
    },
  },
]

/** The two capabilities here that no scope grants, and what each one means. */
const UNGRANTABLE: Readonly<Record<string, string>> = {
  'content.delete': 'a delete is the one content write nobody can review afterwards',
  'study.state': "a card's schedule is the learner's own state",
}

let owner: TestOwner
/** `page:read`: `content.read`. */
let reader: RestrictedKey
/** `page:write`: `content.create`, `content.edit`, and `content.read` by expansion. */
let writer: RestrictedKey
/** `automation:read`: none of the card capabilities. */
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
  writer = mintRestrictedKey(owner, { scopes: ['page:write'], origin: ORIGIN })
  outsider = mintRestrictedKey(owner, { scopes: ['automation:read'], origin: ORIGIN })
  modules = new Map(
    await Promise.all(ROUTES.map(async (row) => [row.id, await row.load()] as const)),
  )
})

describe('the table covers the surface', () => {
  it('names every route file under cards/', () => {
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
    expect(ROUTES.map((row) => row.id).sort()).toEqual(walk(join(handlers, 'cards')).sort())
  })
})

describe('a key holding none of the card capabilities', () => {
  for (const row of ROUTES) {
    for (const method of Object.keys(row.methods) as Method[]) {
      it(`is refused by ${method} /api/${row.id}`, async () => {
        await refusal(await call(row, method, outsider))
      })
    }
  }
})

describe('a key holding page:read', () => {
  for (const [row, method] of withCapability('content.read')) {
    it(`passes the gate on ${method} /api/${row.id}`, async () => {
      expect((await call(row, method, reader)).status).not.toBe(403)
    })
  }

  for (const capability of ['content.create', 'content.edit', 'content.delete', 'study.state']) {
    for (const [row, method] of withCapability(capability)) {
      it(`is refused ${method} /api/${row.id}, which asks ${capability}`, async () => {
        await refusal(await call(row, method, reader))
      })
    }
  }
})

describe('a key holding page:write', () => {
  for (const capability of ['content.read', 'content.create', 'content.edit']) {
    for (const [row, method] of withCapability(capability)) {
      it(`passes the gate on ${method} /api/${row.id}`, async () => {
        expect((await call(row, method, writer)).status).not.toBe(403)
      })
    }
  }

  for (const capability of ['content.delete', 'study.state']) {
    for (const [row, method] of withCapability(capability)) {
      it(`is refused ${method} /api/${row.id}, which asks ${capability}`, async () => {
        await refusal(await call(row, method, writer))
      })
    }
  }
})

describe('the two capabilities no scope grants', () => {
  for (const capability of Object.keys(UNGRANTABLE)) {
    it(`${capability} is not reachable by any key, however it was minted`, () => {
      for (const scope of allScopes())
        expect(capabilitiesForScopes([scope])).not.toContain(capability)
    })
  }

  it('the owner session deletes a card, so the delete refusal above is about the key', async () => {
    const res = await modules
      .get('cards')!
      .DELETE(owner.request('/api/cards?id=999999', { method: 'DELETE' }))
    expect(res.status).not.toBe(403)
  })
})
