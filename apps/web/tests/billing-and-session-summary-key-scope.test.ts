/**
 * A narrowed key cannot read the workspace's money or its members' sessions.
 *
 * The two families here decided reach from the caller's member seat: a role read for the principal,
 * then the rows for the workspace that seat belongs to. For a session that is exactly right, because
 * the seat IS the session's reach. For an API key the actor is the key's owner, so the seat answers
 * for the owner and the key's own scopes were never consulted: a key minted to read pages could read
 * the plan, the invoices and the renewal date, and could read every member's session counts.
 *
 * Each family closes a different way, and both ways are refusal rather than narrowing:
 *
 *   - The three billing reads go through `resolveBillingWorkspace`, which asks `billing.view` of
 *     every principal (`requireKeyHolds`). Only the `billing:read` and `usage:read` scopes carry it,
 *     so a page key is refused and a billing key still reads.
 *   - The session summary names no capability at all, so `withRoute` refuses any key at the end of
 *     the request (`key_route_ungated`). A key has no business there yet: nothing in the scope
 *     vocabulary describes "see every member's session counts", and inventing one to keep a route
 *     reachable by keys would be the wrong direction.
 *
 * Every request below is real - a minted key row, the real `resolvePrincipal`, the real handler - and
 * each refusal is paired with the same request made by the owner's session, so a route that broke
 * outright could not pass as a route that refused. Remove either gate and the key assertions here go
 * red: the page key would read the invoices, and it would read the session counts.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { createWorkspace } from '@learning-hub/db'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-billing-key-scope-')), 'b.db')

const ORIGIN = 'http://localhost:3000'

type Handler = { GET: (req: Request) => Promise<Response> }

let owner: TestOwner
let records: Handler
let summary: Handler
let subscription: Handler
let sessionSummary: Handler
let workspaceId = ''
/** Reads pages and decks: carries `content.read`, carries no billing capability. */
let pageKey: RestrictedKey
/** Carries `billing.view` through the `billing:read` scope. */
let billingKey: RestrictedKey

const code = async (res: Response) => ((await res.clone().json()) as { code?: string }).code

const asKey = (key: RestrictedKey, path: string) =>
  new Request(`${ORIGIN}${path}`, { headers: key.headers })

beforeAll(async () => {
  owner = await makeTestOwner({ origin: ORIGIN })
  records = await import('@/server/handlers/billing/records/route')
  summary = await import('@/server/handlers/billing/summary/route')
  subscription = await import('@/server/handlers/billing/subscription/route')
  sessionSummary = await import('@/server/handlers/workspaces/session-summary/route')

  // The owner is seated in it, which is what makes the seat checks answer for the key's owner: the
  // finding was never that the seat was wrong, only that it was the whole check.
  workspaceId = createWorkspace({
    name: 'Key scope',
    slug: `key-scope-${process.pid}`,
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId

  pageKey = mintRestrictedKey(owner, { workspaceId, scopes: ['page:read'] })
  billingKey = mintRestrictedKey(owner, { workspaceId, scopes: ['billing:read'] })
})

/** The three billing reads, as a caller would address them. */
const billingReads = () => [
  { name: 'records', handler: records, path: `/api/billing/records?workspaceId=${workspaceId}` },
  { name: 'summary', handler: summary, path: `/api/billing/summary?workspaceId=${workspaceId}` },
  {
    name: 'subscription',
    handler: subscription,
    path: `/api/billing/subscription?workspaceId=${workspaceId}`,
  },
]

describe('the billing reads', () => {
  it('refuses a key that does not hold billing.view', async () => {
    for (const read of billingReads()) {
      const res = await read.handler.GET(asKey(pageKey, read.path))
      expect(res.status, read.name).toBe(403)
      expect(await code(res), read.name).toBe('capability_missing')
    }
  })

  it('admits a key that does, so the route narrows rather than refusing every key', async () => {
    for (const read of billingReads()) {
      const res = await read.handler.GET(asKey(billingKey, read.path))
      expect(res.status, read.name).toBe(200)
    }
  })

  it('still answers the owner session', async () => {
    for (const read of billingReads()) {
      const res = await read.handler.GET(owner.request(read.path))
      expect(res.status, read.name).toBe(200)
    }
  })
})

describe('the workspace session summary', () => {
  const path = () => `/api/workspaces/session-summary?workspaceId=${workspaceId}`

  it('refuses a key, because no capability names that route', async () => {
    for (const key of [pageKey, billingKey]) {
      const res = await sessionSummary.GET(asKey(key, path()))
      expect(res.status).toBe(403)
      // The end-of-request refusal, not a capability one: the handler names nothing, so there is
      // nothing for a key to hold. A later change that narrows this route to a capability instead
      // has to change this line on purpose, and that is the point of asserting the code.
      expect(await code(res)).toBe('key_route_ungated')
    }
  })

  it('still answers the owner session', async () => {
    const res = await sessionSummary.GET(owner.request(path()))
    expect(res.status).toBe(200)
  })
})
