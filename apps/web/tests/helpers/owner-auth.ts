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

let sharedOwner: Promise<TestOwner> | null = null
const theOwner = () => (sharedOwner ??= makeTestOwner())

/** The paired owner, for building authenticated requests of any method. */
export const testOwner = () => theOwner()

/** The paired owner's actor id, for bodies that must name the acting account. */
export async function testOwnerId(): Promise<string> {
  return (await theOwner()).actorId
}

export async function ownerAuth(orig: () => Promise<Record<string, unknown>>) {
  const actual = (await orig()) as typeof import('../../src/lib/auth')
  // Resolve the owner here, while the factory is still async, so the replacement below can stay
  // synchronous like the real `requirePrincipal`. An async stand-in hands handlers a Promise, and
  // `const { actorId } = requirePrincipal(req)` then reads `undefined`: the actor silently becomes
  // nobody and per-learner rows are written under one id and read under another.
  const o = await theOwner()
  return {
    ...actual,
    requirePrincipal: (
      req: Request,
      opts?: { capability?: string; workspaceId?: string; allowMember?: boolean },
    ) => {
      const authed = o.request(new URL(req.url).pathname + new URL(req.url).search, {
        method: req.method,
      })
      return actual.requirePrincipal(authed, opts)
    },
  }
}
