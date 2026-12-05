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

// GET vault/log-policy and GET vault/metadata-policy used to be excluded here: they were declared
// public in the core PUBLIC_ROUTES table with a reason saying the security note reads them before
// sign-in. That reason was stale. The only consumers are two authenticated settings pages
// (LogRedactionAudit on /settings/log-redaction, VaultMetadataNote on /settings/vault-metadata),
// nothing pre-auth fetches either, and the handlers already called requirePrincipal - so the
// declaration was removed (2de7e1b9) and both routes are listed like the rest of the family.
// If the security note ever does need these constants before sign-in, it takes a static copy of
// them rather than a public endpoint.
const ROUTES: [string, string][] = [
  ['vault/log-policy', 'GET'],
  ['vault/metadata-policy', 'GET'],
  ['vault/health/marks', 'GET'],
  ['vault/health/marks', 'POST'],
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

describe('the two policy reads are not public', () => {
  it('is absent from the core public table, so it needs a principal like the rest', async () => {
    const core = await import('@learning-hub/core')
    for (const path of ['api/vault/log-policy', 'api/vault/metadata-policy']) {
      expect(core.isPublicRoute(path), `${path} is not declared public`).toBe(false)
      expect(core.PUBLIC_ROUTES[path]).toBeUndefined()
    }
  })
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
