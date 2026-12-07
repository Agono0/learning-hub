/**
 * A route answers 4xx only for a cause it can establish, and 500 for anything else (#6599).
 *
 * The league routes wrapped every repo call in a `catch` that answered 400 or 404 with the error's
 * own message, and `focus.ts` classified by matching message text with everything unmatched going to
 * 400. So a closed database or a bug inside a repo reached the caller as `404 league not found`:
 * the person read a refusal of their own request, and the access log showed no incident.
 *
 * The behavioural test closes the database underneath a live route - the most ordinary "unexpected
 * repository failure" there is - and asserts the route no longer answers a 4xx. The unit tests pin
 * the two directions of the helper: a stated cause keeps its status, an unknown one is rethrown so
 * `sendError` answers 500 and logs it.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { Readable } from 'node:stream'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-repo-error-')), 'db.sqlite')

import { getRawDb } from '@learning-hub/db'
import { ApiError } from '../src/http'
import { repoFailure, type KnownCause } from '../src/routes/repo-error'
import { leaguesRoutes } from '../src/routes/leagues'

const CAUSES: readonly KnownCause[] = [
  { match: 'not found', status: 404, code: 'league_not_found' },
]

/** Run one route the way the dispatcher would, and report the status or the thrown error. */
async function call(
  path: string,
  body?: unknown,
): Promise<{ status: number; body: string; thrown?: unknown }> {
  const route = leaguesRoutes.find((r) => r.path === path)!
  const req = Readable.from(body === undefined ? [] : [Buffer.from(JSON.stringify(body))])
  const asReq = req as unknown as IncomingMessage
  asReq.method = route.method
  asReq.headers = { 'content-type': 'application/json' }
  let sent = ''
  let status = 0
  const res = {
    statusCode: 0,
    setHeader() {},
    writeHead(code: number) {
      status = code
      return this
    },
    end(chunk?: string) {
      if (chunk) sent += chunk
    },
  } as unknown as ServerResponse
  try {
    await Promise.resolve(
      (route.handler as (a: IncomingMessage, b: ServerResponse, c: URL) => unknown)(
        asReq,
        res,
        new URL(`http://localhost${path}`),
      ),
    )
    return { status: status || 200, body: sent }
  } catch (thrown) {
    return { status: status || 0, body: sent, thrown }
  }
}

describe('a stated cause keeps its status', () => {
  it('answers 404 for a row the repo says is absent', () => {
    try {
      repoFailure(new Error('league not found: bronze'), CAUSES)
      throw new Error('should have thrown')
    } catch (err) {
      expect(err).toBeInstanceOf(ApiError)
      expect((err as ApiError).status).toBe(404)
      expect((err as ApiError).code).toBe('league_not_found')
    }
  })

  it('rethrows an unknown failure untouched, which is what makes it a 500', () => {
    const unexpected = new Error('database is locked')
    try {
      repoFailure(unexpected, CAUSES)
      throw new Error('should have thrown')
    } catch (err) {
      expect(err).toBe(unexpected)
      expect(err).not.toBeInstanceOf(ApiError)
    }
  })
})

describe('a route does not answer 4xx for a failure it cannot explain', () => {
  it('does not report a closed database as a missing league', async () => {
    getRawDb().close()
    const result = await call('/leagues/points', {
      slug: 'bronze',
      event: { kind: 'reviews', handle: 'someone', count: 1 },
    })
    expect(result.status).not.toBe(404)
    expect(result.status).not.toBe(400)
    expect(result.body).not.toContain('league not found')
  })
})
