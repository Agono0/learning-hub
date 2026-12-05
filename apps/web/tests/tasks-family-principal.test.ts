/**
 * The whole /api/tasks family establishes its caller before it touches a row.
 *
 * Twelve of these handlers shipped with no session read at all: archive, attachments,
 * complete, duplicate, reopen, restore, the task itself, section, tags, bulk, order and
 * paste. Every one of them mutates or reads a person's own task rows. This test calls each
 * exported method with no credentials and expects the refusal, so a new method on any of
 * these routes cannot quietly skip the guard the way the whole family did.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-tasks-family-')), 'api.db')

type Handler = (req: Request, ctx?: unknown) => Promise<Response>

const ROUTES: [string, string][] = [
  ['tasks/[id]', 'PATCH'],
  ['tasks/[id]/archive', 'POST'],
  ['tasks/[id]/attachments', 'POST'],
  ['tasks/[id]/complete', 'POST'],
  ['tasks/[id]/duplicate', 'POST'],
  ['tasks/[id]/reopen', 'POST'],
  ['tasks/[id]/restore', 'POST'],
  ['tasks/[id]/section', 'PUT'],
  ['tasks/[id]/tags', 'PUT'],
  ['tasks/bulk', 'POST'],
  ['tasks/order', 'POST'],
  ['tasks/paste', 'POST'],
]

const ctx = { params: Promise.resolve({ id: '1' }) }

beforeAll(async () => {
  const dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
})

describe('the task family without a principal', () => {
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
      expect(await res.json()).toMatchObject({ code: 'auth_required' })
    })
  }
})
