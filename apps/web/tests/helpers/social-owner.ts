/**
 * Test fixture for the social route suites after the owner-identity change (L9, Option A).
 *
 * An install has one owner, and `requirePrincipal` is the only thing that says who is calling:
 * `callerOf` reads the handle from `online_identity` for that owner and refuses any other handle
 * with 403. A scenario with several people therefore keeps the API calls for the person at this
 * install and seeds everybody else's rows straight into the repos, the way a later peer/sync path
 * will deliver them.
 *
 *   const me = await socialOwner('ann')                  // the person at this install
 *   me.post({ action: 'profile', alias: 'ann', ... })    // alias is written to the owner's handle
 *   me.claim({ action: 'profile', alias: 'bob', ... })   // a claimed handle: expect 403
 *   me.get()                                             // GET as the owner
 *   const zed = me.actingAs('zed')                       // the person here is zed for this block
 *   saveTutorProfile({ alias: 'ann', ... })              // the counterpart, seeded in the repo
 *
 * Set `process.env.LEARNING_HUB_DB` to a temp file before importing handlers, as the other route
 * suites do, and mock `@/lib/auth` with `./owner-auth` so requests carry the owner's session.
 * Never import this from application code.
 */
import { updateOnlineIdentity } from '@learning-hub/db'
import { testOwner } from './owner-auth'
import type { TestOwner } from './principal'

export interface SocialOwner {
  actorId: string
  /** The handle this view acts with. */
  readonly alias: string
  /** A view of the same owner acting with another handle. */
  actingAs(handle: string): SocialOwner
  /** A JSON POST as this handle; an `alias` in the body is written to it. */
  post(body: Record<string, unknown>): Request
  /** A JSON POST that keeps the body's own `alias`, for the refused-claim cases. */
  claim(body: Record<string, unknown>): Request
  /** A GET as this handle; `query` is appended as extra parameters. */
  get(query?: string): Request
  /** A request built by the owner helper, for other methods and paths. */
  request(path: string, init?: RequestInit & { json?: unknown }): Request
}

function json(body: unknown): Request {
  return new Request('http://x/api', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify(body),
  })
}

function view(owner: TestOwner, handle: string): SocialOwner {
  const act = () => {
    updateOnlineIdentity({ alias: handle })
  }
  return {
    actorId: owner.actorId,
    alias: handle,
    actingAs: (next) => view(owner, next),
    post: (body) => {
      act()
      return json({ ...body, alias: handle })
    },
    claim: (body) => {
      act()
      return json(body)
    },
    get: (query = '') => {
      act()
      const params = [`alias=${encodeURIComponent(handle)}`]
      if (query) params.push(query)
      return new Request(`http://x/api?${params.join('&')}`)
    },
    request: (path, init) => {
      act()
      return owner.request(path, init)
    },
  }
}

export async function socialOwner(handle: string): Promise<SocialOwner> {
  const owner = await testOwner()
  return view(owner, handle)
}
