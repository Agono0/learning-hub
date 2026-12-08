/**
 * PATCH /api/admin/members asks the caller for `members.role` (#4958).
 *
 * The route resolved an identity and checked that the body's actor named the caller, then called
 * `setMemberEndDate`. A key's actor is its owner, so a key minted for anything at all could set,
 * extend or shorten a member's seat.
 *
 * The route now asks for `members.role` itself, so the capability is read from the key's own
 * capabilities and a key is refused before the row is touched. The workspace the body names is
 * checked first, so a key pinned elsewhere answers `wrong_workspace` rather than a capability no
 * scope can grant. The owner's session still writes, which is what keeps the fix from being a
 * lockout.
 *
 * The key is minted for real (`mintRestrictedKey`), and the member row is compared before and after
 * the refusal: a refusal after the write is not a fix.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { makeTestOwner, type TestOwner } from './helpers/principal'
import { mintRestrictedKey, type RestrictedKey } from './helpers/restricted-principal'

process.env.LEARNING_HUB_DB = join(mkdtempSync(join(tmpdir(), 'lh-member-end-date-')), 'm.db')

const TARGET = 'member-fixture-target'
const ENDS_AT = '2027-01-01'

let store: typeof import('@learning-hub/db')
let owner: TestOwner
let key: RestrictedKey
let elsewhere: RestrictedKey
let workspaceId: string
let otherWorkspaceId: string
let ownerMemberId: string

const targetEndsAt = () =>
  store
    .getDb()
    .select()
    .from(store.workspaceMembers)
    .all()
    .find((row) => row.id === TARGET)?.endsAt

beforeAll(async () => {
  store = await import('@learning-hub/db')
  owner = await makeTestOwner({ origin: 'http://localhost' })
  workspaceId = store.createWorkspace({
    name: 'End date refusals',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  otherWorkspaceId = store.createWorkspace({
    name: 'Somewhere else',
    creatorId: owner.actorId,
    creatorEmail: 'owner@example.test',
    creatorLanguage: 'en',
  }).workspaceId
  ownerMemberId = store
    .getDb()
    .select()
    .from(store.workspaceMembers)
    .all()
    .find((row) => row.workspaceId === workspaceId)!.id
  store
    .getDb()
    .insert(store.workspaceMembers)
    .values({
      id: TARGET,
      workspaceId,
      email: 'target@example.test',
      displayName: 'Target Member',
      role: 'member',
      state: 'active',
      actorId: 'actor-fixture-target',
    })
    .run()
  key = mintRestrictedKey(owner, { scopes: ['page:read'], workspaceId })
  elsewhere = mintRestrictedKey(owner, { scopes: ['page:read'], workspaceId: otherWorkspaceId })
})

const body = () => ({
  workspaceId,
  actorId: ownerMemberId,
  memberId: TARGET,
  endsAt: ENDS_AT,
})

const patch = (headers: Record<string, string>) =>
  import('../src/server/handlers/admin/members/route').then((R) =>
    R.PATCH(
      new Request('http://localhost:3000/api/admin/members', {
        method: 'PATCH',
        headers: { ...headers, 'content-type': 'application/json' },
        body: JSON.stringify(body()),
      }),
    ),
  )

describe('setting a member end date', () => {
  it('refuses a key pinned elsewhere with wrong_workspace', async () => {
    const res = await patch(elsewhere.headers)
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'wrong_workspace' })
  })

  it('refuses a page:read key for want of members.role, and leaves the row alone', async () => {
    const before = targetEndsAt()
    const res = await patch(key.headers)
    expect(res.status).toBe(403)
    expect(await res.json()).toMatchObject({ code: 'capability_missing' })
    expect(targetEndsAt()).toEqual(before)
  })

  it('still lets the owner session write it', async () => {
    const R = await import('../src/server/handlers/admin/members/route')
    const res = await R.PATCH(owner.request('/api/admin/members', { method: 'PATCH', json: body() }))
    expect(res.status).toBe(200)
    expect(targetEndsAt()).toBe(ENDS_AT)
  })
})
