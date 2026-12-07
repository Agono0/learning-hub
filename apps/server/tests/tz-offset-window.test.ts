/**
 * The headless server takes tzOffset in `Date#getTimezoneOffset()` minutes, and it now takes the
 * window from packages/core instead of declaring `.min(-720).max(840)` in each route.
 *
 * The route is the proof: -780 is UTC+13, which the old window refused (and the route then bucketed
 * the day as UTC), and 840 is the UTC-14 that does not exist, which the old window accepted. So one
 * request of each tells the two windows apart without reaching into the schema.
 */
import { Readable } from 'node:stream'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { describe, expect, it } from 'vitest'
import { habitsRoutes } from '../src/routes/habits'

async function get(path: string) {
  const route = habitsRoutes.find((r) => r.method === 'GET' && r.path === '/habits')!
  const req = Readable.from([]) as unknown as IncomingMessage
  const out: { status: number } = { status: 0 }
  const res = {
    statusCode: 0,
    setHeader() {},
    writeHead(status: number) {
      out.status = status
      return this
    },
    end() {},
  } as unknown as ServerResponse
  try {
    await Promise.resolve(
      (route.handler as (a: IncomingMessage, b: ServerResponse, c: URL) => unknown)(
        req,
        res,
        new URL(`http://localhost${path}`),
      ),
    )
  } catch (error) {
    // The real server maps a thrown ApiError to its status; here the status is the whole answer.
    return (error as { status?: number }).status ?? 500
  }
  return out.status || 200
}

describe('the habits route reads tzOffset through the shared window', () => {
  it('accepts UTC+13 and UTC+14', async () => {
    expect(await get('/habits?tzOffset=-780')).not.toBe(400)
    expect(await get('/habits?tzOffset=-840')).not.toBe(400)
  })

  it('refuses UTC-14, which is not a zone', async () => {
    expect(await get('/habits?tzOffset=840')).toBe(400)
  })
})
