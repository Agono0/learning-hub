/**
 * The whole /api/pages family establishes its caller before it touches a row.
 *
 * All 77 handlers on these 54 routes shipped with no session read: the page itself, blocks,
 * comments, permissions, guests, link access, access requests, history, graph reports,
 * suggestions, threads, mentions and the rest. Every one of them reads or mutates a
 * workspace's pages. The pages root and the retention pair reach identity through a shared
 * helper (`pageScope`, `identify`) rather than inline; both still refuse before any work.
 * This test calls each exported method with no credentials and expects the refusal, so a
 * new method on any of these routes cannot quietly skip the guard the way the family did.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-pages-family-')), 'api.db')

type Handler = (req: Request, ctx?: unknown) => Promise<Response>

const ROUTES: [string, string][] = [
  ['pages', 'GET'],
  ['pages', 'POST'],
  ['pages/[id]', 'DELETE'],
  ['pages/[id]', 'GET'],
  ['pages/[id]', 'PATCH'],
  ['pages/[id]/access-requests', 'GET'],
  ['pages/[id]/access-requests', 'POST'],
  ['pages/[id]/access-requests/[requestId]/decide', 'POST'],
  ['pages/[id]/anchors', 'GET'],
  ['pages/[id]/apply-template', 'POST'],
  ['pages/[id]/archive', 'POST'],
  ['pages/[id]/audit', 'GET'],
  ['pages/[id]/blocks', 'GET'],
  ['pages/[id]/blocks', 'PATCH'],
  ['pages/[id]/blocks', 'POST'],
  ['pages/[id]/comments', 'GET'],
  ['pages/[id]/comments', 'POST'],
  ['pages/[id]/grants', 'DELETE'],
  ['pages/[id]/grants', 'POST'],
  ['pages/[id]/graph', 'GET'],
  ['pages/[id]/guests', 'GET'],
  ['pages/[id]/guests', 'POST'],
  ['pages/[id]/guests/[guestId]', 'DELETE'],
  ['pages/[id]/guests/[guestId]/resend', 'POST'],
  ['pages/[id]/history', 'GET'],
  ['pages/[id]/history/[version]', 'GET'],
  ['pages/[id]/history/[version]/export', 'GET'],
  ['pages/[id]/history/[version]/pin', 'DELETE'],
  ['pages/[id]/history/[version]/pin', 'POST'],
  ['pages/[id]/history/[version]/restore', 'POST'],
  ['pages/[id]/history/diff', 'GET'],
  ['pages/[id]/history/repair', 'POST'],
  ['pages/[id]/history/retention', 'GET'],
  ['pages/[id]/history/retention', 'POST'],
  ['pages/[id]/link-access', 'GET'],
  ['pages/[id]/link-access', 'POST'],
  ['pages/[id]/link-access/revoke', 'POST'],
  ['pages/[id]/link-annotations', 'GET'],
  ['pages/[id]/link-annotations', 'PATCH'],
  ['pages/[id]/links', 'GET'],
  ['pages/[id]/mentions', 'GET'],
  ['pages/[id]/mentions', 'POST'],
  ['pages/[id]/mentions/scan', 'POST'],
  ['pages/[id]/move', 'POST'],
  ['pages/[id]/permissions', 'GET'],
  ['pages/[id]/permissions', 'POST'],
  ['pages/[id]/restore', 'POST'],
  ['pages/[id]/slug', 'GET'],
  ['pages/[id]/slug', 'PUT'],
  ['pages/[id]/suggestions', 'GET'],
  ['pages/[id]/suggestions', 'POST'],
  ['pages/[id]/suggestions/[suggestionId]/accept', 'POST'],
  ['pages/[id]/suggestions/[suggestionId]/reject', 'POST'],
  ['pages/[id]/threads', 'POST'],
  ['pages/daily', 'GET'],
  ['pages/daily', 'POST'],
  ['pages/daily/template', 'GET'],
  ['pages/daily/template', 'PUT'],
  ['pages/graph', 'GET'],
  ['pages/graph/bridges', 'GET'],
  ['pages/graph/broken-links', 'GET'],
  ['pages/graph/common', 'GET'],
  ['pages/graph/common', 'POST'],
  ['pages/graph/export', 'GET'],
  ['pages/graph/insights', 'GET'],
  ['pages/graph/metrics', 'GET'],
  ['pages/graph/orphans', 'GET'],
  ['pages/graph/pairs', 'GET'],
  ['pages/graph/path', 'GET'],
  ['pages/graph/syntheses', 'GET'],
  ['pages/graph/syntheses', 'POST'],
  ['pages/learning-path', 'GET'],
  ['pages/learning-path', 'POST'],
  ['pages/learning-path/bottlenecks', 'GET'],
  ['pages/new-settings', 'GET'],
  ['pages/new-settings', 'PUT'],
  ['pages/slugs', 'GET'],
  ['pages/trash', 'GET'],
  ['pages/trash', 'POST'],
  ['pages/trash', 'DELETE'],
]

const PARAMS = { guestId: '1', id: '1', requestId: '1', suggestionId: '1', version: '1' }
const ctx = { params: Promise.resolve(PARAMS) }

function concrete(path: string): string {
  return path.replace(
    /\[([A-Za-z]+)\]/g,
    (_all, name: string) => (PARAMS as Record<string, string>)[name],
  )
}

beforeAll(async () => {
  const dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
})

describe('the pages family without a principal', () => {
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
      expect(await res.json()).toMatchObject({ code: 'auth_required' })
    })
  }
})
