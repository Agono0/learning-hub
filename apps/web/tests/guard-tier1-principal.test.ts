/**
 * Principal guard for the high-risk handlers (PRM-001): each one answers 401 to an anonymous
 * caller and does not refuse the owner. Calendar feed writes also refuse private and loopback
 * addresses before anything is stored or fetched.
 */
import { beforeAll, describe, expect, it } from 'vitest'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { makeTestOwner, type TestOwner } from './helpers/principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-guard1-')), 'guard.db')

type Handler = (req: Request) => Promise<Response>
type Mod = Record<string, Handler>

const ROUTES: Array<[string, () => Promise<Mod>, string[]]> = [
  [
    'backup',
    () => import('../src/server/handlers/backup/route') as unknown as unknown as Promise<Mod>,
    ['GET', 'POST'],
  ],
  [
    'settings',
    () => import('../src/server/handlers/settings/route') as unknown as unknown as Promise<Mod>,
    ['GET', 'PUT'],
  ],
  [
    'calendar-feeds',
    () =>
      import('../src/server/handlers/calendar-feeds/route') as unknown as unknown as Promise<Mod>,
    ['GET', 'POST', 'PATCH', 'DELETE'],
  ],
  [
    'calendar-feeds/refresh',
    () =>
      import('../src/server/handlers/calendar-feeds/refresh/route') as unknown as unknown as Promise<Mod>,
    ['POST'],
  ],
  [
    'push',
    () => import('../src/server/handlers/push/route') as unknown as unknown as Promise<Mod>,
    ['GET', 'POST', 'DELETE'],
  ],
  [
    'online/identity',
    () =>
      import('../src/server/handlers/online/identity/route') as unknown as unknown as Promise<Mod>,
    ['GET', 'POST'],
  ],
  [
    'online/buddies',
    () =>
      import('../src/server/handlers/online/buddies/route') as unknown as unknown as Promise<Mod>,
    ['GET', 'POST'],
  ],
  [
    'social/leaderboard',
    () =>
      import('../src/server/handlers/social/leaderboard/route') as unknown as unknown as Promise<Mod>,
    ['GET', 'POST', 'DELETE'],
  ],
  [
    'social/leaderboard/sync',
    () =>
      import('../src/server/handlers/social/leaderboard/sync/route') as unknown as unknown as Promise<Mod>,
    ['POST'],
  ],
  [
    'leagues/remote',
    () =>
      import('../src/server/handlers/leagues/remote/route') as unknown as unknown as Promise<Mod>,
    ['GET', 'POST'],
  ],
  [
    'anki/connect',
    () => import('../src/server/handlers/anki/connect/route') as unknown as unknown as Promise<Mod>,
    ['GET', 'POST'],
  ],
  [
    'notes/import',
    () => import('../src/server/handlers/notes/import/route') as unknown as unknown as Promise<Mod>,
    ['GET', 'POST'],
  ],
  [
    'notes/import/mappings',
    () =>
      import('../src/server/handlers/notes/import/mappings/route') as unknown as unknown as Promise<Mod>,
    ['GET', 'POST'],
  ],
  [
    'embeddings/index',
    () =>
      import('../src/server/handlers/embeddings/index/route') as unknown as unknown as Promise<Mod>,
    ['GET', 'POST'],
  ],
  [
    'capture/rules',
    () =>
      import('../src/server/handlers/capture/rules/route') as unknown as unknown as Promise<Mod>,
    ['GET', 'POST'],
  ],
]

let owner: TestOwner
beforeAll(async () => {
  owner = await makeTestOwner()
})

describe('guarded handlers require a principal', () => {
  for (const [path, load, methods] of ROUTES) {
    for (const method of methods) {
      it(`${method} /api/${path}: anonymous gets 401, the owner is not refused`, async () => {
        const mod = await load()
        const handler = mod[method]
        if (!handler) return
        const url = `http://localhost/api/${path}`
        const init: RequestInit = {
          method,
          ...(method === 'GET'
            ? {}
            : { headers: { 'content-type': 'application/json' }, body: '{}' }),
        }
        const anon = await handler(new Request(url, init))
        expect(anon.status).toBe(401)
        const own = await handler(owner.request(`/api/${path}`, init))
        expect([401, 403]).not.toContain(own.status)
      })
    }
  }
})

describe('calendar feed addresses', () => {
  it.each([
    'https://127.0.0.1/feed.ics',
    'https://localhost/feed.ics',
    'https://10.0.0.5/feed.ics',
    'https://192.168.1.2/feed.ics',
    'https://169.254.169.254/latest',
    'https://user:pw@example.com/feed.ics',
  ])('refuses %s with 422 and stores nothing', async (url) => {
    const feeds = (await import('../src/server/handlers/calendar-feeds/route')) as Mod
    const res = await feeds.POST!(
      owner.request('/api/calendar-feeds', { method: 'POST', json: { name: 'x', url } }),
    )
    expect(res.status).toBe(422)
    const list = (await (await feeds.GET!(owner.request('/api/calendar-feeds'))).json()) as {
      feeds: unknown[]
    }
    expect(list.feeds).toHaveLength(0)
  })
})
