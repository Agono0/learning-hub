/**
 * Every /api/databases method establishes its caller before it touches a row.
 *
 * Run against unchanged code first: the pairs this test fails are the routes that answered an
 * unidentified caller. Anything but 401 with no credentials is a hole.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-databases-family-')), 'api.db')

type Handler = (req: Request, ctx?: unknown) => Promise<Response>

const ROUTES: [string, string][] = [
  ['databases', 'GET'],
  ['databases', 'POST'],
  ['databases/[id]', 'GET'],
  ['databases/[id]', 'PATCH'],
  ['databases/[id]/bulk', 'GET'],
  ['databases/[id]/bulk', 'POST'],
  ['databases/[id]/calendar', 'POST'],
  ['databases/[id]/cells', 'POST'],
  ['databases/[id]/chart', 'POST'],
  ['databases/[id]/export', 'GET'],
  ['databases/[id]/export-audit', 'GET'],
  ['databases/[id]/import', 'POST'],
  ['databases/[id]/import/mappings', 'GET'],
  ['databases/[id]/import/mappings', 'POST'],
  ['databases/[id]/import/markdown', 'POST'],
  ['databases/[id]/import/rollback', 'GET'],
  ['databases/[id]/import/rollback', 'POST'],
  ['databases/[id]/properties', 'POST'],
  ['databases/[id]/query', 'POST'],
  ['databases/[id]/rows', 'GET'],
  ['databases/[id]/rows', 'POST'],
  ['databases/[id]/rows/[rowId]', 'DELETE'],
  ['databases/[id]/rows/[rowId]', 'PATCH'],
  ['databases/[id]/timeline', 'POST'],
  ['databases/[id]/views', 'POST'],
  ['databases/import', 'POST'],
]

const PARAMS: Record<string, string> = { id: '1', rowId: '1' }
const ctx = { params: Promise.resolve(PARAMS) }

function concrete(path: string): string {
  return path.replace(/\[([A-Za-z]+)\]/g, (_all, name: string) => PARAMS[name])
}

beforeAll(async () => {
  const dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
})

describe('the databases family without a principal', () => {
  for (const [path, method] of ROUTES) {
    it(`${method} /api/${path} refuses an unauthenticated caller`, async () => {
      const mod = (await import(`@/server/handlers/${path}/route`)) as unknown as Record<
        string,
        Handler | undefined
      >
      const handler = mod[method]
      expect(handler, `${path} exports ${method}`).toBeTypeOf('function')
      const req = new Request(`http://localhost:3000/api/${concrete(path)}`, {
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
