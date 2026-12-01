/**
 * Route suites for handlers that call `requirePrincipal` run as the paired test owner. Add, at the
 * top of the file (vi.mock is hoisted by vitest):
 *
 *   vi.mock('@/lib/auth', async (orig) => (await import('./helpers/owner-auth')).ownerAuth(orig))
 *
 * Every `requirePrincipal` call then goes through the REAL resolver with the owner's session
 * cookie attached, so the actor is genuine; only the cookie is added, never an actor id. The suite
 * sets `process.env.LEARNING_HUB_DB` to a temp file first, like the other route suites. A suite
 * that tests the 401 or 403 paths builds its own requests with `makeTestOwner` instead.
 */
import { makeTestOwner, type TestOwner } from './principal'

export async function ownerAuth(orig: () => Promise<Record<string, unknown>>) {
  const actual = (await orig()) as typeof import('../../src/lib/auth')
  let owner: Promise<TestOwner> | null = null
  return {
    ...actual,
    requirePrincipal: async (
      req: Request,
      opts?: { capability?: string; workspaceId?: string },
    ) => {
      owner ??= makeTestOwner()
      const o = await owner
      const authed = o.request(new URL(req.url).pathname + new URL(req.url).search, {
        method: req.method,
      })
      return actual.requirePrincipal(authed, opts)
    },
  }
}
