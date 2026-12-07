/**
 * Spending the owner's AI credit is its own capability.
 *
 * `content.edit` is a content capability: a key minted to edit a page must not reach a provider on
 * the owner's account. `ai:invoke` exists for exactly this and, before this change, only
 * `journal/ai` required it - so a `page:write` key (which carries `content.edit` and not
 * `ai:invoke`, `packages/core/src/publicapi/scopes.ts:109`) could generate, chat, ask, grade, build
 * a rubric, convene a council and start a tutor voice session.
 *
 * Both halves are asserted: the key is refused, and the owner's session still reaches the route. A
 * refusal on its own would pass just as well if the route were broken for everyone.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-ai-invoke-')), 'test.db')

const ORIGIN = 'http://localhost:3000'

type Route = Record<string, (req: Request, ctx?: unknown) => Promise<Response>>

let owner: TestOwner
let contentKey: RestrictedKey

const call = (headers: Record<string, string>) =>
  new Request(new URL('/api/ai/generate', ORIGIN), {
    method: 'POST',
    headers: {
      host: 'localhost:3000',
      origin: ORIGIN,
      'content-type': 'application/json',
      ...headers,
    },
    body: JSON.stringify({ kind: 'summary', payload: { text: 'one paragraph' } }),
  })

const codeOf = async (res: Response) => {
  const body = (await res.clone().json().catch(() => ({}))) as { code?: string }
  return body.code
}

beforeAll(async () => {
  const db = await import('@learning-hub/db')
  db.initDb({ path: process.env.LEARNING_HUB_DB })
  owner = await makeTestOwner({ origin: ORIGIN })
  contentKey = mintRestrictedKey(owner, { scopes: ['page:write'], label: 'content only' })
})

describe('a key that may edit content', () => {
  it('cannot generate on the owner\u2019s AI credit', async () => {
    const route = (await import('@/server/handlers/ai/generate/route')) as unknown as Route
    const res = await route.POST!(call(contentKey.headers))
    expect(res.status, 'POST /api/ai/generate with a page:write key').toBe(403)
    expect(await codeOf(res)).toBe('capability_missing')
  })
})

describe("the owner's own session", () => {
  it('still reaches the same route', async () => {
    const route = (await import('@/server/handlers/ai/generate/route')) as unknown as Route
    const req = await owner.request('/api/ai/generate', {
      method: 'POST',
      json: { kind: 'summary', payload: { text: 'one paragraph' } },
    })
    const res = await route.POST!(req)
    // No provider is configured in this environment, so the route answers 400 needsSetup rather than
    // 200. What matters is that it is not refused on capability: the gate admitted the session.
    expect(res.status, 'the owner session must not be refused on capability').not.toBe(403)
    expect(await codeOf(res)).not.toBe('capability_missing')
  })
})

/**
 * The same refusal on every route in the family.
 *
 * The case above proves the capability is real on one route. This proves it is on the others: each
 * route is called with the same `page:write` key, and every one of them consults the principal
 * before it reads the body, so an empty body is enough to reach the gate.
 *
 * Each row here was checked by removing that route's `ai:invoke` line and watching this test name
 * fail, so a row that is in the table is a row whose refusal comes from `ai:invoke`.
 *
 * `GET` and `POST /api/tutor/voice-session` are deliberately absent. They ask for `tutor.practice`
 * first (route line 132), no scope in `packages/core/src/publicapi/scopes.ts` maps to it, so a key
 * is refused there before `ai:invoke` is ever consulted: removing either tutor gate leaves this
 * test green. A row that stays green when its gate is removed is a row that proves nothing, and
 * putting one in the table would make the table's claim weaker than it looks.
 */
const FAMILY: Array<{ label: string; path: string; method: 'GET' | 'POST'; load: () => Promise<Route> }> = [
  { label: 'POST /api/ai/ask', path: '/api/ai/ask', method: 'POST', load: async () => (await import('@/server/handlers/ai/ask/route')) as unknown as Route },
  { label: 'POST /api/ai/chat', path: '/api/ai/chat', method: 'POST', load: async () => (await import('@/server/handlers/ai/chat/route')) as unknown as Route },
  { label: 'POST /api/ai/chat/summary', path: '/api/ai/chat/summary', method: 'POST', load: async () => (await import('@/server/handlers/ai/chat/summary/route')) as unknown as Route },
  { label: 'POST /api/ai/feynman/grade', path: '/api/ai/feynman/grade', method: 'POST', load: async () => (await import('@/server/handlers/ai/feynman/grade/route')) as unknown as Route },
  { label: 'POST /api/ai/rubric', path: '/api/ai/rubric', method: 'POST', load: async () => (await import('@/server/handlers/ai/rubric/route')) as unknown as Route },
  { label: 'POST /api/ideas/council', path: '/api/ideas/council', method: 'POST', load: async () => (await import('@/server/handlers/ideas/council/route')) as unknown as Route },
]

describe('every route that spends the AI credit', () => {
  for (const route of FAMILY) {
    it(`refuses the same page:write key on ${route.label}`, async () => {
      const handler = await route.load()
      const fn = route.method === 'GET' ? handler.GET : handler.POST
      const res = await fn!(
        new Request(new URL(route.path, ORIGIN), {
          method: route.method,
          headers: {
            host: 'localhost:3000',
            origin: ORIGIN,
            'content-type': 'application/json',
            ...contentKey.headers,
          },
          body: route.method === 'GET' ? undefined : JSON.stringify({}),
        }),
      )
      expect(res.status, route.label).toBe(403)
      expect(await codeOf(res), route.label).toBe('capability_missing')
    })
  }
})
