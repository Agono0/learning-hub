/**
 * Stand-ins for the database-backed modules that `@/lib/api` imports at load time, so a handler's
 * own logic (capability, parsing, status codes, what it hands the repo) can be tested without the
 * native SQLite driver. Use from a test file:
 *
 *   vi.mock('@learning-hub/db/repos/invites', () => invitesStub())
 *   vi.mock('@learning-hub/db/repos/principals', () => principalsStub())
 *   vi.mock('@learning-hub/db/review-service', () => reviewServiceStub())
 *   vi.mock('@/lib/auth', () => authStub)
 *
 * `@/lib/api` itself stays real, so `withRoute` and `readJson` behave as shipped. What these tests
 * cannot see: SQL, migrations, the real session check. The suites that use the real database
 * (for example account-deletion-api.test.ts) own those.
 */
import { vi } from 'vitest'

export const invitesStub = () => ({
  NoSeatError: class NoSeatError extends Error {},
  RateLimitedError: class RateLimitedError extends Error {},
})
export const principalsStub = () => ({
  EmailTakenError: class EmailTakenError extends Error {},
  HandleTakenError: class HandleTakenError extends Error {},
  MergeRefusedError: class MergeRefusedError extends Error {},
})
export const reviewServiceStub = () => ({
  CardNotFoundError: class CardNotFoundError extends Error {},
  ValidationError: class ValidationError extends Error {
    code?: string
  },
})

/** The spy a test reads to see which capability each route asked for. */
export const requirePrincipal = vi.fn((_req: Request, _opts?: { capability?: string }) => ({
  actorId: 'test-actor',
}))
export const authStub = { requirePrincipal }

export const get = (path: string, init: RequestInit = {}) =>
  new Request(`http://localhost${path}`, init)
export const post = (path: string, body: unknown, raw = false) =>
  new Request(`http://localhost${path}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: raw ? (body as string) : JSON.stringify(body),
  })
