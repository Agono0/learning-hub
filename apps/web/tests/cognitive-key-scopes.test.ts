/**
 * The cognitive surface reads the key's scopes (#5342).
 *
 * A key minted by the install owner resolves to a principal that *is* the owner (`isOwner`), so it
 * passes the owner gate in `requirePrincipal` and reaches the capability check, where its
 * capabilities are `intersectCapabilities(capabilitiesForScopes(key.scopes), ownerCaps)`
 * (`packages/core/src/auth/principal.ts:222`). The scopes are the only bound: before this change
 * every cognitive route asked for the principal and nothing else, so a key holding only `page:read`
 * read the telemetry, the metacognition calibration and the rest of the surface as its owner.
 *
 * Two shapes are asserted here, and they are not the same test:
 *
 * - a key whose scopes do not carry the capability is refused with 403 `capability_missing`. This is
 *   the half that fails on the old code: there was no check, so the key was served.
 * - a key whose scopes do carry `content.read` reads the route. This is the half that fails if the
 *   gate is widened too far (`content.read` replaced by something no key can hold, or the check
 *   moved onto the wrong capability), and it is the mutation leg in the PR body.
 *
 * The POST side is refused for *every* key, and that is not a gap in the gate: `study.state` is one
 * of the four capabilities no scope in `SCOPE_CAPABILITIES` grants on purpose
 * (`packages/core/src/publicapi/scopes.ts:75`), because a grade or a schedule change is a learner's
 * own state and a standing credential must not move it while nobody is present. The owner's session
 * is the only principal that reaches it, so the positive POST case is asserted against the session
 * and the key cases assert the refusal.
 */
import { mkdtempSync, readdirSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, relative, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { beforeAll, describe, expect, it } from 'vitest'
import { capabilitiesForScopes } from '@learning-hub/core/publicapi'
import { allScopes } from '@learning-hub/core/publicapi'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-cognitive-scopes-')), 'test.db')

const ORIGIN = 'http://localhost'

type Handler = (req: Request) => Promise<Response>
type Route = { GET?: Handler; POST?: Handler }
type Row = { id: string; load: () => Promise<Route> }

/** Every route file on the cognitive surface, with the module that exports its handlers. */
const ROUTES: Row[] = [
  {
    id: 'cognitive/difficulty-audit',
    load: () => import('@/server/handlers/cognitive/difficulty-audit/route'),
  },
  {
    id: 'cognitive/dual-coding',
    load: () => import('@/server/handlers/cognitive/dual-coding/route'),
  },
  {
    id: 'cognitive/feynman-eval',
    load: () => import('@/server/handlers/cognitive/feynman-eval/route'),
  },
  {
    id: 'cognitive/flow-state',
    load: () => import('@/server/handlers/cognitive/flow-state/route'),
  },
  {
    id: 'cognitive/generation',
    load: () => import('@/server/handlers/cognitive/generation/route'),
  },
  { id: 'cognitive/gkt', load: () => import('@/server/handlers/cognitive/gkt/route') },
  {
    id: 'cognitive/hypercorrection',
    load: () => import('@/server/handlers/cognitive/hypercorrection/route'),
  },
  {
    id: 'cognitive/interleaving',
    load: () => import('@/server/handlers/cognitive/interleaving/route'),
  },
  { id: 'cognitive/load', load: () => import('@/server/handlers/cognitive/load/route') },
  {
    id: 'cognitive/metacognition',
    load: () => import('@/server/handlers/cognitive/metacognition/route'),
  },
  {
    id: 'cognitive/pretesting',
    load: () => import('@/server/handlers/cognitive/pretesting/route'),
  },
  {
    id: 'cognitive/structural-invariance',
    load: () => import('@/server/handlers/cognitive/structural-invariance/route'),
  },
  { id: 'cognitive/tmr', load: () => import('@/server/handlers/cognitive/tmr/route') },
  // Outside `cognitive/` but the same surface: the load evaluator the review page calls.
  { id: 'cognitive-load', load: () => import('@/server/handlers/cognitive-load/route') },
]

let owner: TestOwner
/** `page:read` carries `content.read`; it carries nothing for `study.state`. */
let reader: RestrictedKey
/** `automation:read` carries `automation.read` and no content capability at all. */
let outsider: RestrictedKey
let modules: Map<string, Route>

const request = (key: RestrictedKey, path: string, method: 'GET' | 'POST', body?: unknown) =>
  new Request(new URL(path, ORIGIN), {
    method,
    headers: { ...key.headers, 'content-type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  })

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
  it('names every route file under cognitive/ and the cognitive-load evaluator', () => {
    const here = dirname(fileURLToPath(import.meta.url))
    const root = join(here, '..', 'src', 'server', 'handlers')
    const walk = (dir: string): string[] =>
      readdirSync(dir).flatMap((entry) => {
        const full = join(dir, entry)
        if (statSync(full).isDirectory()) return walk(full)
        if (entry !== 'route.ts') return []
        return [relative(root, dirname(full)).split(sep).join('/')]
      })
    const found = walk(join(root, 'cognitive')).concat('cognitive-load').sort()
    expect(ROUTES.map((row) => row.id).sort()).toEqual(found)
  })
})

describe('a key whose scopes carry no content capability', () => {
  for (const row of ROUTES) {
    it(`is refused by GET /api/${row.id}`, async () => {
      const mod = modules.get(row.id)!
      await refusal(await mod.GET!(request(outsider, `/api/${row.id}`, 'GET')))
    })

    it(`is refused by POST /api/${row.id}`, async () => {
      const mod = modules.get(row.id)!
      await refusal(await mod.POST!(request(outsider, `/api/${row.id}`, 'POST', {})))
    })
  }
})

describe('a key holding content.read', () => {
  it('reads the load telemetry', async () => {
    const res = await modules.get('cognitive/load')!.GET!(
      request(reader, '/api/cognitive/load', 'GET'),
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ ok: true, events: expect.any(Array) })
  })

  it('is still refused the write, which no scope grants', async () => {
    await refusal(
      await modules.get('cognitive/load')!.POST!(
        request(reader, '/api/cognitive/load', 'POST', { responseLatencyMs: 1200 }),
      ),
    )
  })
})

describe('study.state, which no scope grants', () => {
  it('is not reachable by any key, however it was minted', () => {
    for (const scope of allScopes())
      expect(capabilitiesForScopes([scope])).not.toContain('study.state')
  })

  it('is reached by the owner session, so the refusal above is about the key', async () => {
    const res = await modules.get('cognitive/load')!.POST!(
      owner.request('/api/cognitive/load', { method: 'POST', json: { responseLatencyMs: 1200 } }),
    )
    expect(res.status).toBe(200)
    expect(await res.json()).toMatchObject({ ok: true })
  })
})

describe('the owner, whose session holds every capability', () => {
  it('still reads the telemetry', async () => {
    const res = await modules.get('cognitive/load')!.GET!(
      owner.request('/api/cognitive/load', { method: 'GET' }),
    )
    expect(res.status).toBe(200)
  })
})
