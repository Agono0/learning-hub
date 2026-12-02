/**
 * Every /api/social method establishes its caller before it touches a row.
 *
 * These handlers never mention `requirePrincipal` themselves: identity arrives through
 * `@/server/social/identity` (`callerAlias`, `bindCaller`, `withSessionAlias`), which resolves the
 * principal and refuses with 401 when there is none. That is why a search for the guard in the
 * route files found nothing here, and why this test asks the handlers instead: a method that
 * answers anything but 401 with no credentials is a hole, whatever its imports say.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-social-family-')), 'api.db')

type Handler = (req: Request, ctx?: unknown) => Promise<Response>

const ROUTES: [string, string][] = [
  ['social/buddies', 'GET'],
  ['social/buddies', 'POST'],
  ['social/community-items', 'GET'],
  ['social/community-items', 'POST'],
  ['social/copyright', 'GET'],
  ['social/copyright', 'POST'],
  ['social/duels', 'GET'],
  ['social/duels', 'POST'],
  ['social/enforcement', 'GET'],
  ['social/enforcement', 'POST'],
  ['social/group-messages', 'GET'],
  ['social/group-messages', 'POST'],
  ['social/guild-invites', 'GET'],
  ['social/guild-invites', 'POST'],
  ['social/guild-leaving', 'GET'],
  ['social/guild-leaving', 'POST'],
  ['social/guild-reports', 'GET'],
  ['social/guild-reports', 'POST'],
  ['social/guild-requests', 'GET'],
  ['social/guild-requests', 'POST'],
  ['social/guild-roles', 'GET'],
  ['social/guild-roles', 'POST'],
  ['social/guild-waitlist', 'GET'],
  ['social/guild-waitlist', 'POST'],
  ['social/guilds', 'GET'],
  ['social/guilds', 'POST'],
  ['social/leaderboard', 'DELETE'],
  ['social/leaderboard', 'GET'],
  ['social/leaderboard', 'POST'],
  ['social/leaderboard/sync', 'POST'],
  ['social/limits', 'GET'],
  ['social/limits', 'POST'],
  ['social/moderation-log', 'GET'],
  ['social/moderation-log', 'POST'],
  ['social/presence', 'GET'],
  ['social/presence', 'POST'],
  ['social/reports', 'GET'],
  ['social/reports', 'POST'],
  ['social/room-codes', 'GET'],
  ['social/room-codes', 'POST'],
  ['social/safeguarding', 'GET'],
  ['social/safeguarding', 'POST'],
  ['social/seasons', 'GET'],
  ['social/seasons', 'POST'],
  ['social/shared-decks', 'GET'],
  ['social/shared-decks', 'POST'],
  ['social/tutor-attendance', 'GET'],
  ['social/tutor-attendance', 'POST'],
  ['social/tutor-negotiation', 'GET'],
  ['social/tutor-negotiation', 'POST'],
  ['social/tutor-requests', 'GET'],
  ['social/tutor-requests', 'POST'],
  ['social/tutor-sessions', 'GET'],
  ['social/tutor-sessions', 'POST'],
  ['social/tutors', 'GET'],
  ['social/tutors', 'POST'],
]

const ctx = { params: Promise.resolve({ id: '1' }) }

beforeAll(async () => {
  const dbm = await import('@learning-hub/db')
  await dbm.initDb({ path: process.env.LEARNING_HUB_DB })
})

describe('the social family without a principal', () => {
  for (const [path, method] of ROUTES) {
    it(`${method} /api/${path} refuses an unauthenticated caller`, async () => {
      const mod = (await import(`@/server/handlers/${path}/route`)) as unknown as Record<
        string,
        Handler | undefined
      >
      const handler = mod[method]
      expect(handler, `${path} exports ${method}`).toBeTypeOf('function')
      const req = new Request(`http://localhost:3000/api/${path}`, {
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
      // Two refusal envelopes in this family: `withRoute`'s `{ code: 'auth_required' }` and the
      // social write guard's `{ ok: false, error }`. The status is what this test is about; the
      // body only has to be a refusal rather than a result.
      const body = (await res.json()) as { code?: string; ok?: boolean }
      expect(body.code === 'auth_required' || body.ok === false, JSON.stringify(body)).toBe(true)
    })
  }
})
