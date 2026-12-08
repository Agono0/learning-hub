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
// Registers the migration list before anything here opens a database. This helper imports the
// `client` subpath, which no longer carries the migrations itself, so a fresh database opened
// through it throws the registry error (#6750). The side-effect import rather than the package
// entry point on purpose: the barrel would put 462 modules back into the type closure of the 736
// test files that import this helper.
import '@learning-hub/db/migrations'
import { getDb } from '@learning-hub/db/client'
import { issueDevicePairing, issuePairing, redeemPairing } from '@learning-hub/db/repos/owner-auth'
import { getOwnerActorId } from '@learning-hub/db/repos/owner-auth'
import { armMoneyStepUp } from './step-up'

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
  // The database the rest of the file is using, not a second one beside it. `initDb({ path })` here
  // made a different file active part-way through a test, so everything the test had just written
  // stayed behind in the first one and the owner's own next request was refused 401 because its
  // session was in the other database. One database per worker: helpers take the active handle.
  const db = getDb()
  // When the suite (or an earlier helper) already paired an owner on this install, join as a
  // device session for that owner instead of failing the fresh pairing.
  const existing = getOwnerActorId({ db })
  const issued =
    existing && !opts.adoptActorId
      ? issueDevicePairing({ issuedVia: 'cli' }, { db })
      : issuePairing(
          {
            owner: opts.adoptActorId
              ? { mode: 'adopt', actorId: opts.adoptActorId }
              : { mode: 'fresh' },
            issuedVia: 'cli',
          },
          { db },
        )
  const r = redeemPairing({ secret: issued.secret, kind: 'browser', deviceLabel: 'test' }, { db })
  if (!r.ok) throw new Error(`test owner pairing failed: ${r.refusal}`)
  // B3: the money writes sit behind a fresh proof now, and this is the row a proof would be.
  armMoneyStepUp(r.actorId)
  return sessionOwner(r.actorId, r.token, opts.origin)
}

/**
 * A person's credentials, from a session token already issued for them.
 *
 * `makeTestOwner` pairs and then builds this; `helpers/member-session` mints a member's session
 * and builds the same thing, so a suite that swaps one for the other keeps the same calls.
 */
export function sessionOwner(
  actorId: string,
  token: string,
  origin = 'http://localhost:3000',
): TestOwner {
  const host = new URL(origin).host
  const cookie = `lh_session=${encodeURIComponent(token)}`
  return {
    actorId,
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

let cached: {
  dbPath: string | undefined
  headers: Record<string, string>
  actorId: string
} | null = null

/**
 * Synchronous owner headers for suites that build requests in a plain `req()` helper. Pairs once
 * per database file through the real pairing code (call after LEARNING_HUB_DB is set), then
 * returns the same-origin session headers. Spread it into the request headers.
 */
export function ownerHeaders(origin = 'http://localhost'): Record<string, string> {
  const dbPath = process.env.LEARNING_HUB_DB
  if (cached && cached.dbPath === dbPath) return cached.headers
  const db = getDb()
  // A suite that already paired its own owner gets a device session for that same owner;
  // otherwise pair a fresh owner.
  const issued = getOwnerActorId({ db })
    ? issueDevicePairing({ issuedVia: 'cli' }, { db })
    : issuePairing({ owner: { mode: 'fresh' }, issuedVia: 'cli' }, { db })
  const r = redeemPairing({ secret: issued.secret, kind: 'browser', deviceLabel: 'test' }, { db })
  if (!r.ok) throw new Error(`test owner pairing failed: ${r.refusal}`)
  // B3: the money writes sit behind a fresh proof now, and this is the row a proof would be.
  armMoneyStepUp(r.actorId)
  const headers = {
    cookie: `lh_session=${encodeURIComponent(r.token)}`,
    host: new URL(origin).host,
    'sec-fetch-site': 'same-origin',
  }
  cached = { dbPath, headers, actorId: r.actorId }
  return headers
}

/**
 * A `Request` that carries the owner's session headers unless the caller sets the same header.
 * For suites that build many requests inline: `import { OwnerRequest as Request } from
 * './helpers/principal'`. A test that needs an anonymous request builds it from `globalThis.Request`.
 */
export class OwnerRequest extends Request {
  constructor(input: RequestInfo | URL, init: RequestInit = {}) {
    const headers = new Headers(ownerHeaders())
    new Headers(init.headers).forEach((v, k) => headers.set(k, v))
    super(input, { ...init, headers })
  }
}

/**
 * A RequestInit carrying the owner's same-origin session headers, merged under any headers the
 * caller already sets. For suites that build `new Request(url, init)` inline: wrap the init.
 */
export function ownerInit(init: RequestInit = {}): RequestInit {
  return { ...init, headers: { ...ownerHeaders(), ...(init.headers as Record<string, string>) } }
}

/**
 * The actor id of the owner behind `ownerHeaders()`. Routes bind the acting identity to the
 * session, so a route test names this actor instead of an invented one.
 */
export function ownerActorId(): string {
  ownerHeaders()
  const id = getOwnerActorId({ db: getDb() })
  if (!id) throw new Error('no owner paired')
  return id
}

/**
 * Give the test owner a seat in a page workspace the test just created. The page routes check the
 * seat against the auth `workspaces` table, which `POST /api/workspaces` does not fill.
 */
export async function seatOwnerIn(workspaceId: string): Promise<void> {
  const { getDb } = await import('@learning-hub/db/client')
  const { workspaces } =
    await import('@learning-hub/db/schema/26-workspace-tenancy-and-admin-bundle-9-slice-9')
  const db = getDb()
  const actorId = ownerActorId()
  if (
    db
      .select()
      .from(workspaces)
      .all()
      .some((w) => w.id === workspaceId)
  )
    return
  db.insert(workspaces)
    .values({
      id: workspaceId,
      name: 'test seat',
      slug: `seat-${workspaceId.toLowerCase()}`,
      createdBy: actorId,
      createdWith: {},
      createdAt: new Date().toISOString(),
    })
    .run()
}
