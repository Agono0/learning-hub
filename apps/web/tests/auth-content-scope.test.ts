/**
 * Install-wide content routes take a principal (spec 04, PRM-080).
 *
 * These routes have no owner column to scope by yet, so they cannot be split per workspace. They
 * can refuse a caller with no principal, which is what this file proves: 401 with no cookie, and
 * with the paired owner the guard lets the request through (never 401). A request the route
 * rejects on validation still answers 400 with a session; the scoping gap is stated in the PR.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'contentscope-')), 'db.sqlite')

type Handler = (req: Request, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>
const LOAD: Record<string, () => Promise<Record<string, unknown>>> = {
  'arena/history/route': () => import('../src/server/handlers/arena/history/route'),
  'arena/route': () => import('../src/server/handlers/arena/route'),
  'audio/circadian/commute/route': () =>
    import('../src/server/handlers/audio/circadian/commute/route'),
  'audio/digest/route': () => import('../src/server/handlers/audio/digest/route'),
  'audio/tmr/cues/route': () => import('../src/server/handlers/audio/tmr/cues/route'),
  'highlights/route': () => import('../src/server/handlers/highlights/route'),
  'highlights/search/route': () => import('../src/server/handlers/highlights/search/route'),
  'ideas/resurface/route': () => import('../src/server/handlers/ideas/resurface/route'),
  'ideas/route': () => import('../src/server/handlers/ideas/route'),
  'reading/route': () => import('../src/server/handlers/reading/route'),
  'tasks/route': () => import('../src/server/handlers/tasks/route'),
}

const CASES: [string, string, string, unknown][] = [
  ['arena/route', 'GET', '/api/arena', undefined],
  ['arena/route', 'POST', '/api/arena', {}],
  ['arena/history/route', 'GET', '/api/arena/history', undefined],
  ['audio/digest/route', 'GET', '/api/audio/digest', undefined],
  ['audio/circadian/commute/route', 'GET', '/api/audio/circadian/commute', undefined],
  ['audio/circadian/commute/route', 'POST', '/api/audio/circadian/commute', {}],
  ['audio/tmr/cues/route', 'GET', '/api/audio/tmr/cues', undefined],
  ['audio/tmr/cues/route', 'POST', '/api/audio/tmr/cues', {}],
  ['tasks/route', 'GET', '/api/tasks', undefined],
  ['tasks/route', 'POST', '/api/tasks', {}],
  ['highlights/route', 'GET', '/api/highlights', undefined],
  ['highlights/search/route', 'GET', '/api/highlights/search?q=x', undefined],
  ['ideas/route', 'GET', '/api/ideas', undefined],
  ['ideas/route', 'POST', '/api/ideas', {}],
  ['ideas/resurface/route', 'GET', '/api/ideas/resurface', undefined],
  ['reading/route', 'GET', '/api/reading', undefined],
  ['reading/route', 'POST', '/api/reading', {}],
  ['reading/route', 'DELETE', '/api/reading', undefined],
]

async function call(
  mod: string,
  method: string,
  path: string,
  headers: Record<string, string>,
  body: unknown,
) {
  const h = (await LOAD[mod]!())[method] as Handler
  const init: RequestInit = { method, headers: { host: 'localhost:3000', ...headers } }
  if (body !== undefined) {
    init.body = JSON.stringify(body)
    ;(init.headers as Record<string, string>)['content-type'] = 'application/json'
  }
  return h(new Request(`http://localhost:3000${path}`, init), {
    params: Promise.resolve({ id: '1' }),
  })
}

describe('content routes need a principal', () => {
  let cookie = ''
  beforeAll(async () => {
    const { makeTestOwner } = await import('./helpers/principal')
    cookie = (await makeTestOwner()).cookie
  })
  for (const [mod, method, path, body] of CASES) {
    it(`${method} ${path}: 401 with no session, past the guard with one`, async () => {
      const anon = await call(mod, method, path, {}, body)
      expect(anon.status).toBe(401)
      const withSession = await call(
        mod,
        method,
        path,
        { cookie, origin: 'http://localhost:3000' },
        body,
      )
      expect(withSession.status).not.toBe(401)
    })
  }
})
