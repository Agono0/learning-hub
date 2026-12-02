/**
 * Every /api/vault method establishes its caller before it touches a secret.
 *
 * Run against unchanged code first: the pairs this test fails are the routes that answered an
 * unidentified caller. Anything but 401 with no credentials is a hole, and on this tree it is a
 * hole in front of the user's secrets.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-vault-family-')), 'api.db')

type Handler = (req: Request, ctx?: unknown) => Promise<Response>

// Four pairs are left out on purpose, as gaps rather than as public routes:
//   GET+POST vault/health/marks - the POST writes a health group under a workspaceId taken from the
//     body with no session behind it, and its own test calls the handler anonymously, so guarding
//     it changes what that test asserts. A write keyed by a body's workspaceId needs its owner's
//     decision, not mine.
//   GET vault/log-policy, GET vault/metadata-policy - static policy constants with no user data,
//     and existing tests call both anonymously. Whether a security note is readable before sign-in
//     is a product decision; it is not defaulted to public here, it is reported.
const ROUTES: [string, string][] = [
  ['vault/canvases', 'GET'],
  ['vault/canvases', 'POST'],
  ['vault/canvases/[id]', 'DELETE'],
  ['vault/canvases/[id]', 'GET'],
  ['vault/canvases/[id]', 'PATCH'],
  ['vault/canvases/[id]/export', 'GET'],
  ['vault/canvases/import', 'POST'],
  ['vault/export', 'GET'],
  ['vault/files', 'GET'],
  ['vault/files', 'POST'],
  ['vault/files/[id]', 'DELETE'],
  ['vault/files/[id]', 'GET'],
  ['vault/files/[id]', 'PATCH'],
  ['vault/import', 'POST'],
  ['vault/runs', 'GET'],
  ['vault/runs/[id]', 'DELETE'],
]

const ctx = { params: Promise.resolve({ id: '1' }) }

beforeAll(async () => {
  const dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
})

describe('the vault family without a principal', () => {
  for (const [path, method] of ROUTES) {
    it(`${method} /api/${path} refuses an unauthenticated caller`, async () => {
      const mod = (await import(`@/server/handlers/${path}/route`)) as unknown as Record<
        string,
        Handler | undefined
      >
      const handler = mod[method]
      expect(handler, `${path} exports ${method}`).toBeTypeOf('function')
      const req = new Request(`http://localhost:3000/api/${path.replace('[id]', '1')}`, {
        method,
        headers: {
          host: 'localhost:3000',
          'sec-fetch-site': 'same-origin',
          'content-type': 'application/json',
        },
        body: method === 'GET' || method === 'DELETE' ? undefined : JSON.stringify({}),
      })
      const res = await handler!(req, ctx)
      expect(res.status).toBe(401)
      const b = (await res.json()) as { code?: string; ok?: boolean }
      expect(b.code === 'auth_required' || b.ok === false, JSON.stringify(b)).toBe(true)
    })
  }
})
