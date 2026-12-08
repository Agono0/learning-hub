/**
 * A key that reaches a route which acts on a session is refused as needing a session.
 *
 * These routes do not bound a key with a catalog capability - no capability stands for session
 * management - so the credential itself is the gate, and the code a key gets back says so. The
 * answer used to read `capability_missing`, which told a caller its key lacked a permission it could
 * be given, when what the route needs is a session. Each route is driven with a real owner-minted
 * key here, so a route that stops refusing one, or refuses it under the old code, fails.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-auth-session-key-')), 't.db')

const ORIGIN = 'http://localhost:3000'

type Handler = (req: Request, ctx?: unknown) => Promise<Response>

/** Every route in the change, with the methods that hold the session gate. */
const ROUTES: { module: string; path: string; methods: string[] }[] = [
  {
    module: 'auth/session-region/confirm',
    path: '/api/auth/session-region/confirm',
    methods: ['POST'],
  },
  { module: 'auth/session-region', path: '/api/auth/session-region', methods: ['GET', 'POST'] },
  { module: 'auth/sessions/persistent', path: '/api/auth/sessions/persistent', methods: ['POST'] },
  {
    module: 'auth/sessions/revoke-others',
    path: '/api/auth/sessions/revoke-others',
    methods: ['POST'],
  },
  { module: 'auth/sessions/revoke', path: '/api/auth/sessions/revoke', methods: ['POST'] },
  { module: 'auth/sessions', path: '/api/auth/sessions', methods: ['GET', 'POST'] },
  { module: 'auth/sessions/touch', path: '/api/auth/sessions/touch', methods: ['POST'] },
  { module: 'auth/step-up', path: '/api/auth/step-up', methods: ['GET', 'POST'] },
]

const code = async (res: Response) => ((await res.clone().json()) as { code?: string }).code

const asKey = (
  headers: Record<string, string>,
  path: string,
  init: { method?: string; body?: unknown } = {},
) =>
  new Request(new URL(path, ORIGIN), {
    method: init.method ?? 'GET',
    headers: { ...headers, 'content-type': 'application/json' },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  })

let key: { headers: Record<string, string> } | null = null

async function ownerKey(): Promise<{ headers: Record<string, string> }> {
  if (key) return key
  const { makeTestOwner } = await import('./helpers/principal')
  const { mintRestrictedKey } = await import('./helpers/restricted-principal')
  const owner = await makeTestOwner()
  // `page:write` carries the content capabilities, so the refusal below is the session rule and not
  // a capability this key happens to lack.
  key = mintRestrictedKey(owner, { scopes: ['page:write'], origin: ORIGIN })
  return key
}

describe('a key on a route that acts on a session', () => {
  it.each(ROUTES)('$path refuses it as needing a session', async ({ module, path, methods }) => {
    const headers = (await ownerKey()).headers
    const mod = (await import(`@/server/handlers/${module}/route`)) as Record<string, Handler>
    for (const method of methods) {
      const handler = mod[method]
      expect(handler, `${method} ${path} is exported`).toBeTypeOf('function')
      const res = await handler!(asKey(headers, path, method === 'GET' ? {} : { method, body: {} }))
      expect(res.status, `${method} ${path} as a key`).toBe(403)
      expect(await code(res), `${method} ${path} as a key`).toBe('session_required')
    }
  })
})
