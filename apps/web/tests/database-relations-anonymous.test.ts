/**
 * LH-AUTH: databases/[id]/relations asks who is calling before it judges a single parameter.
 *
 * GET, POST and PUT used to parse the query or body first, so an anonymous caller got a 400 that
 * named the missing parameters instead of a 401. The principal check now runs first on all three.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-rel-anon-')), 'db.sqlite')

const ctx = { params: Promise.resolve({ id: 'db-1' }) }
const url = 'http://localhost/api/databases/db-1/relations'

it.each(['GET', 'POST', 'PUT'] as const)(
  '%s answers 401 to an anonymous caller, not 400',
  async (method) => {
    const route = await import('@/server/handlers/databases/[id]/relations/route')
    const res = await route[method](
      new Request(url, {
        method,
        headers: method === 'GET' ? {} : { 'content-type': 'application/json' },
        body: method === 'GET' ? undefined : JSON.stringify({ nonsense: true }),
      }),
      ctx,
    )
    expect(res.status).toBe(401)
  },
)
