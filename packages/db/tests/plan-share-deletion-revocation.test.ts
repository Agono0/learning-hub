/**
 * PLN-236: what a deleted account loses from the sharing model.
 *
 * The class this holds: a plan invite grants access through a row that lives on someone else's
 * share, and that row names a share and a handle and never a person. A deletion registry built over
 * personal key columns can neither see it nor count it, and no delete scoped to the account can
 * reach it. So the account goes and the handle it accepted with still opens a friend's plan.
 *
 * `revokePlanAccessForDeletedAccount` is the answer to that shape, and this is its own test. It has
 * no caller yet - the call site is the account-deletion run, which is not on main - so the test
 * drives the function directly rather than through a sweep.
 */
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { beforeAll, describe, expect, it } from 'vitest'
import { eq } from 'drizzle-orm'
import {
  initDb,
  planShareInvites,
  planShares,
  revokePlanAccessForDeletedAccount,
  setDb,
  type LearningHubDB,
} from '../src/index'

let db: LearningHubDB

beforeAll(async () => {
  db = await initDb({ path: join(mkdtempSync(join(tmpdir(), 'lh-plan-revoke-')), 'p.db') })
  setDb(db)
})

let planId = 100
function share(id: string, ownerId: string): void {
  db.insert(planShares)
    .values({
      id,
      planId: planId++,
      ownerId,
      tokenHash: `hash-${id}`,
      visibility: 'invite',
      mode: 'plan',
      scopeChanges: [],
      createdAt: 1,
    })
    .run()
}

function invite(
  id: string,
  shareId: string,
  state: 'pending' | 'accepted' | 'revoked' | 'expired',
  acceptedBy: string | null = null,
): void {
  db.insert(planShareInvites)
    .values({
      id,
      shareId,
      recipientHandle: acceptedBy ?? 'someone',
      state,
      createdAt: 1,
      expiresAt: 10,
      acceptedAt: state === 'accepted' ? 1 : null,
      acceptedBy,
    })
    .run()
}

const stateOf = (id: string) =>
  db.select().from(planShareInvites).where(eq(planShareInvites.id, id)).get()?.state
const rowOf = (id: string) => db.select().from(planShares).where(eq(planShares.id, id)).get()

describe('a deleted account loses the access it granted and the access it held elsewhere', () => {
  it('withdraws the shares it owns and voids the invites on them', () => {
    share('s-owned', 'acct-gone')
    invite('i-owned-pending', 's-owned', 'pending')
    invite('i-owned-accepted', 's-owned', 'accepted', '@friend')

    const out = revokePlanAccessForDeletedAccount({ actorId: 'acct-gone', now: 5000 })

    expect(out.sharesWithdrawn).toBe(1)
    expect(out.invitesVoided).toBe(2)
    const row = rowOf('s-owned')
    expect(row?.revokedAt).toBe(5000)
    // The reason is what the owner's screen and the audit both read; 'owner' would say the person
    // chose to stop sharing, which is not what happened.
    expect(row?.revokedReason).toBe('owner_deleted')
    expect(stateOf('i-owned-pending')).toBe('revoked')
    expect(stateOf('i-owned-accepted')).toBe('revoked')
  })

  it('voids an invite it accepted on someone else row, matching the handle the way core does', () => {
    // The friend's share, and the row that is the only thing resolving it for the deleted account.
    share('s-friend', 'acct-friend')
    invite('i-accepted-elsewhere', 's-friend', 'accepted', 'Abdel')

    const out = revokePlanAccessForDeletedAccount({ actorId: 'acct-gone', handle: '@abdel' })

    expect(out.invitesVoided).toBe(1)
    expect(stateOf('i-accepted-elsewhere')).toBe('revoked')
    // The friend's share itself is not the deleted account's to withdraw.
    expect(rowOf('s-friend')?.revokedAt).toBeNull()
  })

  it('is safe to run twice: a second pass finds nothing live and reports zero', () => {
    const first = revokePlanAccessForDeletedAccount({
      actorId: 'acct-twice',
      handle: 'twice',
    })
    expect(first).toEqual({ sharesWithdrawn: 0, invitesVoided: 0 })
    const second = revokePlanAccessForDeletedAccount({
      actorId: 'acct-twice',
      handle: 'twice',
    })
    expect(second).toEqual({ sharesWithdrawn: 0, invitesVoided: 0 })
  })

  it('leaves a share that was already withdrawn, and its reason, alone', () => {
    share('s-already', 'acct-already')
    db.update(planShares)
      .set({ revokedAt: 100, revokedReason: 'owner' })
      .where(eq(planShares.id, 's-already'))
      .run()
    invite('i-already', 's-already', 'revoked')

    const out = revokePlanAccessForDeletedAccount({ actorId: 'acct-already' })

    expect(out).toEqual({ sharesWithdrawn: 0, invitesVoided: 0 })
    expect(rowOf('s-already')?.revokedReason).toBe('owner')
  })
})
