/**
 * Every /api/audio/* handler takes a principal as its first statement (spec 04, PRM-080).
 *
 * The list below is the audio route inventory at the time of writing: if a new route.ts appears
 * under handlers/audio, the first test fails until it is added here and guarded.
 */
import { mkdtempSync, readdirSync, statSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'audioscope-')), 'db.sqlite')

type Handler = (req: Request, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>

const ROUTES: Record<string, { methods: string[]; load: () => Promise<Record<string, unknown>> }> =
  {
    'circadian/commute': {
      methods: ['GET', 'POST'],
      load: () => import('../src/server/handlers/audio/circadian/commute/route'),
    },
    digest: { methods: ['GET'], load: () => import('../src/server/handlers/audio/digest/route') },
    grade: { methods: ['POST'], load: () => import('../src/server/handlers/audio/grade/route') },
    'tmr/cues': {
      methods: ['GET', 'POST'],
      load: () => import('../src/server/handlers/audio/tmr/cues/route'),
    },
  }

function routeDirs(dir: string, prefix = ''): string[] {
  const out: string[] = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) out.push(...routeDirs(full, `${prefix}${name}/`))
    else if (name === 'route.ts') out.push(prefix.replace(/\/$/, ''))
  }
  return out
}

describe('audio routes need a principal', () => {
  it('lists every audio route', () => {
    const found = routeDirs(join(__dirname, '../src/server/handlers/audio')).sort()
    expect(found).toEqual(Object.keys(ROUTES).sort())
  })

  let cookie = ''
  beforeAll(async () => {
    const { makeTestOwner } = await import('./helpers/principal')
    cookie = (await makeTestOwner()).cookie
  })

  const call = async (name: string, method: string, headers: Record<string, string>) => {
    const h = (await ROUTES[name]!.load())[method] as Handler
    const init: RequestInit = { method, headers: { host: 'localhost:3000', ...headers } }
    if (method !== 'GET') {
      init.body = '{}'
      ;(init.headers as Record<string, string>)['content-type'] = 'application/json'
    }
    return h(new Request('http://localhost:3000/api/audio/x', init), {
      params: Promise.resolve({}),
    })
  }

  for (const [name, { methods }] of Object.entries(ROUTES)) {
    for (const method of methods) {
      it(`${method} /api/audio/${name}: 401 with no session, past the guard with one`, async () => {
        expect((await call(name, method, {})).status).toBe(401)
        const res = await call(name, method, { cookie, origin: 'http://localhost:3000' })
        expect(res.status).not.toBe(401)
      })
    }
  }

  it('POST /api/audio/grade still answers 400 on a bad body with a session', async () => {
    const res = await call('grade', 'POST', { cookie, origin: 'http://localhost:3000' })
    expect(res.status).toBe(400)
  })
})
