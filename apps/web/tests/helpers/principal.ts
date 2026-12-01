/**
 * Test helper (L5): an owner and real credentials for route tests, so handler tests exercise the
 * real `requirePrincipal` instead of stubbing it.
 *
 *   const owner = await makeTestOwner()          // pairs through the real pairing code
 *   owner.request('/api/x', { method: 'POST', body })   // a same-origin request with the cookie
 *   owner.bearer(token)                                  // headers for a key request
 *
 * Set `process.env.LEARNING_HUB_DB` to a temp file BEFORE importing handlers, as the other route
 * suites do. Never import this from application code.
 */
import { initDb, issuePairing, redeemPairing } from '@learning-hub/db'

export interface TestOwner {
  actorId: string
  cookie: string
  /** A same-origin request carrying the owner's session cookie. */
  request(path: string, init?: RequestInit & { json?: unknown }): Request
  /** Headers for an `Authorization: Bearer` request. */
  bearer(token: string): Record<string, string>
}

export async function makeTestOwner(
  opts: { adoptActorId?: string; origin?: string } = {},
): Promise<TestOwner> {
  const db = await initDb({ path: process.env.LEARNING_HUB_DB })
  const issued = issuePairing(
    {
      owner: opts.adoptActorId ? { mode: 'adopt', actorId: opts.adoptActorId } : { mode: 'fresh' },
      issuedVia: 'cli',
    },
    { db },
  )
  const r = redeemPairing({ secret: issued.secret, kind: 'browser', deviceLabel: 'test' }, { db })
  if (!r.ok) throw new Error(`test owner pairing failed: ${r.refusal}`)
  const origin = opts.origin ?? 'http://localhost:3000'
  const host = new URL(origin).host
  const cookie = `lh_session=${encodeURIComponent(r.token)}`
  return {
    actorId: r.actorId,
    cookie,
    request(path, init = {}) {
      const { json, ...rest } = init
      const headers = new Headers(rest.headers)
      headers.set('cookie', cookie)
      headers.set('host', host)
      headers.set('sec-fetch-site', 'same-origin')
      let body = rest.body
      if (json !== undefined) {
        headers.set('content-type', 'application/json')
        body = JSON.stringify(json)
      }
      return new Request(new URL(path, origin), { ...rest, headers, body })
    },
    bearer: (token) => ({ authorization: `Bearer ${token}`, host }),
  }
}
