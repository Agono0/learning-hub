/**
 * The export and notification-log routes take a principal (spec 04, PRM-080).
 *
 * These six dump data: the deck export, the notes archive and CSV, the highlights export, the
 * arena history export, the tasks worklog export and the notification log. An anonymous caller
 * used to get each one. Now: 401 with no cookie, 200 for the paired owner, and the validation
 * refusals (400) still hold once the caller is known, so the 400 coverage survives the 401.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'exportscope-')), 'db.sqlite')

const LOADERS: Record<string, () => Promise<Record<string, unknown>>> = {
  'export/route': () => import('../src/server/handlers/export/route.ts'),
  'notes/export/route': () => import('../src/server/handlers/notes/export/route.ts'),
  'highlights/export/route': () => import('../src/server/handlers/highlights/export/route.ts'),
  'arena/export/route': () => import('../src/server/handlers/arena/export/route.ts'),
  'tasks-worklog/export/route': () =>
    import('../src/server/handlers/tasks-worklog/export/route.ts'),
  'notifications/log/route': () => import('../src/server/handlers/notifications/log/route.ts'),
}

async function call(mod: string, path: string, headers: Record<string, string>) {
  const h = await LOADERS[mod]!()
  const fn = h.GET as
    | ((req: Request, ctx: { params: Promise<Record<string, string>> }) => Promise<Response>)
    | undefined
  if (!fn) throw new Error(`${mod} exports no GET`)
  return fn(
    new Request(`http://localhost:3000${path}`, {
      method: 'GET',
      headers: { host: 'localhost:3000', ...headers },
    }),
    {
      params: Promise.resolve({}),
    },
  )
}

const PATHS: [string, string][] = [
  ['export/route', '/api/export?deckId=1'],
  ['notes/export/route', '/api/notes/export?format=archive'],
  ['highlights/export/route', '/api/highlights/export'],
  ['arena/export/route', '/api/arena/export'],
  ['tasks-worklog/export/route', '/api/tasks-worklog/export'],
  ['notifications/log/route', '/api/notifications/log'],
]

it('the export and log routes refuse an anonymous caller', async () => {
  const failures: string[] = []
  for (const [mod, path] of PATHS) {
    const res = await call(mod, path, {})
    if (res.status !== 401) failures.push(`${path} -> ${res.status}`)
  }
  expect(failures).toEqual([])
})

it('the owner gets them, and a bad query is still a 400', async () => {
  const { makeTestOwner } = await import('./helpers/principal')
  const owner = await makeTestOwner()
  const headers = { cookie: owner.cookie }

  const archive = await call('notes/export/route', '/api/notes/export?format=archive', headers)
  expect(archive.status).toBe(200)

  const log = await call('notifications/log/route', '/api/notifications/log', headers)
  expect(log.status).toBe(200)

  const badFormat = await call('notes/export/route', '/api/notes/export?format=pdf', headers)
  expect(badFormat.status).toBe(400)

  const badDeck = await call('export/route', '/api/export?deckId=notanumber', headers)
  expect(badDeck.status).toBe(400)
})
