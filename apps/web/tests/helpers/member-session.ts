/**
 * Test helper: a member's own session, for the routes that admit a member and not only the owner.
 *
 * `makeTestOwner` gives a suite the install owner, whose session holds `*` and is admitted
 * everywhere. A route that has to tell a learner, a commenter or any other member apart from the
 * owner needs the other side of that: a real account, a real seat and a real session, and a
 * principal `requirePrincipal` refuses until the route asks for `{ allowMember: true }`.
 *
 * `makeTestOwner` cannot build one. It pairs through `issuePairing`, which refuses a second pairing
 * on an install ("an owner is already paired on this install"), so its `adoptActorId` option only
 * works in a file where that call is the first pairing. A member is not a pairing at all - no
 * secret, nothing to adopt - so this helper seats the account and mints the session directly.
 *
 *   const member = await makeTestMember()                  // a new workspace, seated as 'member'
 *   const member = await makeTestMember({ workspaceId })   // seated in a workspace the suite made
 *   member.request('/api/x', { method: 'POST', json })     // same-origin, the member's session
 *   const other = await makeTestMember()                   // a second member, a different actor
 *
 * The returned object is a `TestOwner`, so a suite can use it wherever it used the owner. What it
 * does NOT do is make a route admit it: the route has to pass `allowMember` where it calls
 * `requirePrincipal` (or the helper that wraps it). Without that the session answers 403
 * `not_owner`, which is the gate working, not a broken fixture.
 *
 * Set `process.env.LEARNING_HUB_DB` to a temp file before importing handlers, as the other route
 * suites do. Never import this from application code.
 */
import { createVerifiedSession, ensureMemberWithHandle } from '@learning-hub/db'
import { getDb } from '@learning-hub/db/client'
import { createWorkspace } from '@learning-hub/db'
import { loadMemberCapabilities } from '@learning-hub/db/repos/workspace-audit-trail'
import { makeTestOwner, sessionOwner, type TestOwner } from './principal'

export interface TestMember extends TestOwner {
  /** The workspace member row this actor's seat lives on. */
  memberId: string
  /** The handle other people address the member by. */
  handle: string
  /** The workspace the seat is in. */
  workspaceId: string
}

export interface TestMemberOptions {
  /**
   * Workspace to seat the member in. A live one is created for the install owner when this is
   * omitted; pass an id the suite already made when the route reads that workspace.
   */
  workspaceId?: string
  /** Built-in role name or a custom role id. Defaults to `viewer`, the role a join grants. */
  role?: string
  email?: string
  displayName?: string
  /** Handle for the seat. Defaults to one derived from the call counter. */
  handle?: string
  origin?: string
}

let made = 0

/**
 * A session for an actor that already holds a seat, when the suite wrote the member row itself.
 *
 * The token is issued by the same `createVerifiedSession` the app signs people in with, so it is
 * hashed into `user_sessions` and resolved by the real `principalLookup`.
 */
export async function memberSession(
  actorId: string,
  opts: { origin?: string; workspaceId?: string | null } = {},
): Promise<TestOwner> {
  // The database the file is already using. `initDb({ path })` here opened a second one and made it
  // active, so a row the test had just written stayed in the first file and the session it minted
  // here answered from the second. One database per worker: helpers take the active handle.
  getDb()
  // The session is pinned to the workspace the seat is in. `requirePrincipal` reads a member's
  // capabilities from the seat they hold *in the workspace the session is pinned to*, so a session
  // pinned to nothing carries no capabilities at all and every capability check refuses it one line
  // after `allowMember` let it in (#5163). The owner's seat is `*` either way, which is why this
  // only showed up for a member.
  const session = createVerifiedSession({
    actorId,
    kind: 'browser',
    deviceLabel: 'test member',
    workspaceId: opts.workspaceId ?? null,
  })
  return sessionOwner(actorId, session.token, opts.origin)
}

/**
 * A member account with a seat and a session.
 *
 * The seat goes through `ensureMemberWithHandle`, the same call accepting an invite makes, so the
 * row is the one the app writes: `state: 'active'`, an actor id, a handle, and the role asked for.
 * A workspace is created for the owner when the caller names none, because a member row needs a
 * live workspace behind it to be a seat at all.
 */
export async function makeTestMember(opts: TestMemberOptions = {}): Promise<TestMember> {
  getDb()
  made += 1
  const n = made
  const owner = await makeTestOwner({ origin: opts.origin })
  const workspaceId =
    opts.workspaceId ??
    createWorkspace({
      name: `Member seat ${n}`,
      slug: `member-seat-${process.pid}-${n}`,
      creatorId: owner.actorId,
      creatorEmail: 'owner@example.test',
      creatorLanguage: 'en',
    }).workspaceId
  const actorId = `u-member-${process.pid}-${n}`
  const email = opts.email ?? `member${n}@example.test`
  // `viewer` is the role a join grants, so it is the default seat here: a member the app would
  // actually create. `member` is not a built-in role and resolves to no capabilities at all, which
  // is a fixture that reads as a member and can do nothing - the assertion below refuses it.
  const role = opts.role ?? 'viewer'
  const seat = ensureMemberWithHandle({
    workspaceId,
    actorId,
    email,
    displayName: opts.displayName ?? email,
    handle: opts.handle ?? `member_${process.pid}_${n}`,
    role,
  })
  // A seat whose role resolves to nothing grants nothing, so every route a suite pointed at it
  // would refuse on the capability and the suite would pass while proving nothing. That is the
  // failure this helper exists to prevent, so it refuses to build one (#4922).
  const held = loadMemberCapabilities(workspaceId, seat.memberId).capabilities
  if (held.length === 0) {
    throw new Error(
      `makeTestMember: role "${role}" resolves to no capabilities in workspace ${workspaceId}. ` +
        'A fixture that grants nothing would let a suite pass while proving nothing.',
    )
  }
  const person = await memberSession(actorId, { origin: opts.origin, workspaceId })
  return { ...person, memberId: seat.memberId, handle: seat.handle, workspaceId }
}
